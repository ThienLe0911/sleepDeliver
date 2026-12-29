import type { Player, HookSpot } from '../player';
import type { TransitionData } from '../../core/state_machine/state';
import { PlayerState } from './player_state';

const HALF = 0.5;

/** Dây Leo Đom Đóm (F32 FR1): bay thẳng tới nụ, tới nơi thì hất nhẹ lên và trả lượt trên không. */
export class VinePullState extends PlayerState {
  /** Nụ đang bám (để vẽ dây); null khi không bay. */
  hook: HookSpot | null = null;

  constructor(player: Player) {
    super('vine_pull', player);
  }

  override enter(_previous: string, data: TransitionData): void {
    const p = this.player;
    this.hook = data['hook'] as HookSpot;
    p.lastHookId = this.hook.id;
    p.vx = 0;
    p.vy = 0;
    p.onFloor = false;
    p.coyoteLeftS = 0;
    if (this.hook.x !== p.body.x) p.facing = this.hook.x > p.body.x ? 1 : -1;
    p.onCue('vineShot');
  }

  override exit(): void {
    this.hook = null;
  }

  override physicsUpdate(deltaS: number): void {
    const p = this.player;
    const t = p.vineTuning!;
    const hook = this.hook!;
    const dx = hook.x - p.body.x;
    const dy = hook.y - (p.body.y - p.body.h * HALF);
    const dist = Math.hypot(dx, dy);
    const step = Math.min(t.speedPxS * deltaS, dist);
    const far = dist > t.arrivePx;
    p.vx = far ? (dx / dist) * t.speedPxS : p.vx;
    const blockedX = far && p.world.moveX(p.body, (dx / dist) * step);
    const blockedY = far && p.world.moveY(p.body, (dy / dist) * step) !== null;
    if (far && dist - step > t.arrivePx && !(blockedX || blockedY)) return;
    p.launch(t.launchApexPx);
    // Giữ đà ngang theo hướng dây, không vượt tốc độ chạy.
    const run = p.tuning.runSpeedPxS;
    p.vx = Math.max(-run, Math.min(run, p.vx));
  }
}
