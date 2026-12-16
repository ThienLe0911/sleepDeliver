import type { TransitionData } from '../../core/state_machine/state';
import type { CombatTuning } from '../../data_types/combat_tuning';
import type { Player } from '../player';
import { PlayerState } from './player_state';

const EPSILON = 1e-9;

/** Bị đòn trúng (F3a FR6): mất điều khiển trong `hurtStunS`, bị hất lùi rồi chậm dần. */
export class HurtState extends PlayerState {
  private elapsedS = 0;

  constructor(
    player: Player,
    private readonly combat: CombatTuning,
  ) {
    super('hurt', player);
  }

  override enter(_previous: string, data: TransitionData): void {
    const p = this.player;
    const dir = data['dir'] === 1 ? 1 : -1;
    this.elapsedS = 0;
    p.vx = dir * this.combat.hurtKnockbackXPxS;
    p.vy = -this.combat.hurtKnockbackYPxS;
    p.onFloor = false;
  }

  override physicsUpdate(deltaS: number): void {
    const p = this.player;
    const c = this.combat;
    // Lực đẩy tắt dần về 0 đúng lúc hết choáng.
    const drag = c.hurtStunS > 0 ? (c.hurtKnockbackXPxS / c.hurtStunS) * deltaS : Infinity;
    p.vx = Math.abs(p.vx) <= drag ? 0 : p.vx - Math.sign(p.vx) * drag;
    this.applyGravity(deltaS);
    this.moveStep(deltaS);
    this.elapsedS += deltaS;
    if (this.elapsedS + EPSILON >= c.hurtStunS) {
      this.machine.transitionTo(p.onFloor ? this.landedState() : 'fall');
    }
  }
}
