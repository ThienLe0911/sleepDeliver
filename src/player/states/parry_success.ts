import type { CombatTuning } from '../../data_types/combat_tuning';
import type { Player } from '../player';
import { PlayerState } from './player_state';

const EPSILON = 1e-9;

/** Vừa parry thành công (F3b FR3): đứng yên `parrySuccessS`, bất khả xâm phạm do `Player.resolveHit` đặt. */
export class ParrySuccessState extends PlayerState {
  private elapsedS = 0;

  constructor(
    player: Player,
    private readonly combat: CombatTuning,
  ) {
    super('parry_success', player);
  }

  override enter(): void {
    this.elapsedS = 0;
    this.player.vx = 0;
  }

  override physicsUpdate(deltaS: number): void {
    const p = this.player;
    p.vx = 0;
    this.applyGravity(deltaS);
    this.moveStep(deltaS);
    this.elapsedS += deltaS;
    if (this.elapsedS + EPSILON >= this.combat.guard.parrySuccessS) {
      this.machine.transitionTo(p.onFloor ? this.landedState() : 'fall');
    }
  }
}
