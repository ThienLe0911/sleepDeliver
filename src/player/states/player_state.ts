import { State } from '../../core/state_machine/state';
import type { Player } from '../player';

/** Lớp cơ sở: các state đều dùng chung một bước tích phân và quy tắc bắt đầu nhảy. */
export abstract class PlayerState extends State {
  constructor(
    name: string,
    protected readonly player: Player,
  ) {
    super(name);
  }

  /** Nhảy được khi có lệnh trong buffer và còn đứng đất hoặc còn coyote (BR2, BR3). */
  protected tryStartJump(): boolean {
    const p = this.player;
    if (p.jumpBufferLeftS <= 0 || !(p.onFloor || p.coyoteLeftS > 0)) return false;
    p.vy = -p.jumpSpeed;
    p.onFloor = false;
    p.coyoteLeftS = 0;
    p.jumpBufferLeftS = 0;
    this.machine.transitionTo('jump');
    return true;
  }

  /** Cánh Đom Đóm (F23 FR6): nhảy thêm trên không; sắp chạm đất thì để dành cho nhảy thường. */
  protected tryStartAirJump(): boolean {
    const p = this.player;
    if (!p.canAirJump || p.jumpBufferLeftS <= 0 || !p.input.justPressed('jump')) return false;
    const t = p.airJumpTuning!;
    if (p.vy > 0 && p.world.floorWithin(p.body, t.landingGracePx)) return false;
    p.airJumpsLeft -= 1;
    p.jumpBufferLeftS = 0;
    p.vy = -Math.sqrt(p.gravity * (t.apexHeightPx + t.apexHeightPx));
    p.onCue('wingJump');
    this.machine.transitionTo('jump', { forceReenter: true });
    return true;
  }

  /** Vào đòn 1 khi có lệnh đánh trong buffer (F3a FR4); chỉ khi Lam có combat. */
  protected tryStartAttack(): boolean {
    const p = this.player;
    if (!p.combat || p.attackBufferLeftS <= 0) return false;
    p.attackBufferLeftS = 0;
    this.machine.transitionTo('attack_1');
    return true;
  }

  /** Vào `guard` khi vừa bấm guard, đứng đất và hết cooldown (F3b FR3). */
  protected tryStartGuard(): boolean {
    const p = this.player;
    if (!p.combat || !p.onFloor || p.guardCooldownLeftS > 0) return false;
    if (!p.input.justPressed('guard')) return false;
    this.machine.transitionTo('guard');
    return true;
  }

  /** Vào `lantern_cast` khi vừa bấm L, đứng đất và đủ dầu; trừ dầu ngay (F3c FR4). */
  protected tryStartLantern(): boolean {
    const p = this.player;
    if (!p.combat || !p.oil || !p.onFloor || !p.input.justPressed('lantern')) return false;
    if (!p.oil.spend(p.combat.lantern.castCost)) return false;
    this.machine.transitionTo('lantern_cast');
    return true;
  }

  /** Ngồi ghế khi vừa bấm `interact`, đứng trên đất và có ghế trong tầm (F5b FR2). */
  protected tryStartSit(): boolean {
    const p = this.player;
    if (!p.benchTuning || !p.onFloor || !p.input.justPressed('interact')) return false;
    const bench = p.benchProvider(p);
    if (!bench) return false;
    p.sittingAt = bench;
    this.machine.transitionTo('sit_bench');
    return true;
  }

  /** Bắn dây leo tới nụ trong tầm bằng `interact` (F32 FR1). */
  protected tryStartVine(): boolean {
    const p = this.player;
    if (!p.input.justPressed('interact')) return false;
    const hook = p.reachableHook();
    if (!hook) return false;
    this.machine.transitionTo('vine_pull', { hook });
    return true;
  }

  /** Vào `mist_step` khi vừa bấm `dash` và Bước Sương dùng được (F7c FR4, FR5). */
  protected tryStartMistStep(): boolean {
    const p = this.player;
    if (!p.input.justPressed('dash') || !p.canMistStep) return false;
    this.machine.transitionTo('mist_step');
    return true;
  }

  protected applyGravity(deltaS: number): void {
    const p = this.player;
    const g = p.vy > 0 ? p.gravity * p.tuning.fallGravityMultiplier : p.gravity;
    p.vy = Math.min(p.vy + g * deltaS, p.tuning.maxFallSpeedPxS);
  }

  protected applyHorizontal(deltaS: number): void {
    const p = this.player;
    const t = p.tuning;
    const axis = p.moveAxis();
    if (axis !== 0) p.facing = axis > 0 ? 1 : -1;
    const accel = t.runSpeedPxS / t.groundAccelTimeS;
    const decel = t.runSpeedPxS / t.groundDecelTimeS;
    const air = p.onFloor ? 1 : t.airControlFactor;
    const rate = (axis !== 0 ? accel : decel) * p.surfFactor * air * deltaS;
    const target = axis * t.runSpeedPxS * p.paceFactor * p.surfFactor;
    const diff = target - p.vx;
    p.vx = Math.abs(diff) <= rate ? target : p.vx + Math.sign(diff) * rate;
  }

  /** Vận tốc → vị trí, xử lý va chạm. Trả true nếu đập trần. */
  protected moveStep(deltaS: number): boolean {
    const p = this.player;
    if (p.world.moveX(p.body, p.vx * deltaS)) p.vx = 0;
    const hit = p.world.moveY(p.body, p.vy * deltaS);
    p.onFloor = hit === 'floor';
    if (hit !== null) p.vy = 0;
    return hit === 'ceiling';
  }

  protected integrate(deltaS: number): boolean {
    this.applyHorizontal(deltaS);
    this.applyGravity(deltaS);
    return this.moveStep(deltaS);
  }

  /** Sau khi chạm đất: về idle hoặc run theo input. */
  protected landedState(): string {
    return this.player.moveAxis() !== 0 ? 'run' : 'idle';
  }
}
