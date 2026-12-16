import type { Body } from '../core/physics/solid_world';
import type { DummyTuning } from '../data_types/combat_tuning';
import { newSwingId, type AttackInfo } from './attack_info';
import type { CombatTarget } from './combat_target';
import { Health } from './health';
import { attackRect, bodyRect, type Hitbox, type Hurtbox } from './hit_resolver';

const EPSILON = 1e-9;
/** Hệ số đổi knockback (px/s) thành độ giật lùi hiển thị (px): chỉ hình ảnh. */
const RECOIL_S = 0.06;

export type DummyState = 'idle' | 'down';
export type DummyAttackPhase = 'wait' | 'telegraph' | 'active';

/**
 * Hình nộm tập (F3a FR7): đứng yên, nhận đòn, hết máu thì nằm xuống rồi hồi; tùy chọn ra đòn
 * có báo hiệu để thử bị đánh. Mô phỏng thuần, tất định.
 */
export class TrainingDummy implements CombatTarget {
  readonly body: Body;
  readonly health: Health;
  state: DummyState = 'idle';
  flashLeftS = 0;
  attackPhase: DummyAttackPhase = 'wait';
  /** Hướng vung đã chốt lúc bắt đầu báo hiệu. */
  facing: 1 | -1 = -1;
  private staggerLeftS = 0;
  private resetLeftS = 0;
  private phaseLeftS: number;
  private recoilPx = 0;
  private swingId = 0;

  constructor(
    readonly id: string,
    x: number,
    y: number,
    private readonly tuning: DummyTuning,
    readonly attacks: boolean,
  ) {
    this.body = { x, y, w: tuning.bodyWidthPx, h: tuning.bodyHeightPx };
    this.health = new Health(tuning.maxHealth);
    this.phaseLeftS = this.waitDurationS;
  }

  private get waitDurationS(): number {
    const a = this.tuning.attack;
    return a.intervalS - a.telegraphS - a.activeS;
  }

  /** Độ giật lùi hiển thị (px), tắt dần trong `flashS`. */
  get recoilOffsetPx(): number {
    return this.tuning.flashS > 0 ? this.recoilPx * (this.flashLeftS / this.tuning.flashS) : 0;
  }

  get hurtbox(): Hurtbox | null {
    if (this.state === 'down') return null;
    return { id: this.id, faction: 'enemy', rect: bodyRect(this.body) };
  }

  get hitbox(): Hitbox | null {
    if (this.state === 'down' || this.attackPhase !== 'active') return null;
    const a = this.tuning.attack;
    return {
      rect: attackRect(this.body, this.facing, a.reachPx, a.heightPx, a.bottomOffsetPx),
      info: this.attackInfo(),
    };
  }

  private attackInfo(): AttackInfo {
    const a = this.tuning.attack;
    return {
      damage: a.damage,
      knockbackPxS: a.knockbackPxS,
      hitStopS: a.hitStopS,
      shakeStrength: a.shakeStrength,
      parryable: true,
      grantsOil: false,
      ownerId: this.id,
      faction: 'enemy',
      swingId: this.swingId,
    };
  }

  get staggered(): boolean {
    return this.staggerLeftS > EPSILON;
  }

  /** Bị parry (F3b FR6): hủy báo hiệu và đòn, không ra đòn trong `durationS`, chu kỳ bắt đầu lại từ đầu. */
  stagger(durationS: number = this.tuning.staggerS): void {
    if (this.state === 'down') return;
    this.staggerLeftS = durationS;
    this.attackPhase = 'wait';
    this.phaseLeftS = this.waitDurationS;
  }

  /** Nhận đòn; `dir` là hướng bị đẩy (-1 trái, 1 phải). Không có khoảng bất khả xâm phạm riêng. */
  takeHit(info: AttackInfo, dir: 1 | -1): number {
    if (this.state === 'down') return 0;
    const lost = this.health.damage(info.damage, 1, 0);
    if (lost === 0) return 0;
    this.flashLeftS = this.tuning.flashS;
    this.recoilPx = dir * info.knockbackPxS * RECOIL_S;
    if (this.health.isDead) {
      this.state = 'down';
      this.resetLeftS = this.tuning.resetAfterS;
      this.attackPhase = 'wait';
      this.phaseLeftS = this.waitDurationS;
      this.staggerLeftS = 0;
    }
    return lost;
  }

  /** Về nguyên trạng ban đầu (Lam hồi sinh). */
  reset(): void {
    this.health.restoreFull(0);
    this.state = 'idle';
    this.flashLeftS = 0;
    this.staggerLeftS = 0;
    this.attackPhase = 'wait';
    this.phaseLeftS = this.waitDurationS;
  }

  step(deltaS: number, targetX: number): void {
    this.flashLeftS = Math.max(0, this.flashLeftS - deltaS);
    if (this.state === 'down') {
      this.resetLeftS -= deltaS;
      if (this.resetLeftS <= EPSILON) {
        this.state = 'idle';
        this.health.restoreFull(0);
      }
      return;
    }
    if (this.staggerLeftS > 0) {
      this.staggerLeftS = Math.max(0, this.staggerLeftS - deltaS);
      return;
    }
    if (!this.attacks) return;
    this.phaseLeftS -= deltaS;
    if (this.phaseLeftS > EPSILON) return;
    const a = this.tuning.attack;
    if (this.attackPhase === 'wait') {
      this.attackPhase = 'telegraph';
      this.phaseLeftS = a.telegraphS;
      this.facing = targetX < this.body.x ? -1 : 1;
    } else if (this.attackPhase === 'telegraph') {
      this.attackPhase = 'active';
      this.phaseLeftS = a.activeS;
      this.swingId = newSwingId();
    } else {
      this.attackPhase = 'wait';
      this.phaseLeftS = this.waitDurationS;
    }
  }
}
