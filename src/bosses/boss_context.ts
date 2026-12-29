import type { CombatTarget, PlayerView } from '../combat/combat_target';
import type { Body } from '../core/physics/solid_world';
import type { BossClock } from './boss_clock';
import type { BossHazard } from './boss_hazard';
import type { TrainSet } from './train_set';

/** Mọi thứ một đòn của boss được biết (kiến trúc §8): không biết Phaser, không biết boss cụ thể. */
export interface BossContext {
  boss: Body;
  /** Độ sâu của trùm lặn (F34); trùm thường thì không ai đổi. */
  dive?: { depth: 'under' | 'warning' | 'rising' | 'up'; homeX: number };
  player: PlayerView;
  clock: BossClock;
  /** y mặt đất của đấu trường hiện tại. */
  groundY: number;
  /** y mặt đứng dưới chân Lam; vắng thì là `groundY` (F31 FR4). */
  floorUnderPlayer?(): number;
  /** Đoàn tàu của pha 2; null ở sân ga. */
  train: TrainSet | null;
  spawn(h: BossHazard): void;
  clearHazards(): void;
}

export interface AttackExecutor {
  readonly finished: boolean;
  start(ctx: BossContext): void;
  step(deltaS: number, ctx: BossContext): void;
  /** Bị cắt giữa chừng (đổi pha, thua): dọn thứ mình sinh ra nếu cần. */
  abort(ctx: BossContext): void;
}

export type { CombatTarget };
