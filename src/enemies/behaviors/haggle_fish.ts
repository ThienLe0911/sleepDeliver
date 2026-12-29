import { newSwingId } from '../../combat/attack_info';
import type { PlayerView } from '../../combat/combat_target';
import { bodyRect } from '../../combat/hit_resolver';
import type { Enemy, EnemyBehavior } from '../enemy';
import { checkParams } from './params';

const FISH_PARAMS = [
  'swimSpeedPxS',
  'swimRangePx',
  'seeRangePx',
  'seeHeightPx',
  'bubbleS',
  'leapS',
  'leapPx',
  'apexPx',
  'biteAt',
  'waitS',
  'oilPrice',
  'damage',
  'knockbackPxS',
  'hitStopS',
  'shakeStrength',
] as const;
export type FishParams = Record<(typeof FISH_PARAMS)[number], number>;
export const validateFishParams = (p: Record<string, number>): string[] =>
  checkParams(p, FISH_PARAMS, ['knockbackPxS', 'hitStopS', 'shakeStrength']);

type Phase = 'swim' | 'bubble' | 'leap';

const APEX_FACTOR = 4;

/** Cá Mặc Cả (F33 FR4): sủi bọt báo chỗ, phóng khỏi nước theo vòng cung, cắn lấy dầu. */
export class HaggleFishBehavior implements EnemyBehavior {
  readonly passable = true;
  private phase: Phase = 'swim';
  private phaseS = 0;
  private waitS = 0;
  private wander: 1 | -1 = 1;
  private fromX = 0;
  private toX = 0;
  private swingId = 0;

  constructor(private readonly p: FishParams) {}

  get phaseName(): Phase {
    return this.phase;
  }

  get phaseElapsedS(): number {
    return this.phaseS;
  }

  /** Vị trí trên vòng cung, 0..1. */
  get leapProgress(): number {
    return this.phase === 'leap' ? Math.min(1, this.phaseS / this.p.leapS) : 0;
  }

  get hidden(): boolean {
    return this.phase !== 'leap';
  }

  reset(): void {
    this.go('swim');
    this.waitS = 0;
  }

  onStaggered(): void {
    // Bị đỡ trúng thì rơi thẳng xuống từ chỗ đang bay.
    this.toX = this.fromX;
  }

  step(e: Enemy, deltaS: number, player: PlayerView | undefined): void {
    this.phaseS += deltaS;
    this.waitS = Math.max(0, this.waitS - deltaS);
    e.attackHitbox = null;
    switch (this.phase) {
      case 'swim':
        this.swim(e, deltaS);
        if (player && this.waitS === 0 && this.sees(e, player)) {
          e.facing = player.x < e.body.x ? -1 : 1;
          this.go('bubble');
        }
        return;
      case 'bubble':
        if (this.phaseS < this.p.bubbleS) return;
        this.fromX = e.body.x;
        this.toX = this.inWater(e, this.landing(e, player));
        e.facing = this.toX < this.fromX ? -1 : 1;
        this.swingId = newSwingId();
        this.go('leap');
        return;
      case 'leap':
        this.leap(e);
    }
  }

  private swim(e: Enemy, deltaS: number): void {
    e.body.y = e.home.y;
    e.body.x += this.wander * this.p.swimSpeedPxS * deltaS;
    const off = e.body.x - e.home.x;
    if (Math.abs(off) >= this.p.swimRangePx) this.wander = off > 0 ? -1 : 1;
    e.facing = this.wander;
  }

  private leap(e: Enemy): void {
    const u = this.leapProgress;
    e.body.x = this.fromX + (this.toX - this.fromX) * u;
    e.body.y = e.home.y - this.p.apexPx * APEX_FACTOR * u * (1 - u);
    if (u >= 1) {
      this.waitS = this.p.waitS;
      this.go('swim');
      return;
    }
    e.attackHitbox = {
      rect: bodyRect(e.body),
      info: {
        damage: this.p.damage,
        knockbackPxS: this.p.knockbackPxS,
        hitStopS: this.p.hitStopS,
        shakeStrength: this.p.shakeStrength,
        parryable: true,
        grantsOil: false,
        oilPrice: this.p.oilPrice,
        ownerId: e.id,
        faction: 'enemy',
        swingId: this.swingId,
      },
    };
  }

  private sees(e: Enemy, p: PlayerView): boolean {
    const near = Math.abs(p.x - e.body.x) <= this.p.seeRangePx;
    return near && Math.abs(p.y - e.home.y) <= this.p.seeHeightPx;
  }

  /** Nhắm để lúc rơi xuống (phần `biteAt` của vòng cung) thì ngang ngực Lam. */
  private landing(e: Enemy, p: PlayerView | undefined): number {
    const over = p ? (p.x - e.body.x) / this.p.biteAt : e.facing * this.p.leapPx;
    return e.body.x + Math.max(-this.p.leapPx, Math.min(this.p.leapPx, over));
  }

  private inWater(e: Enemy, x: number): number {
    return e.ground ? Math.min(e.ground.max, Math.max(e.ground.min, x)) : x;
  }

  private go(next: Phase): void {
    this.phase = next;
    this.phaseS = 0;
  }
}
