import type { LanternTuning } from '../data_types/lantern_tuning';
import type { Player } from '../player/player';
import type { Enemy } from './enemy';

const HALF = 0.5;

/** Ảnh hưởng không phải đòn đánh (F30 FR4, FR6): bào tử làm chậm, đom đóm hút dầu. Mô phỏng thuần. */
export class Ailments {
  /** Còn buồn ngủ bao lâu sau khi ra khỏi bào tử. */
  drowsyLeftS = 0;
  /** Bùa Áo Bào Tử. */
  proof: () => boolean = () => false;
  onOilReturned: (e: Enemy) => void = () => {};
  private readonly stolen = new Map<Enemy, number>();

  constructor(
    private readonly tuning: LanternTuning,
    private readonly player: Player,
    private readonly enemies: readonly Enemy[],
  ) {}

  step(deltaS: number): void {
    const p = this.player;
    this.drowsyLeftS = Math.max(0, this.drowsyLeftS - deltaS);
    for (const e of this.enemies) {
      const inf = e.stateName === 'restless' ? e.behavior.influence : null;
      const c = inf?.cloud;
      if (c && !this.proof()) {
        const d = Math.hypot(p.body.x - c.x, p.body.y - p.body.h * HALF - c.y);
        if (d <= c.radiusPx) this.drowsyLeftS = this.tuning.drowsyS;
      }
      if (inf?.oilPerS && p.oil) {
        const took = p.oil.drain(inf.oilPerS * deltaS);
        this.stolen.set(e, (this.stolen.get(e) ?? 0) + took);
      }
      if (e.stateName === 'dozing' && (this.stolen.get(e) ?? 0) > 0) {
        p.oil?.gain(this.stolen.get(e)!);
        this.stolen.delete(e);
        this.onOilReturned(e);
      }
    }
    if (p.health?.isDead) this.drowsyLeftS = 0;
    p.paceFactor = this.drowsyLeftS > 0 ? this.tuning.drowsyPace : 1;
  }
}
