import type { CombatTuning } from '../../data_types/combat_tuning';
import type { Player } from '../player';
import { PlayerState } from './player_state';

const EPSILON = 1e-9;

/**
 * Hết máu (F3a FR6, BR5): ngủ gục `deathDurationS` rồi hồi sinh ở điểm xuất hiện với đầy máu.
 * Placeholder cho "về ghế đá cuối" của F5; không mất gì.
 */
export class DeadState extends PlayerState {
  private elapsedS = 0;

  constructor(
    player: Player,
    private readonly combat: CombatTuning,
  ) {
    super('dead', player);
  }

  override enter(): void {
    const p = this.player;
    this.elapsedS = 0;
    p.vx = 0;
    p.attackBufferLeftS = 0;
    p.onDied();
  }

  override exit(): void {
    this.player.attackBufferLeftS = 0;
  }

  override physicsUpdate(deltaS: number): void {
    const p = this.player;
    p.vx = 0;
    this.applyGravity(deltaS);
    this.moveStep(deltaS);
    this.elapsedS += deltaS;
    if (this.elapsedS + EPSILON >= this.combat.deathDurationS) {
      p.respawn();
      this.machine.transitionTo('idle');
    }
  }
}
