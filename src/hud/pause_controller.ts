/**
 * Tạm dừng (F9 FR2). Giữ luôn bộ cộng dồn thời gian của vòng tick để lúc dừng không cộng dồn
 * và bỏ dừng không tua nhanh. Logic thuần, không biết Phaser.
 */
export class PauseController {
  private on = false;
  private accumulatorS = 0;

  constructor(
    private readonly tickS: number,
    private readonly maxStepsPerFrame: number,
  ) {}

  get paused(): boolean {
    return this.on;
  }

  /** Bật/tắt tạm dừng. `locked` (cú máy, chuyển pha) chỉ chặn việc BẬT. Trả trạng thái mới. */
  toggle(locked: boolean): boolean {
    if (this.on) this.on = false;
    else if (!locked) this.on = true;
    return this.on;
  }

  resume(): void {
    this.on = false;
  }

  /** Thêm thời gian của một khung; bỏ qua khi đang dừng. */
  feed(deltaS: number): void {
    if (this.on) return;
    this.accumulatorS += Math.min(deltaS, this.maxStepsPerFrame * this.tickS);
  }

  /** Còn một tick để chạy không? Trừ vào bộ cộng dồn. Luôn false khi đang dừng. */
  takeTick(): boolean {
    if (this.on || this.accumulatorS < this.tickS) return false;
    this.accumulatorS -= this.tickS;
    return true;
  }
}
