import type { RestPatternData } from '../data_types/boss_data';
import type { AttackExecutor, BossContext } from './boss_context';

/** Nghỉ giữa các đòn: boss đứng yên, Lam được đánh (F7a FR3). */
export class RestExecutor implements AttackExecutor {
  finished = false;
  private leftS: number;

  constructor(data: RestPatternData) {
    this.leftS = data.durationS;
  }

  start(_ctx: BossContext): void {}

  step(deltaS: number, _ctx: BossContext): void {
    this.leftS -= deltaS;
    if (this.leftS <= 0) this.finished = true;
  }

  abort(_ctx: BossContext): void {
    this.finished = true;
  }
}
