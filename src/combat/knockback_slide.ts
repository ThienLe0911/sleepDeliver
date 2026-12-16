const EPSILON = 1e-9;
const HALF = 0.5;
const TWO = 2;
/** Quãng đẩy lùi (px) = knockbackPxS × hệ số này (F3d Q1): 200 px/s → 50 px. */
export const SLIDE_SCALE_S = 0.25;

/**
 * Đẩy lùi thật (F3d FR1): trượt `distancePx` trong `durationS`, vận tốc giảm tuyến tính về 0.
 * Mô phỏng thuần, tất định; `step` trả độ dịch x của tick.
 */
export class KnockbackSlide {
  private dir: 1 | -1 = 1;
  private v0 = 0;
  private durationS = 0;
  private elapsedS = 0;

  get active(): boolean {
    return this.durationS > 0 && this.elapsedS + EPSILON < this.durationS;
  }

  start(dir: 1 | -1, distancePx: number, durationS: number): void {
    this.dir = dir;
    this.durationS = durationS;
    this.elapsedS = 0;
    this.v0 = durationS > 0 ? (TWO * distancePx) / durationS : 0;
  }

  cancel(): void {
    this.durationS = 0;
    this.elapsedS = 0;
  }

  step(deltaS: number): number {
    if (!this.active) return 0;
    const t0 = this.elapsedS;
    const t1 = Math.min(this.durationS, t0 + deltaS);
    this.elapsedS = t1;
    // Tích phân v(t) = v0·(1 − t/T) trên [t0, t1].
    const d = this.v0 * (t1 - t0) - (this.v0 * (t1 * t1 - t0 * t0) * HALF) / this.durationS;
    return this.dir * d;
  }
}
