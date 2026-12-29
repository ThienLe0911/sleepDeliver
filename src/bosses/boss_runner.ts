import type { BossData, PatternData } from '../data_types/boss_data';
import type { Boss } from './boss';
import type { AttackExecutor, BossContext } from './boss_context';
import { ObstacleWaveExecutor } from './obstacle_wave';
import { PageRainExecutor } from './page_rain';
import { RestExecutor } from './rest';
import { RootCombExecutor, RootWaveExecutor } from './root_strikes';
import { SurfacingExecutor } from './surfacing';
import { TicketPunchRingExecutor } from './ticket_punch_ring';

export type ExecutorFactory = (pattern: PatternData, ownerId: string) => AttackExecutor;

/** Nhà máy executor mặc định theo `type` của pattern. */
export const defaultExecutorFactory: ExecutorFactory = (p, ownerId) => {
  switch (p.type) {
    case 'ticketPunchRing':
      return new TicketPunchRingExecutor(p, ownerId);
    case 'rest':
      return new RestExecutor(p);
    case 'obstacleWave':
      return new ObstacleWaveExecutor(p, ownerId);
    case 'rootWave':
      return new RootWaveExecutor(p, ownerId);
    case 'surfacing':
      return new SurfacingExecutor(p);
    case 'pageRain':
      return new PageRainExecutor(p, ownerId);
    case 'rootComb':
      return new RootCombExecutor(p, ownerId);
  }
};

/**
 * Chạy timeline của pha hiện tại (kiến trúc §8, F7a FR6): lấy bước, tạo executor, chờ xong, sang
 * bước kế (lặp). Máu chạm ngưỡng pha kế thì cắt đòn, dọn vật nguy hiểm và đổi pha.
 */
export class BossRunner {
  phaseIndex = 0;
  defeated = false;
  onPhaseChanged: (phaseId: string) => void = () => {};
  onDefeated: () => void = () => {};
  private stepIndex = 0;
  private current: AttackExecutor | null = null;

  constructor(
    private readonly data: BossData,
    private readonly boss: Boss,
    private readonly factory: ExecutorFactory = defaultExecutorFactory,
  ) {}

  get phaseId(): string {
    return this.data.phases[this.phaseIndex]!.id;
  }

  restart(): void {
    this.phaseIndex = 0;
    this.stepIndex = 0;
    this.current = null;
    this.defeated = false;
  }

  step(deltaS: number, ctx: BossContext): void {
    if (this.defeated) return;
    if (this.boss.health.isDead) {
      this.current?.abort(ctx);
      this.current = null;
      ctx.clearHazards();
      this.defeated = true;
      this.onDefeated();
      return;
    }
    this.advancePhase(ctx);
    if (!this.current) {
      const phase = this.data.phases[this.phaseIndex]!;
      const patternId = phase.timeline[this.stepIndex]!;
      this.current = this.factory(this.data.patterns[patternId]!, this.boss.id);
      this.current.start(ctx);
    }
    this.current.step(deltaS, ctx);
    if (this.current.finished) {
      const len = this.data.phases[this.phaseIndex]!.timeline.length;
      this.stepIndex = (this.stepIndex + 1) % len;
      this.current = null;
    }
  }

  private advancePhase(ctx: BossContext): void {
    const next = this.data.phases[this.phaseIndex + 1];
    if (!next || this.boss.healthFraction > next.enterAtHealthFraction) return;
    this.current?.abort(ctx);
    this.current = null;
    ctx.clearHazards();
    this.phaseIndex += 1;
    this.stepIndex = 0;
    this.onPhaseChanged(next.id);
  }
}
