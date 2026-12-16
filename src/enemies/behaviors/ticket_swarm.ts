import type { PlayerView } from '../../combat/combat_target';
import { newSwingId } from '../../combat/attack_info';
import { MAX_HIT_STOP_S } from '../../data_types/combat_tuning';
import type { Enemy, EnemyBehavior } from '../enemy';

export const SWARM_PARAMS = [
  'driftSpeedPxS',
  'leashPx',
  'swirlSpeedRadS',
  'swirlTightMult',
  'ticketCount',
  'ticketRadiusPx',
  'biteRangePx',
  'pulseIntervalS',
  'pulseWarnS',
  'pulseActiveS',
  'pulseReachPx',
  'hoverBobPx',
  'hoverSpeedRadS',
  'damage',
  'knockbackPxS',
  'hitStopS',
  'shakeStrength',
] as const;

export type SwarmParams = Record<(typeof SWARM_PARAMS)[number], number>;

/** Trả danh sách lỗi (BR1), mỗi lỗi nêu tên param. */
export function validateSwarmParams(p: Record<string, number>): string[] {
  const errors: string[] = [];
  for (const k of SWARM_PARAMS) {
    if (typeof p[k] !== 'number') errors.push(`params.${k} bị thiếu`);
  }
  if (errors.length > 0) return errors;
  const v = p as SwarmParams;
  for (const k of [
    'driftSpeedPxS',
    'leashPx',
    'swirlSpeedRadS',
    'ticketRadiusPx',
    'biteRangePx',
    'pulseWarnS',
    'pulseActiveS',
    'hoverSpeedRadS',
    'damage',
  ] as const) {
    if (!(v[k] > 0)) errors.push(`params.${k} phải > 0`);
  }
  for (const k of ['hoverBobPx', 'pulseReachPx', 'knockbackPxS', 'shakeStrength'] as const) {
    if (!(v[k] >= 0)) errors.push(`params.${k} phải >= 0`);
  }
  if (!(Number.isInteger(v.ticketCount) && v.ticketCount > 0)) {
    errors.push('params.ticketCount phải là số nguyên > 0');
  }
  if (!(v.swirlTightMult >= 1)) errors.push('params.swirlTightMult phải >= 1');
  if (!(v.pulseIntervalS > v.pulseWarnS + v.pulseActiveS)) {
    errors.push('params.pulseIntervalS phải > pulseWarnS + pulseActiveS');
  }
  if (!(v.hitStopS >= 0 && v.hitStopS <= MAX_HIT_STOP_S)) {
    errors.push(`params.hitStopS phải trong [0, ${MAX_HIT_STOP_S}]`);
  }
  return errors;
}

const TWO = 2;
const FULL_TURN_RAD = Math.PI * TWO;
const HALF = 0.5;
const EPSILON = 1e-9;

/** Vị trí `count` mảnh vé cách đều trên vòng bán kính `radiusPx`, xoay `angleRad` (để vẽ). */
export function ticketOffsets(
  count: number,
  radiusPx: number,
  angleRad: number,
): { x: number; y: number }[] {
  return Array.from({ length: count }, (_, i) => {
    const a = angleRad + (i / count) * FULL_TURN_RAD;
    return { x: Math.cos(a) * radiusPx, y: Math.sin(a) * radiusPx };
  });
}

type Phase = 'seek' | 'warn' | 'pulse';

/**
 * Bầy Vé Lạc (F4c): một thân, trôi tới Lam, xoáy chặt lại (`warn`) rồi cắt một đợt ngắn
 * (`pulse`), lặp đều mỗi `pulseIntervalS`.
 */
export class SwarmBehavior implements EnemyBehavior {
  swirlAngle = 0;
  private phase: Phase = 'seek';
  private phaseS = 0;
  private timeS = 0;
  private cooldownLeftS = 0;
  private swingId = 0;

  constructor(private readonly p: SwarmParams) {}

  get phaseName(): Phase {
    return this.phase;
  }

  /** Hệ số xoáy chặt (> 1 khi báo hiệu) để vẽ. */
  get tightness(): number {
    return this.phase === 'warn' ? this.p.swirlTightMult : 1;
  }

  reset(): void {
    this.phase = 'seek';
    this.phaseS = 0;
    this.timeS = 0;
    this.cooldownLeftS = 0;
  }

  onStaggered(): void {
    this.phase = 'seek';
    this.cooldownLeftS = this.p.pulseIntervalS;
  }

  step(e: Enemy, deltaS: number, player: PlayerView | undefined): void {
    this.timeS += deltaS;
    this.swirlAngle += this.p.swirlSpeedRadS * this.tightness * deltaS;
    this.cooldownLeftS = Math.max(0, this.cooldownLeftS - deltaS);
    e.attackHitbox = null;
    if (this.phase === 'seek') this.seek(e, deltaS, player);
    else if (this.phase === 'warn') this.warn(e, deltaS);
    else this.pulse(e, deltaS);
  }

  private center(e: Enemy): { x: number; y: number } {
    return { x: e.body.x, y: e.body.y - e.body.h * HALF };
  }

  private seek(e: Enemy, deltaS: number, player: PlayerView | undefined): void {
    const home = { x: e.home.x, y: e.home.y - e.body.h * HALF };
    const c = this.center(e);
    let target = {
      x: home.x + Math.cos(this.timeS * this.p.hoverSpeedRadS) * this.p.hoverBobPx,
      y: home.y + Math.sin(this.timeS * this.p.hoverSpeedRadS) * this.p.hoverBobPx,
    };
    let chasing = false;
    if (player) {
      const chest = { x: player.x, y: player.y - player.h * HALF };
      const near = Math.hypot(chest.x - c.x, chest.y - c.y) <= e.data.detectRadiusPx;
      const inLeash = Math.hypot(chest.x - home.x, chest.y - home.y) <= this.p.leashPx;
      if (near && inLeash) {
        target = chest;
        chasing = true;
      }
    }
    const dx = target.x - c.x;
    const dy = target.y - c.y;
    const len = Math.hypot(dx, dy);
    const step = this.p.driftSpeedPxS * deltaS;
    const move = len <= step ? { x: dx, y: dy } : { x: (dx / len) * step, y: (dy / len) * step };
    let nx = c.x + move.x;
    let ny = c.y + move.y;
    const off = Math.hypot(nx - home.x, ny - home.y);
    if (off > this.p.leashPx) {
      nx = home.x + ((nx - home.x) / off) * this.p.leashPx;
      ny = home.y + ((ny - home.y) / off) * this.p.leashPx;
    }
    e.body.x = nx;
    e.body.y = ny + e.body.h * HALF;
    if (chasing && player) {
      e.facing = player.x < e.body.x ? -1 : 1;
      const dist = Math.hypot(player.x - nx, player.y - player.h * HALF - ny);
      if (dist <= this.p.biteRangePx && this.cooldownLeftS <= 0) {
        this.phase = 'warn';
        this.phaseS = 0;
        this.cooldownLeftS = this.p.pulseIntervalS;
      }
    }
  }

  private warn(e: Enemy, deltaS: number): void {
    this.phaseS += deltaS;
    if (this.phaseS + EPSILON >= this.p.pulseWarnS) {
      this.phase = 'pulse';
      this.phaseS = 0;
      this.swingId = newSwingId();
      this.pulse(e, 0);
    }
  }

  private pulse(e: Enemy, deltaS: number): void {
    if (deltaS > 0) this.phaseS += deltaS;
    if (this.phaseS + EPSILON >= this.p.pulseActiveS && deltaS > 0) {
      this.phase = 'seek';
      return;
    }
    e.attackHitbox = {
      // Thân chặn Lam nên chỉ chạm mép: đợt cắt vươn thêm `pulseReachPx` mỗi bên (F3e Q5).
      rect: {
        x: e.body.x - e.body.w * HALF - this.p.pulseReachPx,
        y: e.body.y - e.body.h,
        w: e.body.w + this.p.pulseReachPx * TWO,
        h: e.body.h,
      },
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
