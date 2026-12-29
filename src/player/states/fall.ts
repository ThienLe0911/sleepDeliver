import { PlayerState } from './player_state';
import type { Player } from '../player';

export class FallState extends PlayerState {
  constructor(player: Player) {
    super('fall', player);
  }

  override physicsUpdate(deltaS: number): void {
    if (this.tryStartVine()) return this.machine.physicsUpdate(deltaS);
    if (this.tryStartMistStep()) return this.machine.physicsUpdate(deltaS);
    if (this.tryStartJump()) return this.machine.physicsUpdate(deltaS);
    if (this.tryStartAirJump()) return this.machine.physicsUpdate(deltaS);
    if (this.tryStartAttack()) return this.machine.physicsUpdate(deltaS);
    this.integrate(deltaS);
    if (!this.player.onFloor) return;
    // Buffer còn hiệu lực thì nhảy ngay ở tick chạm đất (FR7); không thì về idle hoặc run.
    if (!this.tryStartJump()) this.machine.transitionTo(this.landedState());
  }
}
