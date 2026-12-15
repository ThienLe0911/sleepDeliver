import type { ActionInput } from '../core/input/actions';
import { SolidWorld, type Body } from '../core/physics/solid_world';
import { StateMachine } from '../core/state_machine/state_machine';
import { gravityPxS2, jumpSpeedPxS, type PlayerTuning } from '../data_types/player_tuning';
import { FallState } from './states/fall';
import { IdleState } from './states/idle';
import { JumpState } from './states/jump';
import { RunState } from './states/run';

export type Facing = -1 | 1;

/** Lam. Mô phỏng một tick vật lý cố định, không phụ thuộc Phaser (F1a). */
export class Player {
  readonly body: Body;
  readonly machine: StateMachine;
  vx = 0;
  vy = 0;
  facing: Facing = 1;
  onFloor = false;
  coyoteLeftS = 0;
  jumpBufferLeftS = 0;

  readonly gravity: number;
  readonly jumpSpeed: number;

  constructor(
    readonly tuning: PlayerTuning,
    readonly input: ActionInput,
    readonly world: SolidWorld,
    spawn: { x: number; y: number },
  ) {
    this.body = {
      x: spawn.x,
      y: spawn.y,
      w: tuning.bodyWidthPx,
      h: tuning.bodyHeightPx,
    };
    this.gravity = gravityPxS2(tuning);
    this.jumpSpeed = jumpSpeedPxS(tuning);
    this.machine = new StateMachine(
      [new IdleState(this), new RunState(this), new JumpState(this), new FallState(this)],
      'idle',
    );
  }

  get stateName(): string {
    return this.machine.current?.name ?? '';
  }

  /** Một tick: chốt input, cập nhật bộ đếm coyote và buffer, rồi chạy state. */
  step(deltaS: number): void {
    this.input.tick();
    this.updateTimers(deltaS);
    this.machine.physicsUpdate(deltaS);
  }

  /** Hướng bấm: -1, 0, 1. Giữ cả hai thì 0. */
  moveAxis(): number {
    return this.input.axis('move_left', 'move_right');
  }

  private updateTimers(deltaS: number): void {
    if (this.input.justPressed('jump')) this.jumpBufferLeftS = this.tuning.jumpBufferS;
    else this.jumpBufferLeftS = Math.max(0, this.jumpBufferLeftS - deltaS);
    if (this.onFloor) this.coyoteLeftS = this.tuning.coyoteTimeS;
    else this.coyoteLeftS = Math.max(0, this.coyoteLeftS - deltaS);
  }
}
