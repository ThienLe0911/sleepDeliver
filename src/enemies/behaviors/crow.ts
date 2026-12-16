import type { PlayerView } from '../../combat/combat_target';
import { newSwingId } from '../../combat/attack_info';
import { MAX_HIT_STOP_S } from '../../data_types/combat_tuning';
import type { Enemy, EnemyBehavior } from '../enemy';
import type { Flock } from '../flock';

export const CROW_PARAMS = [
  'hoverRadiusPx',
  'hoverBobPx',
  'hoverSpeedRadS',
  'flockPhaseStepRad',
  'diveRangePx',
  'telegraphS',
  'diveSpeedPxS',
  'overshootPx',
  'retreatSpeedPxS',
  'cooldownS',
  'damage',
  'knockbackPxS',
  'hitStopS',
  'shakeStrength',
] as const;

export type CrowParams = Record<(typeof CROW_PARAMS)[number], number>;

/** Trả danh sách lỗi (BR1), mỗi lỗi nêu tên param. */
export function validateCrowParams(p: Record<string, number>): string[] {
  const errors: string[] = [];
  for (const k of CROW_PARAMS) {
    if (typeof p[k] !== 'number') errors.push(`params.${k} bị thiếu`);
  }
  if (errors.length > 0) return errors;
  const v = p as CrowParams;
  for (const k of [
    'hoverSpeedRadS',
    'diveRangePx',
    'telegraphS',
    'diveSpeedPxS',
    'retreatSpeedPxS',
    'damage',
  ] as const) {
    if (!(v[k] > 0)) errors.push(`params.${k} phải > 0`);
  }
  for (const k of [
    'hoverRadiusPx',
    'hoverBobPx',
    'flockPhaseStepRad',
    'overshootPx',
    'cooldownS',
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

type Phase = 'hover' | 'telegraph' | 'dive' | 'retreat';

const HALF = 0.5;
const DOUBLE = 2;
const SHUDDER_PX = 3;
const SHUDDER_RAD_S = 60;
const EPSILON = 1e-9;

/**
 * Quạ Ô Rách (F4b): lượn quanh gốc theo đàn → báo hiệu → lao theo đường chéo tới ngực Lam →
 * bay về. Một quạ trong đàn lao tại một thời điểm (token).
 */
export class CrowBehavior implements EnemyBehavior {
  private phase: Phase = 'hover';
  private timeS = 0;
  private phaseS = 0;
  private cooldownLeftS: number;
  private readonly phaseOffsetRad: number;
  private target = { x: 0, y: 0 };
  private floorY = 0;
  private dir = { x: 0, y: 0 };
  private travelPx = 0;
  private distancePx = 0;
  private swingId = 0;

  constructor(
    private readonly id: string,
    private readonly p: CrowParams,
    private readonly flock: Flock | undefined,
  ) {
    this.phaseOffsetRad = (flock?.join(id) ?? 0) * p.flockPhaseStepRad;
    this.cooldownLeftS = 0;
  }

  get phaseName(): Phase {
    return this.phase;
  }

  reset(): void {
    this.flock?.release(this.id);
    this.phase = 'hover';
    this.timeS = 0;
    this.phaseS = 0;
    this.cooldownLeftS = 0;
  }

  onStaggered(): void {
    if (this.phase === 'telegraph' || this.phase === 'dive') this.enterRetreat();
  }

  onDozing(): void {
    this.flock?.release(this.id);
  }

  /** Điểm lượn tại thời điểm hiện tại. */
  private hoverPoint(e: Enemy): { x: number; y: number } {
    const a = this.timeS * this.p.hoverSpeedRadS + this.phaseOffsetRad;
    return {
      x: e.home.x + Math.cos(a) * this.p.hoverRadiusPx,
      y: e.home.y + Math.sin(a * DOUBLE) * this.p.hoverBobPx,
    };
  }

  step(e: Enemy, deltaS: number, player: PlayerView | undefined): void {
    this.timeS += deltaS;
    this.cooldownLeftS = Math.max(0, this.cooldownLeftS - deltaS);
    e.attackHitbox = null;
    switch (this.phase) {
      case 'hover':
        this.hover(e, player);
        break;
      case 'telegraph':
        this.telegraph(e, deltaS, player);
        break;
      case 'dive':
        this.dive(e, deltaS);
        break;
      case 'retreat':
        this.retreat(e, deltaS);
        break;
    }
  }

  private hover(e: Enemy, player: PlayerView | undefined): void {
    const h = this.hoverPoint(e);
    e.body.x = h.x;
    e.body.y = h.y;
    if (player) e.facing = player.x < e.body.x ? -1 : 1;
    if (!player || this.cooldownLeftS > 0) return;
    if (Math.abs(player.x - e.body.x) > this.p.diveRangePx) return;
    if (this.flock && !this.flock.tryAcquire(this.id)) return;
    this.phase = 'telegraph';
    this.phaseS = 0;
  }

  private telegraph(e: Enemy, deltaS: number, player: PlayerView | undefined): void {
    this.phaseS += deltaS;
    if (player) e.facing = player.x < e.body.x ? -1 : 1;
    e.body.x += Math.sin(this.phaseS * SHUDDER_RAD_S) * SHUDDER_PX;
    if (this.phaseS + EPSILON < this.p.telegraphS) return;
    if (!player) {
      this.enterRetreat();
      return;
    }
    this.target = { x: player.x, y: player.y - player.h * HALF };
    this.floorY = player.y;
    const dx = this.target.x - e.body.x;
    const dy = this.target.y - (e.body.y - e.body.h * HALF);
    const len = Math.hypot(dx, dy);
    this.dir = len > 0 ? { x: dx / len, y: dy / len } : { x: 0, y: 1 };
    this.distancePx = len + this.p.overshootPx;
    this.travelPx = 0;
    this.swingId = newSwingId();
    this.phase = 'dive';
  }

  private dive(e: Enemy, deltaS: number): void {
    const step = Math.min(this.p.diveSpeedPxS * deltaS, this.distancePx - this.travelPx);
    e.body.x += this.dir.x * step;
    e.body.y = Math.min(e.body.y + this.dir.y * step, this.floorY);
    this.travelPx += step;
    e.facing = this.dir.x < 0 ? -1 : 1;
    e.attackHitbox = {
      rect: { x: e.body.x - e.body.w * HALF, y: e.body.y - e.body.h, w: e.body.w, h: e.body.h },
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
    if (this.travelPx + EPSILON >= this.distancePx) this.enterRetreat();
  }

  private retreat(e: Enemy, deltaS: number): void {
    const h = this.hoverPoint(e);
    const dx = h.x - e.body.x;
    const dy = h.y - e.body.y;
    const len = Math.hypot(dx, dy);
    const step = this.p.retreatSpeedPxS * deltaS;
    if (len <= step) {
      e.body.x = h.x;
      e.body.y = h.y;
      this.phase = 'hover';
      return;
    }
    e.body.x += (dx / len) * step;
    e.body.y += (dy / len) * step;
  }

  private enterRetreat(): void {
    this.phase = 'retreat';
    this.cooldownLeftS = this.p.cooldownS;
    this.flock?.release(this.id);
  }
}
