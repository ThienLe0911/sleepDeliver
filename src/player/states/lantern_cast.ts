import type { CombatTuning } from '../../data_types/combat_tuning';
import type { Player } from '../player';
import { PlayerState } from './player_state';

const EPSILON = 1e-9;

/**
 * Chiêu đèn lồng (F3c FR4): startup → active (tia sáng phía trước) → recovery, đứng yên.
 * Thời gian đo trước khi cộng tick (như đòn ô giấy).
 */
export class LanternCastState extends PlayerState {
  private elapsedS = 0;
  private swingId = 0;

  constructor(
    player: Player,
    private readonly combat: CombatTuning,
  ) {
    super('lantern_cast', player);
  }

  override enter(): void {
    this.elapsedS = 0;
    this.swingId = this.player.newSwing();
    this.player.onCue('lanternSkill');
    this.player.activeHitbox = null;
    this.player.attackBufferLeftS = 0;
  }

  override exit(): void {
    this.player.activeHitbox = null;
  }

  override physicsUpdate(deltaS: number): void {
    const p = this.player;
    const l = this.combat.lantern;
    const before = this.elapsedS;
    p.vx = 0;
    this.applyGravity(deltaS);
    this.moveStep(deltaS);
    this.elapsedS += deltaS;
    const live = before + EPSILON >= l.startupS && before + EPSILON < l.startupS + l.activeS;
    p.activeHitbox = live ? p.lanternHitbox(this.swingId) : null;
    if (this.elapsedS + EPSILON >= l.startupS + l.activeS + l.recoveryS) {
      this.machine.transitionTo(p.onFloor ? this.landedState() : 'fall');
    }
  }
}
