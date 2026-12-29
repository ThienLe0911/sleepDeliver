import { newSwingId } from '../../combat/attack_info';
import type { PlayerView } from '../../combat/combat_target';
import { bodyRect } from '../../combat/hit_resolver';
import type { Enemy, EnemyBehavior } from '../enemy';
import { checkParams } from './params';

const HAT_PARAMS = [
  'bobPx',
  'bobRadS',
  'seeRangePx',
  'rangeXPx',
  'rangeYPx',
  'tiltS',
  'flyPxS',
  'flyS',
  'dizzyS',
  'homePxS',
  'damage',
  'knockbackPxS',
  'hitStopS',
  'shakeStrength',
] as const;
export type HatParams = Record<(typeof HAT_PARAMS)[number], number>;
export const validateHatParams = (p: Record<string, number>): string[] =>
  checkParams(p, HAT_PARAMS, ['bobPx', 'knockbackPxS', 'hitStopS', 'shakeStrength']);

type Phase = 'hover' | 'tilt' | 'fly' | 'dizzy' | 'home';

const HALF = 0.5;
const ARRIVED_PX = 6;

/** Nón Lá Bay (F33 FR5): nghiêng mình lấy đà, bay thẳng, nảy giữa các vách rồi chao đảo nghỉ. */
export class LeafHatBehavior implements EnemyBehavior {
  readonly passable = true;
  /** Số lần đã nảy trong lượt bay này (để vẽ và phát tiếng). */
  bounces = 0;
  private phase: Phase = 'hover';
  private phaseS = 0;
  private timeS = 0;
  private vx = 0;
  private vy = 0;
  private swingId = 0;

  constructor(private readonly p: HatParams) {}

  get phaseName(): Phase {
    return this.phase;
  }

  get phaseElapsedS(): number {
    return this.phaseS;
  }

  reset(): void {
    this.go('hover');
  }

  onStaggered(): void {
    this.go('dizzy');
  }

  step(e: Enemy, deltaS: number, player: PlayerView | undefined): void {
    this.phaseS += deltaS;
    this.timeS += deltaS;
    e.attackHitbox = null;
    switch (this.phase) {
      case 'hover':
        e.body.y = e.home.y + Math.sin(this.timeS * this.p.bobRadS) * this.p.bobPx;
        if (player && this.distance(e, player) <= this.p.seeRangePx) {
          e.facing = player.x < e.body.x ? -1 : 1;
          this.go('tilt');
        }
        return;
      case 'tilt':
        if (this.phaseS < this.p.tiltS) return;
        this.launch(e, player);
        return;
      case 'fly':
        this.fly(e, deltaS);
        return;
      case 'dizzy':
        if (this.phaseS >= this.p.dizzyS) this.go('home');
        return;
      case 'home':
        this.glideHome(e, deltaS);
    }
  }

  private distance(e: Enemy, p: PlayerView): number {
    return Math.hypot(p.x - e.body.x, p.y - e.body.y);
  }

  private launch(e: Enemy, player: PlayerView | undefined): void {
    const dx = player ? player.x - e.body.x : e.facing;
    const dy = player ? player.y - player.h * HALF - (e.body.y - e.body.h * HALF) : 0;
    const d = Math.max(1, Math.hypot(dx, dy));
    this.vx = (dx / d) * this.p.flyPxS;
    this.vy = (dy / d) * this.p.flyPxS;
    this.bounces = 0;
    this.swingId = newSwingId();
    this.go('fly');
  }

  private fly(e: Enemy, deltaS: number): void {
    const b = e.body;
    const half = b.w * HALF;
    const box = e.box ?? {
      x0: e.home.x - this.p.rangeXPx,
      x1: e.home.x + this.p.rangeXPx,
      y0: e.home.y - this.p.rangeYPx,
      y1: e.home.y + this.p.rangeYPx,
    };
    const x = b.x + this.vx * deltaS;
    const y = b.y + this.vy * deltaS;
    b.x = Math.min(box.x1 - half, Math.max(box.x0 + half, x));
    b.y = Math.min(box.y1, Math.max(box.y0 + b.h, y));
    if (b.x !== x) this.bounce(() => (this.vx = -this.vx));
    if (b.y !== y) this.bounce(() => (this.vy = -this.vy));
    if (this.vx !== 0) e.facing = this.vx < 0 ? -1 : 1;
    if (this.phaseS >= this.p.flyS) {
      this.go('dizzy');
      return;
    }
    e.attackHitbox = {
      rect: bodyRect(b),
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

  private bounce(turn: () => void): void {
    turn();
    this.bounces += 1;
    this.swingId = newSwingId();
  }

  private glideHome(e: Enemy, deltaS: number): void {
    const dx = e.home.x - e.body.x;
    const dy = e.home.y - e.body.y;
    const d = Math.hypot(dx, dy);
    const step = this.p.homePxS * deltaS;
    if (d <= step + ARRIVED_PX) {
      e.body.x = e.home.x;
      e.body.y = e.home.y;
      this.timeS = 0;
      this.go('hover');
      return;
    }
    e.body.x += (dx / d) * step;
    e.body.y += (dy / d) * step;
  }

  private go(next: Phase): void {
    this.phase = next;
    this.phaseS = 0;
  }
}
