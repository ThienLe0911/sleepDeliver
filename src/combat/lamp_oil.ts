/** Dầu Đèn (F3c FR1): hồi khi đánh trúng bằng ô giấy, tiêu khi tung chiêu đèn lồng. Mô phỏng thuần. */
export class LampOil {
  current: number;

  constructor(readonly max: number) {
    this.current = max;
  }

  get ratio(): number {
    return this.max > 0 ? this.current / this.max : 0;
  }

  /** Trừ `cost` nếu đủ; thiếu thì không đổi gì. */
  spend(cost: number): boolean {
    if (this.current < cost) return false;
    this.current -= cost;
    return true;
  }

  /** Bị hút (F30 FR6): trả lượng thực sự mất. */
  drain(n: number): number {
    const lost = Math.min(this.current, Math.max(0, n));
    this.current -= lost;
    return lost;
  }

  gain(n: number): void {
    this.current = Math.min(this.max, this.current + n);
  }

  restoreFull(): void {
    this.current = this.max;
  }
}
