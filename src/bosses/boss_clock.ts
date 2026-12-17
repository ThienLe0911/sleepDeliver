const EPSILON = 1e-9;

/** Nhịp kim giây của trận boss (F7a FR2): mỗi `secondS` giây một nhịp. Mô phỏng thuần. */
export class BossClock {
  elapsedS = 0;
  tickIndex = 0;
  /** Tick này có vừa qua một nhịp hay không. */
  justTicked = false;
  /** Đồng hồ dừng (boss thua, F7c): không đếm nữa. */
  frozen = false;

  constructor(private readonly secondS: number) {}

  step(deltaS: number): void {
    this.justTicked = false;
    if (this.frozen) return;
    this.elapsedS += deltaS;
    const idx = Math.floor((this.elapsedS + EPSILON) / this.secondS);
    if (idx > this.tickIndex) {
      this.tickIndex = idx;
      this.justTicked = true;
    }
  }

  reset(): void {
    this.elapsedS = 0;
    this.tickIndex = 0;
    this.justTicked = false;
    this.frozen = false;
  }
}
