import type { PlayerView } from '../../combat/combat_target';
import type { Enemy, EnemyBehavior, Influence } from '../enemy';
import { checkParams } from './params';

const MOTH_PARAMS = [
  'hoverRadiusPx',
  'hoverBobPx',
  'hoverSpeedRadS',
  'seekRangePx',
  'seekSpeedPxS',
  'leashPx',
  'clingDistPx',
  'clingLiftPx',
  'clingS',
  'oilPerS',
  'flingPxS',
  'flingS',
  'cooldownS',
] as const;
export type OilMothParams = Record<(typeof MOTH_PARAMS)[number], number>;
export const validateOilMothParams = (p: Record<string, number>): string[] =>
  checkParams(p, MOTH_PARAMS, ['hoverRadiusPx', 'hoverBobPx', 'clingLiftPx']);

type Phase = 'hover' | 'seek' | 'cling' | 'flung' | 'home';

const HALF = 0.5;
const EPSILON = 1;

/** Đom Đóm Ăn Sáng (F30 FR6): bay tới bám đèn của Lam, hút dầu; Lam vung, lướt hay đỡ thì văng ra. */
export class OilMothBehavior implements EnemyBehavior {
  readonly passable = true;
  private phase: Phase = 'hover';
  private phaseS = 0;
  private timeS = 0;
  private waitS = 0;
  private flingDir = 1;

  constructor(private readonly p: OilMothParams) {}

  get phaseName(): Phase {
    return this.phase;
  }

  get influence(): Influence | null {
    return this.phase === 'cling' ? { oilPerS: this.p.oilPerS } : null;
  }

  reset(): void {
    this.go('hover');
    this.waitS = 0;
  }

  onStaggered(): void {
    this.fling();
  }

  step(e: Enemy, deltaS: number, player: PlayerView | undefined): void {
    this.phaseS += deltaS;
    this.timeS += deltaS;
    this.waitS = Math.max(0, this.waitS - deltaS);
    e.attackHitbox = null;
    const home = this.perch(e);
    switch (this.phase) {
      case 'hover':
        e.body.x = home.x;
        e.body.y = home.y;
        if (player) e.facing = player.x < e.body.x ? -1 : 1;
        if (player && this.waitS === 0 && this.near(e, player, this.p.seekRangePx)) this.go('seek');
        return;
      case 'seek': {
        if (!player || Math.hypot(e.body.x - e.home.x, e.body.y - e.home.y) > this.p.leashPx) {
          this.go('home');
          return;
        }
        const lamp = this.lampOf(player);
        if (!this.glide(e, lamp, this.p.seekSpeedPxS * deltaS)) return;
        if (player.shaking === true) this.fling();
        else this.go('cling');
        return;
      }
      case 'cling': {
        if (!player) {
          this.go('home');
          return;
        }
        const lamp = this.lampOf(player);
        e.body.x = lamp.x;
        e.body.y = lamp.y;
        e.facing = player.facing > 0 ? -1 : 1;
        this.flingDir = player.facing;
        if (player.shaking === true || this.phaseS >= this.p.clingS) this.fling();
        return;
      }
      case 'flung': {
        const left = Math.max(0, 1 - this.phaseS / this.p.flingS);
        e.body.x += this.flingDir * this.p.flingPxS * left * deltaS;
        e.body.y -= this.p.flingPxS * left * HALF * deltaS;
        if (this.phaseS >= this.p.flingS) this.go('home');
        return;
      }
      case 'home':
        if (this.glide(e, home, this.p.seekSpeedPxS * deltaS)) this.go('hover');
    }
  }

  private perch(e: Enemy): { x: number; y: number } {
    const a = this.timeS * this.p.hoverSpeedRadS;
    return {
      x: e.home.x + Math.cos(a) * this.p.hoverRadiusPx,
      y: e.home.y + Math.sin(a + a) * this.p.hoverBobPx,
    };
  }

  /** Chỗ bám: ngọn đèn trước ngực Lam. */
  private lampOf(p: PlayerView): { x: number; y: number } {
    return { x: p.x + p.facing * this.p.clingDistPx, y: p.y - this.p.clingLiftPx };
  }

  private near(e: Enemy, p: PlayerView, px: number): boolean {
    return Math.hypot(p.x - e.body.x, p.y - e.body.y) <= px;
  }

  /** Bay thẳng tới `to`; trả true khi đã tới. */
  private glide(e: Enemy, to: { x: number; y: number }, step: number): boolean {
    const dx = to.x - e.body.x;
    const dy = to.y - e.body.y;
    const d = Math.hypot(dx, dy);
    if (d <= step + EPSILON) {
      e.body.x = to.x;
      e.body.y = to.y;
      return true;
    }
    e.body.x += (dx / d) * step;
    e.body.y += (dy / d) * step;
    if (dx !== 0) e.facing = dx < 0 ? -1 : 1;
    return false;
  }

  private fling(): void {
    this.go('flung');
    this.waitS = this.p.cooldownS;
  }

  private go(next: Phase): void {
    this.phase = next;
    this.phaseS = 0;
  }
}
