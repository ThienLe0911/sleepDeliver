import type { CombatTuning } from '../../data_types/combat_tuning';
import type { Player } from '../player';
import { PlayerState } from './player_state';

const EPSILON = 1e-9;
const LAST_ATTACK_INDEX = 2;
const NEXT_ATTACK_OFFSET = 2; // tên state đánh số từ 1, chỉ số từ 0

/**
 * Một đòn của combo ô giấy (F3a FR4): startup → active → recovery. Thời gian đo theo tick cố định
 * (so sánh với thời gian trước khi cộng tick này, nên startup dài đúng `startupS`).
 */
export class AttackState extends PlayerState {
  private elapsedS = 0;
  private swingId = 0;

  constructor(
    player: Player,
    private readonly combat: CombatTuning,
    private readonly index: number,
  ) {
    super(`attack_${index + 1}`, player);
  }

  override enter(): void {
    this.elapsedS = 0;
    this.swingId = this.player.newSwing();
    this.player.onCue('swing');
    this.player.lungeStopped = false;
    this.player.activeHitbox = null;
  }

  override exit(): void {
    this.player.activeHitbox = null;
    // Hết chuỗi (đòn 3 hoặc bị ngắt): bỏ lệnh còn dư để không tự vào đòn mới ngoài ý muốn.
    if (this.index === LAST_ATTACK_INDEX) this.player.attackBufferLeftS = 0;
  }

  override physicsUpdate(deltaS: number): void {
    const p = this.player;
    const a = this.combat.attacks[this.index]!;
    const before = this.elapsedS;
    const startedActive = before + EPSILON >= a.startupS;
    const finishedActive = before + EPSILON >= a.startupS + a.activeS;

    p.vx = finishedActive || p.lungeStopped ? 0 : p.facing * a.stepPxS;
    this.applyGravity(deltaS);
    this.moveStep(deltaS);
    this.elapsedS += deltaS;

    if (startedActive && !finishedActive) {
      p.activeHitbox = {
        rect: p.swingRect(this.index),
        info: p.makeAttackInfo(this.index, this.swingId),
      };
    } else {
      p.activeHitbox = null;
    }

    if (!finishedActive) return;
    // Recovery: có lệnh trong buffer thì nối đòn kế (BR: đòn 3 không nối thêm).
    if (p.attackBufferLeftS > 0 && this.index < LAST_ATTACK_INDEX) {
      p.attackBufferLeftS = 0;
      this.machine.transitionTo(`attack_${this.index + NEXT_ATTACK_OFFSET}`);
      return;
    }
    if (this.elapsedS + EPSILON >= a.startupS + a.activeS + a.recoveryS) {
      this.machine.transitionTo(p.onFloor ? this.landedState() : 'fall');
    }
  }
}
