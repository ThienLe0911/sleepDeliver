export interface SquashTuning {
  /** Độ cứng lò xo (1/s²). */
  stiffness: number;
  /** Lực cản (1/s). */
  damping: number;
  /** Biên lớn nhất quanh 1. */
  limit: number;
}

/** Nén/giãn kiểu lò xo (F22 FR3): `kick` âm là bẹp, dương là vươn; luôn trở về 1. Thuần. */
export class Squash {
  private offset = 0;
  private velocity = 0;

  constructor(private readonly t: SquashTuning) {}

  kick(amount: number): void {
    this.offset = this.clamp(this.offset + amount);
  }

  step(deltaS: number): void {
    this.velocity += (-this.offset * this.t.stiffness - this.velocity * this.t.damping) * deltaS;
    this.offset = this.clamp(this.offset + this.velocity * deltaS);
  }

  get scaleY(): number {
    return 1 + this.offset;
  }

  /** Bù bề ngang để giữ thể tích. */
  get scaleX(): number {
    return 1 / this.scaleY;
  }

  private clamp(v: number): number {
    return Math.max(-this.t.limit, Math.min(this.t.limit, v));
  }
}
