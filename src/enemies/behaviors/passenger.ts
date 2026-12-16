import { newSwingId } from '../../combat/attack_info';
import type { PlayerView } from '../../combat/combat_target';
import { attackRect } from '../../combat/hit_resolver';
import { MAX_HIT_STOP_S } from '../../data_types/combat_tuning';
import type { Enemy, EnemyBehavior } from '../enemy';

export const PASSENGER_PARAMS = [
  'unwatchedDelayS',
  'creepSpeedPxS',
  'leashPx',
  'strikeRangePx',
  'strikeWarnS',
  'strikeActiveS',
  'strikeRecoverS',
  'reachPx',
  'heightPx',
  'bottomOffsetPx',
  'damage',
  'knockbackPxS',
  'hitStopS',
  'shakeStrength',
] as const;

export type PassengerParams = Record<(typeof PASSENGER_PARAMS)[number], number>;

/** Trả danh sách lỗi (BR1), mỗi lỗi nêu tên param. */
export function validatePassengerParams(p: Record<string, number>): string[] {
  const errors: string[] = [];
  for (const k of PASSENGER_PARAMS) {
    if (typeof p[k] !== 'number') errors.push(`params.${k} bị thiếu`);
  }
  if (errors.length > 0) return errors;
  const v = p as PassengerParams;
  for (const k of [
    'creepSpeedPxS',
    'leashPx',
    'strikeRangePx',
    'strikeWarnS',
    'strikeActiveS',
    'reachPx',
    'heightPx',
    'damage',
  ] as const) {
    if (!(v[k] > 0)) errors.push(`params.${k} phải > 0`);
  }
  for (const k of [
    'unwatchedDelayS',
    'strikeRecoverS',
    'bottomOffsetPx',
    'knockbackPxS',
    'shakeStrength',
  ] as const) {
    if (!(v[k] >= 0)) errors.push(`params.${k} phải >= 0`);
  }
  if (!(v.hitStopS >= 0 && v.hitStopS <= MAX_HIT_STOP_S)) {
    errors.push(`params.hitStopS phải trong [0, ${MAX_HIT_STOP_S}]`);
  }
  return errors;
}

/** Lam đang nhìn về phía quái (F4d AC2): quái ở phía trước theo hướng mặt; dx = 0 là không bị nhìn. */
export function isWatched(enemyX: number, playerX: number, playerFacing: 1 | -1): boolean {
  return (enemyX - playerX) * playerFacing > 0;
}

type Phase = 'still' | 'creep' | 'warn' | 'strike' | 'recover';

const EPSILON = 1e-9;

/**
 * Hành Khách Đợi Mãi (F4d): chỉ nhúc nhích khi Lam không nhìn nó. Quay lưng ⇒ tiến sát, giơ tay
 * (`warn`), vung (`strike`), nghỉ (`recover`). Lam nhìn lại trước khi vung thì nó khựng lại.
 */
export class PassengerBehavior implements EnemyBehavior {
  private phase: Phase = 'still';
  private phaseS = 0;
  private unwatchedS = 0;
  private swingId = 0;

  constructor(private readonly p: PassengerParams) {}

  get phaseName(): Phase {
    return this.phase;
  }

  reset(): void {
    this.phase = 'still';
    this.phaseS = 0;
    this.unwatchedS = 0;
  }

  onStaggered(): void {
    this.phase = 'still';
    this.unwatchedS = 0;
  }

  step(e: Enemy, deltaS: number, player: PlayerView | undefined): void {
    e.attackHitbox = null;
    if (!player) {
      this.phase = 'still';
      return;
    }
    const watched = isWatched(e.body.x, player.x, player.facing);
    this.unwatchedS = watched ? 0 : this.unwatchedS + deltaS;
    switch (this.phase) {
      case 'still':
      case 'creep':
        this.advance(e, deltaS, player, watched);
        break;
      case 'warn':
        this.warn(e, deltaS, player, watched);
        break;
      case 'strike':
        this.strike(e, deltaS);
        break;
      case 'recover':
        this.phaseS += deltaS;
        if (this.phaseS + EPSILON >= this.p.strikeRecoverS) this.phase = 'still';
        break;
    }
  }

  private advance(e: Enemy, deltaS: number, player: PlayerView, watched: boolean): void {
    this.phase = 'still';
    if (watched || this.unwatchedS + EPSILON < this.p.unwatchedDelayS) return;
    e.facing = player.x < e.body.x ? -1 : 1;
    const gap = Math.abs(player.x - e.body.x);
    if (gap <= this.p.strikeRangePx) {
      this.phase = 'warn';
      this.phaseS = 0;
      return;
    }
    if (Math.hypot(player.x - e.body.x, player.y - e.body.y) > e.data.detectRadiusPx) return;
    const move = Math.min(this.p.creepSpeedPxS * deltaS, gap - this.p.strikeRangePx);
    const next = e.body.x + e.facing * move;
    const off = next - e.home.x;
    if (Math.abs(off) > this.p.leashPx) return;
    e.body.x = next;
    this.phase = 'creep';
  }

  private warn(e: Enemy, deltaS: number, player: PlayerView, watched: boolean): void {
    if (watched) {
      this.phase = 'still';
      return;
    }
    e.facing = player.x < e.body.x ? -1 : 1;
    this.phaseS += deltaS;
    if (this.phaseS + EPSILON >= this.p.strikeWarnS) {
      this.phase = 'strike';
      this.phaseS = 0;
      this.swingId = newSwingId();
      this.emit(e);
    }
  }

  private strike(e: Enemy, deltaS: number): void {
    this.phaseS += deltaS;
    if (this.phaseS + EPSILON >= this.p.strikeActiveS) {
      this.phase = 'recover';
      this.phaseS = 0;
      return;
    }
    this.emit(e);
  }

  private emit(e: Enemy): void {
    e.attackHitbox = {
      rect: attackRect(e.body, e.facing, this.p.reachPx, this.p.heightPx, this.p.bottomOffsetPx),
      info: {
        damage: this.p.damage,
        knockbackPxS: this.p.knockbackPxS,
        hitStopS: this.p.hitStopS,
        shakeStrength: this.p.shakeStrength,
        parryable: true,
        grantsOil: false,
        ownerId: e.id,
        faction: 'enemy',
        swingId: this.swingId,
      },
    };
  }
}
