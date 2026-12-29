import type { SurfacingPatternData } from '../data_types/boss_data';
import type { AttackExecutor, BossContext } from './boss_context';

type Step = 'warn' | 'rise' | 'open';

/** Trồi (F34 FR2, BR1): chọn ghe gần Lam nhất, trừ chỗ vừa trồi; sủi bọt, nổi lên cho đánh rồi lặn. */
export class SurfacingExecutor implements AttackExecutor {
  finished = false;
  private at: Step = 'warn';
  private leftS: number;

  constructor(private readonly d: SurfacingPatternData) {
    this.leftS = d.warnS;
  }

  start(ctx: BossContext): void {
    const homeX = ctx.dive!.homeX;
    const last = ctx.boss.x;
    const far = (x: number): number => Math.abs(x - ctx.player.x);
    const spots = this.d.spots.map((s) => homeX + s).filter((x) => Math.abs(x - last) > 1);
    ctx.boss.x = spots.reduce((a, b) => (far(b) < far(a) ? b : a));
    ctx.dive!.depth = 'warning';
  }

  step(deltaS: number, ctx: BossContext): void {
    if (this.finished) return;
    this.leftS -= deltaS;
    if (this.leftS > 0) return;
    if (this.at === 'warn') {
      this.at = 'rise';
      ctx.dive!.depth = 'rising';
      this.leftS += this.d.riseS;
    } else if (this.at === 'rise') {
      this.at = 'open';
      this.leftS += this.d.openS;
      ctx.dive!.depth = 'up';
    } else this.abort(ctx);
  }

  abort(ctx: BossContext): void {
    ctx.dive!.depth = 'under';
    this.finished = true;
  }
}
