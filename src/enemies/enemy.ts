import { newSwingId, type AttackInfo } from '../combat/attack_info';
import type { CombatTarget, PlayerView } from '../combat/combat_target';
import { Health } from '../combat/health';
import { KnockbackSlide, SLIDE_SCALE_S } from '../combat/knockback_slide';
import { bodyRect, type Hitbox, type Hurtbox } from '../combat/hit_resolver';
import type { Body } from '../core/physics/solid_world';
import { State } from '../core/state_machine/state';
import { StateMachine } from '../core/state_machine/state_machine';
import type { EnemyData } from '../data_types/enemy_data';

const EPSILON = 1e-9;

export type EnemyMode = 'restless' | 'asleep';

/** Đám bào tử làm buồn ngủ, hoặc hút dầu đèn khi đang bám. */
export interface Influence {
  cloud?: { x: number; y: number; radiusPx: number };
  oilPerS?: number;
}

/** Hành vi hung của một loại quái (F4a FR3): chạy mỗi tick khi `restless` và không bị choáng. */
export interface EnemyBehavior {
  step(e: Enemy, deltaS: number, player: PlayerView | undefined): void;
  /** Về trạng thái ban đầu (reset). */
  reset?(): void;
  /** Bị choáng (parry): hủy đòn đang chuẩn bị. */
  onStaggered?(): void;
  /** Lam đi xuyên qua được. */
  readonly passable?: boolean;
  /** Đang lặn: không đánh, không nhận đòn (F33 FR4). */
  readonly hidden?: boolean;
  /** Ảnh hưởng không phải đòn đánh lên Lam (F30 FR4, FR6). */
  readonly influence?: Influence | null;
  /** Bắt đầu ngủ thiếp: nhả mọi thứ đang giữ (ví dụ token đàn). */
  onDozing?(): void;
}

class RestlessState extends State {
  constructor(private readonly e: Enemy) {
    super('restless');
  }

  override physicsUpdate(deltaS: number): void {
    const e = this.e;
    if (e.staggerLeftS > 0) {
      e.staggerLeftS = Math.max(0, e.staggerLeftS - deltaS);
      e.attackHitbox = null;
      return;
    }
    e.behavior.step(e, deltaS, e.lastPlayer);
  }
}

class AsleepState extends State {
  private dir: 1 | -1 = 1;

  constructor(private readonly e: Enemy) {
    super('asleep');
  }

  override enter(): void {
    this.dir = 1;
    this.e.attackHitbox = null;
  }

  override physicsUpdate(deltaS: number): void {
    const e = this.e;
    const d = e.data;
    e.body.x += this.dir * d.wanderSpeedPxS * deltaS;
    const off = e.body.x - e.home.x;
    if (Math.abs(off) >= d.wanderRangePx) {
      this.dir = off > 0 ? -1 : 1;
      e.body.x = e.home.x + Math.sign(off) * d.wanderRangePx;
    }
    e.facing = this.dir;
  }
}

class DozingState extends State {
  constructor(private readonly e: Enemy) {
    super('dozing');
  }

  override enter(): void {
    this.e.dozingElapsedS = 0;
    this.e.attackHitbox = null;
  }

  override physicsUpdate(deltaS: number): void {
    const e = this.e;
    e.dozingElapsedS += deltaS;
    if (e.dozingElapsedS + EPSILON >= e.data.dozingS) this.machine.transitionTo('gone');
  }
}

class GoneState extends State {
  constructor() {
    super('gone');
  }
}

/**
 * Quái (F4a, kiến trúc §7): thực thể chiến đấu đọc từ `EnemyData`. Hết máu thì ngủ thiếp rồi
 * tan (không có "chết"); khu đã ngủ thì quái hiền, không đánh và không nhận đòn.
 */
export class Enemy implements CombatTarget {
  readonly body: Body;
  readonly health: Health;
  readonly home: { x: number; y: number };
  facing: 1 | -1 = -1;
  flashLeftS = 0;
  staggerLeftS = 0;
  dozingElapsedS = 0;
  /** Hành vi đặt hitbox ở đây mỗi tick; chỉ có hiệu lực khi `restless`. */
  attackHitbox: Hitbox | null = null;
  lastPlayer: PlayerView | undefined;
  mode: EnemyMode = 'restless';
  aggro = false;
  /** Khoảng đất quái được đứng (F23 FR11); null thì không giới hạn (quái bay). */
  ground: { min: number; max: number } | null = null;
  /** Khoảng trống quái bay được, đã trừ tường (F33 FR5); null thì theo tầm trong dữ liệu. */
  box: { x0: number; x1: number; y0: number; y1: number } | null = null;
  onAggroChanged: (enemy: Enemy, aggro: boolean) => void = () => {};
  /** Quái ngủ thiếp (hết máu, tan thành đốm sáng); F12 phát tiếng. */
  onSlept: () => void = () => {};
  private readonly slide = new KnockbackSlide();
  private contactSwingId = newSwingId();
  private readonly machine: StateMachine;

  constructor(
    readonly id: string,
    readonly data: EnemyData,
    readonly behavior: EnemyBehavior,
    x: number,
    y: number,
  ) {
    this.body = { x, y, w: data.bodyWidthPx, h: data.bodyHeightPx };
    this.home = { x, y };
    this.health = new Health(data.maxHealth);
    this.machine = new StateMachine(
      [new RestlessState(this), new AsleepState(this), new DozingState(this), new GoneState()],
      'restless',
    );
  }

  get stateName(): string {
    return this.machine.current?.name ?? '';
  }

  /** Tiến độ ngủ thiếp 0→1 (hiển thị mờ dần thành đốm sáng); 1 khi đã `gone`. */
  get dozingProgress(): number {
    if (this.stateName === 'gone') return 1;
    if (this.stateName !== 'dozing') return 0;
    return Math.min(1, this.dozingElapsedS / this.data.dozingS);
  }

  get hurtbox(): Hurtbox | null {
    if (this.stateName !== 'restless' || this.behavior.hidden === true) return null;
    return { id: this.id, faction: 'enemy', rect: bodyRect(this.body) };
  }

  get hitbox(): Hitbox | null {
    if (this.stateName !== 'restless' || this.behavior.hidden === true) return null;
    return this.attackHitbox ?? this.contactHitbox();
  }

  /** Quái hung (`restless`) chặn Lam đi xuyên (F3e FR1). */
  get blocksPlayer(): boolean {
    return (
      this.stateName === 'restless' && this.behavior.passable !== true && !this.behavior.hidden
    );
  }

  /** Va chạm thân (F3e FR2): thân quái là hitbox khi không choáng và `contactDamage > 0`. */
  private contactHitbox(): Hitbox | null {
    const d = this.data;
    if (d.contactDamage <= 0 || this.staggerLeftS > 0) return null;
    return {
      rect: bodyRect(this.body),
      info: {
        damage: d.contactDamage,
        knockbackPxS: d.contactKnockbackPxS,
        hitStopS: d.contactHitStopS,
        shakeStrength: d.contactShakeStrength,
        parryable: false,
        grantsOil: false,
        ownerId: this.id,
        faction: 'enemy',
        swingId: this.contactSwingId,
      },
    };
  }

  takeHit(info: AttackInfo, dir: 1 | -1): number {
    if (this.stateName !== 'restless') return 0;
    const lost = this.health.damage(info.damage, 1, 0);
    if (lost === 0) return 0;
    this.flashLeftS = this.data.flashS;
    this.slide.start(dir, info.knockbackPxS * SLIDE_SCALE_S, this.data.flashS);
    if (this.health.isDead) {
      this.attackHitbox = null;
      this.behavior.onDozing?.();
      this.machine.transitionTo('dozing');
      this.onSlept();
    }
    return lost;
  }

  stagger(): void {
    if (this.stateName !== 'restless') return;
    this.staggerLeftS = this.data.staggerS;
    this.attackHitbox = null;
    this.behavior.onStaggered?.();
  }

  step(deltaS: number, _targetX: number, player?: PlayerView): void {
    this.lastPlayer = player;
    this.contactSwingId = newSwingId();
    this.flashLeftS = Math.max(0, this.flashLeftS - deltaS);
    this.machine.physicsUpdate(deltaS);
    if (this.stateName === 'restless') this.body.x += this.slide.step(deltaS);
    if (this.ground)
      this.body.x = Math.min(this.ground.max, Math.max(this.ground.min, this.body.x));
    this.updateAggro(player);
  }

  /** Chuyển chế độ khu (F6 gọi theo `ZoneStateMachine`): `asleep` hiền, `restless` hung. */
  setMode(mode: EnemyMode): void {
    this.mode = mode;
    this.resetState();
  }

  /** Về điểm gốc, đầy máu, giữ chế độ hiện tại (Lam hồi sinh, ghế đá). */
  reset(): void {
    this.resetState();
  }

  private resetState(): void {
    this.health.restoreFull(0);
    this.body.x = this.home.x;
    this.body.y = this.home.y;
    this.flashLeftS = 0;
    this.staggerLeftS = 0;
    this.slide.cancel();
    this.attackHitbox = null;
    this.behavior.reset?.();
    this.machine.transitionTo(this.mode === 'asleep' ? 'asleep' : 'restless', {
      forceReenter: true,
    });
  }

  private updateAggro(player: PlayerView | undefined): void {
    let next = false;
    if (this.stateName === 'restless' && player) {
      const dx = player.x - this.body.x;
      const dy = player.y - this.body.y;
      next = Math.hypot(dx, dy) <= this.data.detectRadiusPx;
    }
    if (next !== this.aggro) {
      this.aggro = next;
      this.onAggroChanged(this, next);
    }
  }
}
