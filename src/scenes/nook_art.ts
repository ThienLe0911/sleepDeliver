import Phaser from 'phaser';
import type { Solid } from '../core/physics/solid_world';
import type { CharmSpotData } from '../data_types/room_trail';
import { guideFly, nookOf, type Nook } from '../visuals/nook';

const SPILL = {
  depth: 2,
  tint: 0xffc983,
  alpha: 0.72,
  pulse: 0.1,
  rate: 1.1,
  /** Quầng sáng nằm ngang ở cửa: rộng gấp mấy lần bề cao lòng hốc. */
  wide: 2.3,
  tall: 1.5,
  outPx: 26,
};
const FLIES = { count: 6, periodS: 6.5, depth: 5, sizePx: 46, tint: 0xffe9a8, alpha: 0.95 };

type Img = Phaser.GameObjects.Image;

/** Cửa hốc bùa hắt sáng và có đom đóm bay vào (F37 FR3): chỉ đọc mô phỏng. */
export class NookArt {
  private readonly doors: { spot: CharmSpotData; nook: Nook; spill: Img; flies: Img[] }[];

  constructor(scene: Phaser.Scene, solids: readonly Solid[], spots: readonly CharmSpotData[]) {
    const glow = (tint: number, depth: number): Img =>
      scene.add
        .image(0, 0, 'glow')
        .setTint(tint)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(depth);
    this.doors = spots.flatMap((spot) => {
      const nook = nookOf(solids, spot);
      if (!nook) return [];
      const h = nook.floorY - nook.topY;
      const spill = glow(SPILL.tint, SPILL.depth)
        .setPosition(nook.mouthX - nook.wallSide * SPILL.outPx, nook.floorY - h / 2)
        .setDisplaySize(h * SPILL.wide, h * SPILL.tall);
      const flies = Array.from({ length: FLIES.count }, () =>
        glow(FLIES.tint, FLIES.depth).setDisplaySize(FLIES.sizePx, FLIES.sizePx),
      );
      return [{ spot, nook, spill, flies }];
    });
  }

  sync(timeS: number, has: (id: string) => boolean): void {
    for (const d of this.doors) {
      const open = !has(d.spot.id);
      d.spill
        .setVisible(open)
        .setAlpha(SPILL.alpha + SPILL.pulse * Math.sin(timeS * SPILL.rate * 2));
      d.flies.forEach((img, i) => {
        const p = guideFly(d.nook, d.spot, (timeS / FLIES.periodS + i / FLIES.count) % 1);
        img
          .setVisible(open)
          .setPosition(p.x, p.y)
          .setAlpha(p.alpha * FLIES.alpha);
      });
    }
  }

  /** Cho e2e: các cửa còn sáng. */
  lit(): string[] {
    return this.doors.filter((d) => d.spill.visible).map((d) => d.spot.id);
  }
}
