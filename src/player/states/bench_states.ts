import type { BenchTuning } from '../../data_types/bench_tuning';
import type { Player } from '../player';
import { PlayerState } from './player_state';

const EPSILON = 1e-9;

/** Lệnh đứng dậy: di chuyển, nhảy hoặc bấm lại `interact` (F5b FR5). */
function wantsToStand(p: Player): boolean {
  return p.moveAxis() !== 0 || p.input.justPressed('jump') || p.input.justPressed('interact');
}

/** Ngồi ghế đá (F5b FR2, FR5, FR6): hết điều khiển, ngồi đủ `dozeAfterS` thì ngủ gật. */
export class SitBenchState extends PlayerState {
  private elapsedS = 0;
  private firstTick = true;

  constructor(
    player: Player,
    private readonly bench: BenchTuning,
  ) {
    super('sit_bench', player);
  }

  override enter(): void {
    const p = this.player;
    this.elapsedS = 0;
    this.firstTick = true;
    p.vx = 0;
    p.vy = 0;
    p.activeHitbox = null;
    p.attackBufferLeftS = 0;
    if (p.sittingAt) p.body.x = p.sittingAt.x;
    if (p.sittingAt) p.onSat(p.sittingAt);
  }

  override physicsUpdate(deltaS: number): void {
    const p = this.player;
    p.vx = 0;
    p.vy = 0;
    // Tick vào ghế dùng chính lần bấm `interact` nên bỏ qua lệnh đứng dậy của tick đó.
    if (this.firstTick) {
      this.firstTick = false;
      return;
    }
    this.elapsedS += deltaS;
    if (this.elapsedS + EPSILON >= this.bench.standUpLockS && wantsToStand(p)) {
      p.standUp();
      this.machine.transitionTo('idle');
      return;
    }
    if (this.elapsedS + EPSILON >= this.bench.dozeAfterS) this.machine.transitionTo('dozing_bench');
  }
}

/** Ngủ gật sau khi ngồi lâu (F5b FR6): vẫn đứng dậy như khi ngồi. */
export class DozingBenchState extends PlayerState {
  constructor(player: Player) {
    super('dozing_bench', player);
  }

  override enter(): void {
    this.player.vx = 0;
    this.player.vy = 0;
  }

  override physicsUpdate(): void {
    const p = this.player;
    p.vx = 0;
    p.vy = 0;
    if (wantsToStand(p)) {
      p.standUp();
      this.machine.transitionTo('idle');
    }
  }
}
