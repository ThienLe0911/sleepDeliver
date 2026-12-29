import { newSwingId, type AttackInfo } from '../combat/attack_info';
import { Health } from '../combat/health';
import { LampOil } from '../combat/lamp_oil';
import { attackRect, type Hitbox } from '../combat/hit_resolver';
import type { BenchTuning } from '../data_types/bench_tuning';
import type { MistStepTuning } from '../data_types/mist_step_tuning';
import { MIST_STEP_ABILITY } from '../data_types/mist_step_tuning';
import { FIREFLY_WINGS_ABILITY, type DoubleJumpTuning } from '../data_types/double_jump_tuning';
import type { CombatTuning } from '../data_types/combat_tuning';
import type { ActionInput } from '../core/input/actions';
import { SolidWorld, type Body } from '../core/physics/solid_world';
import { StateMachine } from '../core/state_machine/state_machine';
import { gravityPxS2, jumpSpeedPxS, type PlayerTuning } from '../data_types/player_tuning';
import { FIREFLY_VINE_ABILITY, type VineTuning } from '../data_types/vine_tuning';
import { AttackState } from './states/attack';
import { DozingBenchState, SitBenchState } from './states/bench_states';
import { DeadState } from './states/dead';
import { FallState } from './states/fall';
import { GuardState } from './states/guard';
import { HurtState } from './states/hurt';
import { IdleState } from './states/idle';
import { JumpState } from './states/jump';
import { MistStepState } from './states/mist_step';
import { LanternCastState } from './states/lantern_cast';
import { ParrySuccessState } from './states/parry_success';
import { RunState } from './states/run';
import { VinePullState } from './states/vine_pull';

export type Facing = -1 | 1;

export const PLAYER_ID = 'lam';

/** Lam. Mô phỏng một tick vật lý cố định, không phụ thuộc Phaser (F1a). */
export interface HitResult {
  kind: 'hurt' | 'blocked' | 'parried' | 'ignored';
  lost: number;
}

/** Chỗ ngồi của một ghế đá (F5b): giữa chân, y là mặt đất. */
export interface BenchSpot {
  id: string;
  x: number;
  y: number;
}

/** Điểm móc của Dây Leo Đom Đóm (F32). */
export interface HookSpot {
  id: string;
  x: number;
  y: number;
}

export class Player {
  readonly body: Body;
  readonly machine: StateMachine;
  vx = 0;
  vy = 0;
  facing: Facing = 1;
  onFloor = false;
  coyoteLeftS = 0;
  jumpBufferLeftS = 0;
  attackBufferLeftS = 0;
  /** Đòn đã trúng mục tiêu: bỏ phần lao tới còn lại của lần vung (F3d FR3). */
  lungeStopped = false;
  /** Hitbox đang sống của đòn đánh (chỉ trong pha active), null nếu không có. */
  activeHitbox: Hitbox | null = null;
  /** Cửa sổ parry đang mở (do `GuardState` đặt, F3b). */
  parryWindowOpen = false;
  guardCooldownLeftS = 0;
  /** Có khi người chơi có combat (F3a); null thì bấm attack không có tác dụng. */
  readonly health: Health | null;
  /** Dầu Đèn (F3c); null nếu không có combat. */
  readonly oil: LampOil | null;
  /** Gọi đúng một lần khi Lam hết máu (MainScene nối vào `playerDied`). */
  /** Tiếng hiệu ứng cục bộ của Lam (F12 FR5); `MainScene` nối vào `SfxPlayer`. */
  onCue: (id: 'swing' | 'lanternSkill' | 'lamHurt' | 'wingJump' | 'vineShot' | 'oilBite') => void =
    () => {};
  /** Mang Vảy Mặc Cả thì cá không đòi được gì (F33 FR7). */
  fishProof: () => boolean = () => false;
  onDied: () => void = () => {};
  /** Gọi sau khi hồi sinh (`CombatWorld` nối vào để hồi quái). */
  onRespawned: () => void = () => {};
  /** Trả true nếu scene tự xử lý hồi sinh (ghế cuối ở phòng khác, F10a FR5). */
  respawnRedirect: (() => boolean) | null = null;
  /** Cho biết ghế đá Lam có thể ngồi lúc này (tầm, quái, ...), hoặc null (F5b FR2). */
  benchProvider: (p: Player) => BenchSpot | null = () => null;
  /** Gọi khi vừa ngồi xuống ghế (hồi, lưu, ...). */
  onSat: (bench: BenchSpot) => void = () => {};
  /** Gọi khi đứng dậy khỏi ghế. */
  onStoodUp: () => void = () => {};
  /** Ghế đang ngồi; null khi không ngồi. */
  sittingAt: BenchSpot | null = null;
  /** Kỹ năng đã mở chưa (F7c); `MainScene` nối vào `GameState.abilities`. */
  abilityProvider: (id: string) => boolean = () => false;
  mistCooldownLeftS = 0;
  mistAirUsesLeft = 0;
  /** Lượt nhảy thêm còn lại trên không (Cánh Đom Đóm, F23). */
  airJumpsLeft = 0;
  /** Hệ số tốc độ chạy tạm thời (bào tử buồn ngủ, F30 FR4). */
  paceFactor = 1;
  /** Đà lướt trên nước (F35); `TrailWorld` đặt khi chạm mặt đỡ. */
  surfFactor = 1;
  /** Nụ dây leo đang trong tầm (F32); null thì nút tương tác không bắn dây. */
  /** Nụ vừa móc: chưa chạm đất hay móc nụ khác thì không móc lại (F32 BR1). */
  lastHookId: string | null = null;
  hookProvider: (p: Player) => HookSpot | null = () => null;
  private spawn: { x: number; y: number };

  readonly gravity: number;
  readonly jumpSpeed: number;

  constructor(
    readonly tuning: PlayerTuning,
    readonly input: ActionInput,
    readonly world: SolidWorld,
    spawn: { x: number; y: number },
    readonly combat?: CombatTuning,
    readonly benchTuning?: BenchTuning,
    readonly mistTuning?: MistStepTuning,
    readonly airJumpTuning?: DoubleJumpTuning,
    readonly vineTuning?: VineTuning,
  ) {
    this.body = {
      x: spawn.x,
      y: spawn.y,
      w: tuning.bodyWidthPx,
      h: tuning.bodyHeightPx,
    };
    this.gravity = gravityPxS2(tuning);
    this.jumpSpeed = jumpSpeedPxS(tuning);
    this.spawn = { x: spawn.x, y: spawn.y };
    this.health = combat ? new Health(combat.maxHealth) : null;
    this.oil = combat ? new LampOil(combat.lantern.maxOil) : null;
    const states = [
      new IdleState(this),
      new RunState(this),
      new JumpState(this),
      new FallState(this),
    ];
    if (combat) {
      combat.attacks.forEach((_, i) => states.push(new AttackState(this, combat, i)));
      states.push(
        new HurtState(this, combat),
        new DeadState(this, combat),
        new GuardState(this, combat),
        new ParrySuccessState(this, combat),
        new LanternCastState(this, combat),
      );
    }
    if (mistTuning) states.push(new MistStepState(this));
    if (vineTuning) states.push(new VinePullState(this));
    if (benchTuning) states.push(new SitBenchState(this, benchTuning), new DozingBenchState(this));
    this.machine = new StateMachine(states, 'idle');
  }

  /** Bước Sương dùng được lúc này: có dữ liệu, đã mở kỹ năng, hết hồi chiêu, còn lượt trên không. */
  get canMistStep(): boolean {
    if (!this.mistTuning || !this.abilityProvider(MIST_STEP_ABILITY)) return false;
    if (this.mistCooldownLeftS > 0) return false;
    return this.onFloor || this.mistAirUsesLeft > 0;
  }

  get canAirJump(): boolean {
    if (!this.airJumpTuning || this.onFloor || this.airJumpsLeft <= 0) return false;
    return this.abilityProvider(FIREFLY_WINGS_ABILITY);
  }

  /** Trả lại mọi lượt trên không (chạm đất, nấm nảy). */
  refreshAirMoves(): void {
    if (this.mistTuning) this.mistAirUsesLeft = this.mistTuning.airUsesPerJump;
    if (this.airJumpTuning) this.airJumpsLeft = this.airJumpTuning.airUsesPerJump;
  }

  /** Bị hất thẳng lên tới độ cao `apexPx` (nấm nảy, F23 FR5). */
  launch(apexPx: number): void {
    this.vy = -Math.sqrt(this.gravity * (apexPx + apexPx));
    this.onFloor = false;
    this.coyoteLeftS = 0;
    this.jumpBufferLeftS = 0;
    this.refreshAirMoves();
    this.machine.transitionTo('jump', { forceReenter: true, uncut: true });
  }

  /** Nụ dây leo bắn tới được lúc này (F32 FR1). */
  reachableHook(): HookSpot | null {
    if (!this.vineTuning || !this.abilityProvider(FIREFLY_VINE_ABILITY)) return null;
    return this.hookProvider(this);
  }

  /** Đang ngồi hoặc ngủ gật trên ghế (F5b). */
  get isSitting(): boolean {
    return this.stateName === 'sit_bench' || this.stateName === 'dozing_bench';
  }

  /** Điểm hồi sinh mới (ghế đá cuối, F5b FR3). */
  setRespawn(x: number, y: number): void {
    this.spawn = { x, y };
  }

  /** Đứng dậy khỏi ghế: xóa ghế đang ngồi và báo (F5b FR5). */
  standUp(): void {
    this.sittingAt = null;
    this.onStoodUp();
  }

  get stateName(): string {
    return this.machine.current?.name ?? '';
  }

  /**
   * Một tick: chốt input, cập nhật bộ đếm coyote và buffer, rồi chạy state.
   * `frozen` (hit-stop): chỉ chốt input và ghi nhận lệnh đánh để không mất lệnh bấm; mô phỏng
   * đứng yên và các bộ đếm không chạy.
   */
  step(deltaS: number, frozen = false): void {
    this.input.tick();
    if (frozen) {
      if (this.combat && this.input.justPressed('attack')) {
        this.attackBufferLeftS = this.combat.attackBufferS;
      }
      return;
    }
    this.updateTimers(deltaS);
    this.machine.physicsUpdate(deltaS);
  }

  /**
   * Trúng một đòn (F3a FR6). `dir` là hướng bị hất (-1 trái, 1 phải); `factor` là hệ số sát
   * thương nhận (độ khó). Trả số máu mất; 0 khi bất khả xâm phạm, đã hết máu hoặc không có combat.
   */
  takeHit(info: AttackInfo, dir: Facing, factor = 1): number {
    if (!this.health || !this.combat) return 0;
    const lost = this.health.damage(info.damage, factor, this.combat.invulnerableAfterHitS);
    if (lost === 0) return 0;
    this.machine.transitionTo(this.health.isDead ? 'dead' : 'hurt', { dir });
    if (!this.health.isDead) this.onCue('lamHurt');
    return lost;
  }

  /**
   * Phân xử một đòn trúng Lam (F3b FR4). `attackerCenterX` là tâm đòn theo trục x (để biết trước/sau).
   * `hurt`: mất máu và bị hất (như `takeHit`); `blocked`: đỡ ngoài cửa sổ parry; `parried`: parry;
   * `ignored`: bất khả xâm phạm hoặc đã hết máu.
   */
  resolveHit(info: AttackInfo, attackerCenterX: number, factor = 1): HitResult {
    const h = this.health;
    const c = this.combat;
    if (!h || !c || h.isInvulnerable || h.isDead) return { kind: 'ignored', lost: 0 };
    const dir: Facing = this.body.x >= attackerCenterX ? 1 : -1;
    const inFront = (attackerCenterX - this.body.x) * this.facing >= 0;
    if (this.stateName === 'guard' && inFront) {
      if (this.parryWindowOpen && info.parryable) {
        h.grantInvulnerable(c.guard.parrySuccessS);
        this.machine.transitionTo('parry_success');
        return { kind: 'parried', lost: 0 };
      }
      const lost = h.damage(
        info.damage,
        factor * c.guard.guardDamageFactor,
        c.guard.guardInvulnerableS,
      );
      if (h.isDead) this.machine.transitionTo('dead', { dir });
      else this.vx = dir * c.guard.guardKnockbackPxS;
      return { kind: 'blocked', lost };
    }
    if (info.oilPrice !== undefined && this.fishProof()) return { kind: 'ignored', lost: 0 };
    if (info.oilPrice !== undefined && this.oil?.spend(info.oilPrice)) {
      // Cá Mặc Cả: trả bằng dầu thì khỏi mất tim (F33 FR4).
      h.grantInvulnerable(c.invulnerableAfterHitS);
      this.onCue('oilBite');
      return { kind: 'ignored', lost: 0 };
    }
    const lost = this.takeHit(info, dir, factor);
    return { kind: lost > 0 ? 'hurt' : 'ignored', lost };
  }

  /** Hồi sinh ở điểm xuất hiện với đầy máu và một khoảng bất khả xâm phạm (BR5). */
  respawn(): void {
    if (this.respawnRedirect?.()) {
      this.vx = 0;
      this.vy = 0;
      this.health?.restoreFull(this.combat!.invulnerableAfterHitS);
      this.oil?.restoreFull();
      return;
    }
    this.body.x = this.spawn.x;
    this.body.y = this.spawn.y;
    this.vx = 0;
    this.vy = 0;
    this.health?.restoreFull(this.combat!.invulnerableAfterHitS);
    this.oil?.restoreFull();
    this.onRespawned();
  }

  /** Dựng `AttackInfo` cho một lần vung của đòn thứ `index` (0..2). */
  makeAttackInfo(index: number, swingId: number): AttackInfo {
    const a = this.combat!.attacks[index]!;
    return {
      damage: a.damage,
      knockbackPxS: a.knockbackPxS,
      hitStopS: a.hitStopS,
      shakeStrength: a.shakeStrength,
      parryable: false,
      grantsOil: true,
      ownerId: PLAYER_ID,
      faction: 'player',
      swingId,
    };
  }

  newSwing(): number {
    return newSwingId();
  }

  /** Hitbox của chiêu đèn lồng (F3c FR4): phía trước theo thân và hướng mặt. */
  lanternHitbox(swingId: number): Hitbox {
    const l = this.combat!.lantern;
    return {
      rect: attackRect(this.body, this.facing, l.reachPx, l.heightPx, l.bottomOffsetPx),
      info: {
        damage: l.damage,
        knockbackPxS: l.knockbackPxS,
        hitStopS: l.hitStopS,
        shakeStrength: l.shakeStrength,
        parryable: false,
        grantsOil: false,
        kindles: true,
        ownerId: PLAYER_ID,
        faction: 'player',
        swingId,
      },
    };
  }

  /** Hitbox phía trước theo thân và hướng mặt (F3a FR3). */
  swingRect(index: number): Hitbox['rect'] {
    const a = this.combat!.attacks[index]!;
    return attackRect(this.body, this.facing, a.reachPx, a.heightPx, a.bottomOffsetPx);
  }

  /** Hướng bấm: -1, 0, 1. Giữ cả hai thì 0. */
  moveAxis(): number {
    return this.input.axis('move_left', 'move_right');
  }

  private updateTimers(deltaS: number): void {
    if (this.input.justPressed('jump')) this.jumpBufferLeftS = this.tuning.jumpBufferS;
    else this.jumpBufferLeftS = Math.max(0, this.jumpBufferLeftS - deltaS);
    this.health?.tick(deltaS);
    this.guardCooldownLeftS = Math.max(0, this.guardCooldownLeftS - deltaS);
    this.mistCooldownLeftS = Math.max(0, this.mistCooldownLeftS - deltaS);
    if (this.onFloor) {
      this.refreshAirMoves();
      this.lastHookId = null;
    }
    if (this.combat) {
      if (this.input.justPressed('attack')) this.attackBufferLeftS = this.combat.attackBufferS;
      else this.attackBufferLeftS = Math.max(0, this.attackBufferLeftS - deltaS);
    }
    if (this.onFloor) this.coyoteLeftS = this.tuning.coyoteTimeS;
    else this.coyoteLeftS = Math.max(0, this.coyoteLeftS - deltaS);
  }
}
