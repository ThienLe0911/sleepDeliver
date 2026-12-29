import { PlayerState } from './player_state';
import type { Player } from '../player';
import type { TransitionData } from '../../core/state_machine/state';

export class JumpState extends PlayerState {
  private heldS = 0;
  private cutDone = false;

  constructor(player: Player) {
    super('jump', player);
  }

  override enter(_previous: string, data: TransitionData): void {
    this.heldS = 0;
    // Nấm nảy hất lên thì không cần giữ phím (F23 FR5).
    this.cutDone = data['uncut'] === true;
  }

  override physicsUpdate(deltaS: number): void {
    const p = this.player;
    if (this.tryStartVine()) return this.machine.physicsUpdate(deltaS);
    if (this.tryStartMistStep()) return this.machine.physicsUpdate(deltaS);
    if (this.tryStartAirJump()) return this.machine.physicsUpdate(deltaS);
    if (this.tryStartAttack()) return this.machine.physicsUpdate(deltaS);
    this.heldS += deltaS;
    // Cắt độ cao một lần: nhả phím khi đang đi lên và đã giữ đủ tối thiểu (BR4).
    if (
      !this.cutDone &&
      p.vy < 0 &&
      !p.input.isDown('jump') &&
      this.heldS >= p.tuning.jumpMinHoldS
    ) {
      p.vy *= p.tuning.jumpCutFactor;
      this.cutDone = true;
    }
    const hitCeiling = this.integrate(deltaS);
    if (hitCeiling || p.vy >= 0) this.machine.transitionTo('fall');
  }
}
