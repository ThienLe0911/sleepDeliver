export interface HeldNoteTiming {
  delayS: number;
  /** Đi xa thì cũng chỉ tắt sau ngần này giây. */
  minShowS: number;
  fadeS: number;
  leavePx: number;
}

/** Bảng chữ ở lại tới khi bấm E hoặc Lam đi xa chỗ nó hiện ra (F39). Mô phỏng thuần. */
export class HeldNote {
  private elapsedS: number;
  private closingS: number | null = null;

  constructor(
    private readonly at: { x: number; y: number },
    private readonly timing: HeldNoteTiming,
  ) {
    this.elapsedS = -timing.delayS;
  }

  get done(): boolean {
    return this.closingS !== null && this.closingS >= this.timing.fadeS;
  }

  get alpha(): number {
    const { fadeS } = this.timing;
    return Math.max(0, Math.min(1, this.elapsedS / fadeS, 1 - (this.closingS ?? 0) / fadeS));
  }

  step(deltaS: number, lam: { x: number; y: number }, dismissPressed: boolean): void {
    this.elapsedS += deltaS;
    if (this.closingS !== null) {
      this.closingS += deltaS;
      return;
    }
    const { fadeS, minShowS, leavePx } = this.timing;
    const left = Math.hypot(lam.x - this.at.x, lam.y - this.at.y) > leavePx;
    if ((dismissPressed && this.elapsedS >= fadeS) || (left && this.elapsedS >= minShowS))
      this.closingS = 0;
  }
}
