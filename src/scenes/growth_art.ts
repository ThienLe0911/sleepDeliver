import Phaser from 'phaser';
import type { CharmSpotData } from '../data_types/room_trail';
import type { CharmEffects } from '../growth/charm_effects';
import type { Player } from '../player/player';
import type { Effects } from './effects';

const DEPTH = { charm: 4, glow: 3, blade: 7 };
const SPOT = {
  liftPx: 92,
  sizePx: 92,
  bobPx: 10,
  rate: 1.8,
  glowPx: 380,
  glow: 0xffdf9a,
  alpha: 0.5,
  pulse: 0.14,
  sparks: 40,
};
const BLADE = { w: 190, h: 250, tint: 0xffefb0, fadeFrom: 0.6, moteEvery: 3 };
const HEAL = { motes: 14, tint: 0xffb8c8 };
const DUST = { motes: 10, tint: 0xa8f0ff };
const WARD = { sparks: 18, tint: 0xc79a66 };

type Img = Phaser.GameObjects.Image;

/** Hình của bùa và nâng cấp (F26 FR6): chỉ đọc mô phỏng. */
export class GrowthArt {
  private readonly spots: { data: CharmSpotData; core: Img; glow: Img }[];
  private readonly blades: Img[] = [];
  private frame = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    spots: readonly CharmSpotData[],
    private readonly charms: CharmEffects,
    private readonly effects: Effects,
  ) {
    this.spots = spots.map((data) => ({
      data,
      glow: scene.add
        .image(data.x, data.y - SPOT.liftPx, 'glow')
        .setDisplaySize(SPOT.glowPx, SPOT.glowPx)
        .setTint(SPOT.glow)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(DEPTH.glow),
      core: scene.add
        .image(data.x, data.y - SPOT.liftPx, data.id)
        .setDisplaySize(SPOT.sizePx, SPOT.sizePx)
        .setDepth(DEPTH.charm),
    }));
  }

  onCharm(spot: CharmSpotData): void {
    this.effects.burst('mote', spot.x, spot.y - SPOT.liftPx, SPOT.sparks, SPOT.glow);
  }

  onDust(x: number, y: number): void {
    this.effects.burst('mote', x, y, DUST.motes, DUST.tint);
  }

  onHealed(p: Player): void {
    this.effects.burst('mote', p.body.x, p.body.y - p.body.h * 0.5, HEAL.motes, HEAL.tint);
  }

  onWarded(p: Player): void {
    this.effects.burst('spark', p.body.x, p.body.y - p.body.h * 0.5, WARD.sparks, WARD.tint);
  }

  sync(timeS: number, has: (id: string) => boolean, rangePx: number): void {
    for (const s of this.spots) {
      const shown = !has(s.data.id);
      const y = s.data.y - SPOT.liftPx + SPOT.bobPx * Math.sin(timeS * SPOT.rate);
      s.core.setVisible(shown).setY(y);
      s.glow
        .setVisible(shown)
        .setY(y)
        .setAlpha(SPOT.alpha + SPOT.pulse * Math.sin(timeS * SPOT.rate * 2));
    }
    this.frame += 1;
    const live = this.charms.blades;
    while (this.blades.length < live.length)
      this.blades.push(
        this.scene.add
          .image(0, 0, 'slash_arc')
          .setBlendMode(Phaser.BlendModes.ADD)
          .setTint(BLADE.tint)
          .setDepth(DEPTH.blade),
      );
    this.blades.forEach((img, i) => {
      const b = live[i];
      img.setVisible(b !== undefined);
      if (!b) return;
      const u = b.travelledPx / rangePx;
      const y = b.y - BLADE.h * 0.5 + SPOT.bobPx;
      img
        .setPosition(b.x, y)
        .setDisplaySize(BLADE.w, BLADE.h)
        .setFlipX(b.dir < 0)
        .setAlpha(u < BLADE.fadeFrom ? 1 : (1 - u) / (1 - BLADE.fadeFrom));
      if (this.frame % BLADE.moteEvery === 0) this.effects.burst('trail', b.x, y, 1, BLADE.tint);
    });
  }
}
