import type { Body } from '../core/physics/solid_world';
import type { AttackInfo } from './attack_info';
import type { Hitbox, Hurtbox } from './hit_resolver';

/** Thông tin về Lam mà mục tiêu cần để hành động (vị trí, hướng mặt, kích thước thân). */
export interface PlayerView {
  x: number;
  y: number;
  facing: 1 | -1;
  w: number;
  h: number;
  /** Lam đang đứng trên đất hay không (hành vi một số quái cần). */
  onFloor: boolean;
  /** Lam đang vung, đỡ, lướt hoặc choáng: thứ bám trên người bị hất ra (F30 FR6). */
  shaking?: boolean;
}

/** Mục tiêu chiến đấu phe địch: hình nộm và quái dùng chung với `CombatWorld` (F4a FR2). */
export interface CombatTarget {
  readonly id: string;
  readonly body: Body;
  readonly hurtbox: Hurtbox | null;
  readonly hitbox: Hitbox | null;
  /** Chặn Lam đi xuyên thân (F3e FR1). */
  readonly blocksPlayer: boolean;
  /** Nhận đòn; `dir` là hướng bị đẩy. Trả số máu mất (0 nếu không nhận). */
  takeHit(info: AttackInfo, dir: 1 | -1): number;
  stagger(): void;
  /** Một tick mô phỏng; `targetX` là x của Lam, `player` là toàn bộ thông tin về Lam. */
  step(deltaS: number, targetX: number, player?: PlayerView): void;
  /** Về trạng thái ban đầu (Lam hồi sinh). */
  reset(): void;
}
