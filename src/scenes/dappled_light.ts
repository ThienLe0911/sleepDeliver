import Phaser from 'phaser';
import type { Rect } from '../core/physics/solid_world';
import type { RoomData } from '../data_types/room';
import type { RoomMood } from '../data_types/atmosphere_data';
import { hexColor } from '../visuals/color';
import { shaftSpots, shimmer, type Shaft } from '../visuals/dapple';

/** Bóng sau nhân vật đậm và to; bóng trước nhạt, nhỏ, trôi ngược nên mảng sáng đổi hình. */
const BACK = { depth: 3.5, scale: 1.9, driftX: 9, driftY: 3, swayPx: 34, rate: 0.31 };
const FRONT = { depth: 5.5, scale: 1.35, driftX: -7, driftY: 2, swayPx: 46, rate: 0.23 };
const SHAFT = {
  depth: 5.6,
  slant: 0.26,
  swing: 0.02,
  swingRate: 0.4,
  poolW: 1.9,
  poolH: 74,
  poolAlpha: 0.75,
  lift: 6,
  texW: 256,
  texH: 640,
};
const LAMP = { depth: 3.6, px: 620, alpha: 0.3, vary: 0.35, rate: 1.7, tint: 0xffc98a, upPx: 80 };
const MARGIN_PX = 60;

interface ShaftView {
  spot: Shaft;
  beam: Phaser.GameObjects.Image;
  pool: Phaser.GameObjects.Image;
}

/** Nắng loang của một phòng (F28): bóng tán hai lớp, cột nắng, quầng đèn của Lam. Chỉ vẽ. */
export class DappledLight {
  private readonly shades: { sprite: Phaser.GameObjects.TileSprite; look: typeof BACK }[] = [];
  private readonly shafts: ShaftView[];
  private readonly lamp: Phaser.GameObjects.Image | null;
  private visible = true;

  constructor(
    scene: Phaser.Scene,
    private readonly mood: RoomMood,
    room: RoomData,
  ) {
    const layers = [
      { look: BACK, alpha: mood.shadeBack },
      { look: FRONT, alpha: mood.shadeFront },
    ];
    for (const { look, alpha } of layers) {
      if (alpha === 0) continue;
      const sprite = scene.add
        .tileSprite(0, 0, 1, 1, 'dapple')
        .setOrigin(0, 0)
        .setDepth(look.depth)
        .setTint(hexColor(mood.shadeColor))
        .setAlpha(alpha)
        .setBlendMode(Phaser.BlendModes.MULTIPLY)
        .setTileScale(look.scale, look.scale);
      this.shades.push({ sprite, look });
    }
    const light = (key: string, depth: number): Phaser.GameObjects.Image =>
      scene.add
        .image(0, 0, key)
        .setDepth(depth)
        .setTint(hexColor(mood.rayColor))
        .setBlendMode(Phaser.BlendModes.ADD);
    const spots = mood.shaftAlpha > 0 ? shaftSpots(room.solids, room.widthPx) : [];
    this.shafts = spots.map((spot) => ({
      spot,
      beam: light('sun_shaft', SHAFT.depth)
        .setOrigin(0.5, 1)
        .setPosition(spot.x, spot.y + SHAFT.lift)
        .setScale(
          spot.widthPx / SHAFT.texW,
          (spot.heightPx + SHAFT.lift) / Math.cos(SHAFT.slant) / SHAFT.texH,
        ),
      pool: light('glow', SHAFT.depth)
        .setPosition(spot.x, spot.y)
        .setDisplaySize(spot.widthPx * SHAFT.poolW, SHAFT.poolH),
    }));
    this.lamp =
      mood.shadeBack > 0
        ? light('glow', LAMP.depth).setTint(LAMP.tint).setDisplaySize(LAMP.px, LAMP.px)
        : null;
  }

  setVisible(on: boolean): void {
    this.visible = on;
    for (const s of this.shades) s.sprite.setVisible(on);
    this.lamp?.setVisible(on);
    if (on) return;
    for (const s of this.shafts) {
      s.beam.setVisible(false);
      s.pool.setVisible(false);
    }
  }

  render(view: Rect, timeS: number, lam: { x: number; y: number }): void {
    for (const { sprite, look } of this.shades) {
      const x = view.x - MARGIN_PX;
      const y = view.y - MARGIN_PX;
      const sway = Math.sin(timeS * look.rate * Math.PI) * look.swayPx;
      sprite
        .setPosition(x, y)
        .setSize(view.w + MARGIN_PX * 2, view.h + MARGIN_PX * 2)
        .setTilePosition(
          (x + timeS * look.driftX + sway) / look.scale,
          (y + timeS * look.driftY + sway * 0.5) / look.scale,
        );
    }
    const lean = SHAFT.slant + Math.sin(timeS * SHAFT.swingRate) * SHAFT.swing;
    for (const { spot, beam, pool } of this.shafts) {
      const reach = spot.heightPx * 0.5 + spot.widthPx;
      const seen =
        spot.x + reach > view.x &&
        spot.x - reach < view.x + view.w &&
        spot.y > view.y &&
        spot.y - spot.heightPx < view.y + view.h;
      beam.setVisible(seen);
      pool.setVisible(seen);
      if (!seen) continue;
      const a = shimmer(timeS, spot.phase) * this.mood.shaftAlpha;
      beam.setRotation(lean).setAlpha(a);
      pool.setAlpha(a * SHAFT.poolAlpha);
    }
    this.lamp
      ?.setPosition(lam.x, lam.y - LAMP.upPx)
      .setAlpha(LAMP.alpha * (1 - LAMP.vary * shimmer(timeS * LAMP.rate, 0)));
  }

  debug(): { visible: boolean; shades: number; shafts: number } {
    return {
      visible: this.visible && this.shades.every((s) => s.sprite.visible),
      shades: this.shades.length,
      shafts: this.shafts.filter((s) => s.beam.visible).length,
    };
  }
}
