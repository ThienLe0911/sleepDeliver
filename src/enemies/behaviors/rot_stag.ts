import { newSwingId } from '../../combat/attack_info';
import type { PlayerView } from '../../combat/combat_target';
import { bodyRect } from '../../combat/hit_resolver';
import type { Enemy, EnemyBehavior } from '../enemy';
import { checkParams } from './params';

const STAG_PARAMS = [
  'grazeSpeedPxS',
  'grazeRangePx',
  'seeRangePx',
  'seeHeightPx',
  'pawS',
  'chargeSpeedPxS',
  'chargePx',
  'pantS',
  'edgePx',
  'hornPx',
  'damage',
  'knockbackPxS',
  'hitStopS',
  'shakeStrength',
] as const;
export type RotStagParams = Record<(typeof STAG_PARAMS)[number], number>;
export const validateRotStagParams = (p: Record<string, number>): string[] =>
  checkParams(p, STAG_PARAMS, ['edgePx', 'hornPx', 'knockbackPxS', 'hitStopS', 'shakeStrength']);

type Phase = 'graze' | 'paw' | 'charge' | 'pant';

const HALF = 0.5;

/** Hươu Gỗ Mục (F30 FR5): cào đất báo hiệu, húc thẳng một mạch, rồi đứng thở. */
export class RotStagBehavior implements EnemyBehavior {
  private phase: Phase = 'graze';
  private phaseS = 0;
  private wander: 1 | -1 = 1;
  private ranPx = 0;
  private swingId = 0;

  constructor(private readonly p: RotStagParams) {}

  get phaseName(): Phase {
    return this.phase;
  }

  get phaseElapsedS(): number {
    return this.phaseS;
  }

  reset(): void {
    this.go('graze');
    this.wander = 1;
  }

  onStaggered(): void {
    this.go('pant');
  }

  step(e: Enemy, deltaS: number, player: PlayerView | undefined): void {
    this.phaseS += deltaS;
    e.attackHitbox = null;
    switch (this.phase) {
      case 'graze':
        this.graze(e, deltaS, player);
        return;
      case 'paw':
        if (this.phaseS < this.p.pawS) return;
        this.go('charge');
        this.ranPx = 0;
        this.swingId = newSwingId();
        return;
      case 'charge':
        this.charge(e, deltaS);
        return;
      case 'pant':
        if (this.phaseS >= this.p.pantS) this.go('graze');
    }
  }

  private graze(e: Enemy, deltaS: number, player: PlayerView | undefined): void {
    if (player) {
      const dx = player.x - e.body.x;
      const level = Math.abs(player.y - e.body.y) <= this.p.seeHeightPx;
      if (level && Math.abs(dx) <= this.p.seeRangePx) {
        e.facing = dx < 0 ? -1 : 1;
        this.go('paw');
        return;
      }
    }
    e.body.x += this.wander * this.p.grazeSpeedPxS * deltaS;
    const off = e.body.x - e.home.x;
    if (Math.abs(off) >= this.p.grazeRangePx || this.atEdge(e, this.wander))
      this.wander = this.wander > 0 ? -1 : 1;
    e.facing = this.wander;
  }

  private charge(e: Enemy, deltaS: number): void {
    const step = this.p.chargeSpeedPxS * deltaS;
    e.body.x += e.facing * step;
    this.ranPx += step;
    const r = bodyRect(e.body);
    const front = e.facing > 0 ? r.x : r.x - this.p.hornPx;
    e.attackHitbox = {
      rect: { x: front, y: r.y, w: r.w + this.p.hornPx, h: r.h },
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
    if (this.ranPx >= this.p.chargePx || this.atEdge(e, e.facing)) {
      e.attackHitbox = null;
      this.go('pant');
    }
  }

  /** Sắp hết khoảng đất đứng được theo hướng `dir`. */
  private atEdge(e: Enemy, dir: 1 | -1): boolean {
    if (!e.ground) return false;
    const reach = this.p.edgePx + e.body.w * HALF;
    return dir > 0 ? e.body.x + reach >= e.ground.max : e.body.x - reach <= e.ground.min;
  }

  private go(next: Phase): void {
    this.phase = next;
    this.phaseS = 0;
  }
}
