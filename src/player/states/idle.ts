import { PlayerState } from './player_state';
import type { Player } from '../player';

export class IdleState extends PlayerState {
  constructor(player: Player) {
    super('idle', player);
  }

  override physicsUpdate(deltaS: number): void {
    if (this.tryStartSit()) return this.machine.physicsUpdate(deltaS);
    if (this.tryStartVine()) return this.machine.physicsUpdate(deltaS);
    if (this.tryStartMistStep()) return this.machine.physicsUpdate(deltaS);
    if (this.tryStartJump()) return this.machine.physicsUpdate(deltaS);
    if (this.tryStartLantern()) return this.machine.physicsUpdate(deltaS);
    if (this.tryStartGuard()) return this.machine.physicsUpdate(deltaS);
    if (this.tryStartAttack()) return this.machine.physicsUpdate(deltaS);
    this.integrate(deltaS);
    if (!this.player.onFloor) this.machine.transitionTo('fall');
    else if (this.player.moveAxis() !== 0) this.machine.transitionTo('run');
  }
}
