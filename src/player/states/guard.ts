import type { CombatTuning } from '../../data_types/combat_tuning';
import type { Player } from '../player';
import { PlayerState } from './player_state';

const EPSILON = 1e-9;

/**
 * Giữ ô đỡ đòn (F3b FR3): đứng yên, vẫn chịu trọng lực, không đổi hướng mặt. Cửa sổ parry chỉ mở
 * ở `parryWindowS` đầu tiên kể từ lúc vào state (đo theo thời gian trước khi cộng tick này).
 */
export class GuardState extends PlayerState {
  private elapsedS = 0;

  constructor(
    player: Player,
    private readonly combat: CombatTuning,
  ) {
    super('guard', player);
  }

  override enter(): void {
    this.elapsedS = 0;
    this.player.parryWindowOpen = false;
    this.player.attackBufferLeftS = 0;
  }

  override exit(): void {
    const p = this.player;
    p.parryWindowOpen = false;
    p.guardCooldownLeftS = this.combat.guard.guardCooldownS;
  }

  override physicsUpdate(deltaS: number): void {
    const p = this.player;
    const t = p.tuning;
    this.player.parryWindowOpen = this.elapsedS + EPSILON < this.combat.guard.parryWindowS;
    this.elapsedS += deltaS;
    const decel = (t.runSpeedPxS / t.groundDecelTimeS) * deltaS;
    p.vx = Math.abs(p.vx) <= decel ? 0 : p.vx - Math.sign(p.vx) * decel;
    this.applyGravity(deltaS);
    this.moveStep(deltaS);
    if (!p.onFloor) this.machine.transitionTo('fall');
    else if (!p.input.isDown('guard')) this.machine.transitionTo(this.landedState());
  }
}
