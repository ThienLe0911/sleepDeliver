import type { Player } from '../player';
import { PlayerState } from './player_state';

const EPSILON = 1e-9;

/** Bước Sương (F7c FR4): lướt ngang một quãng cố định, không trọng lực, dừng khi chạm tường. */
export class MistStepState extends PlayerState {
  private elapsedS = 0;
  private dir: 1 | -1 = 1;

  constructor(player: Player) {
    super('mist_step', player);
  }

  override enter(): void {
    const p = this.player;
    const t = p.mistTuning!;
    const axis = p.moveAxis();
    this.dir = axis !== 0 ? (axis > 0 ? 1 : -1) : p.facing;
    p.facing = this.dir;
    this.elapsedS = 0;
    p.vy = 0;
    p.vx = (this.dir * t.distancePx) / t.durationS;
    p.mistCooldownLeftS = t.cooldownS;
    if (!p.onFloor) p.mistAirUsesLeft -= 1;
  }

  override physicsUpdate(deltaS: number): void {
    const p = this.player;
    const durationS = p.mistTuning!.durationS;
    const stepS = Math.min(deltaS, durationS - this.elapsedS);
    this.elapsedS += stepS;
    const blocked = p.world.moveX(p.body, p.vx * stepS);
    if (blocked || this.elapsedS >= durationS - EPSILON) {
      p.vx = 0;
      // Chạm đất hay không do khoảng trống dưới chân quyết định ở tick kế (idle/fall tự xử lý).
      this.machine.transitionTo(p.onFloor ? this.landedState() : 'fall');
    }
  }
}
