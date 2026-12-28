const EPSILON = 1e-9;

/** Máu và khoảng bất khả xâm phạm sau khi trúng đòn (F3a FR2). Mô phỏng thuần. */
export class Health {
  current: number;
  invulnerableLeftS = 0;

  constructor(public max: number) {
    this.current = max;
  }

  get isDead(): boolean {
    return this.current <= 0;
  }

  get isInvulnerable(): boolean {
    return this.invulnerableLeftS > EPSILON;
  }

  /**
   * Nhận `amount` sát thương nhân `factor` (hệ số độ khó). Làm tròn lên, tối thiểu 1 nếu
   * `amount > 0`. Trả số máu thật sự mất; 0 khi đang bất khả xâm phạm hoặc đã hết máu.
   */
  damage(amount: number, factor: number, invulnerableS: number): number {
    if (this.isInvulnerable || this.isDead || !(amount > 0)) return 0;
    const lost = Math.min(this.current, Math.max(1, Math.ceil(amount * factor - EPSILON)));
    this.current -= lost;
    this.invulnerableLeftS = invulnerableS;
    return lost;
  }

  /** Bất khả xâm phạm không mất máu (parry); không rút ngắn khoảng đang có. */
  grantInvulnerable(seconds: number): void {
    this.invulnerableLeftS = Math.max(this.invulnerableLeftS, seconds);
  }

  /** Đổi số tim tối đa (hạt mơ, F23 FR7); phần tăng thêm đầy sẵn. */
  setMax(max: number): void {
    const gained = Math.max(0, max - this.max);
    this.max = max;
    this.current = Math.min(max, this.isDead ? 0 : this.current + gained);
  }

  heal(n: number): void {
    this.current = Math.min(this.max, this.current + n);
  }

  /** Về đầy máu, kèm khoảng bất khả xâm phạm sau hồi sinh. */
  restoreFull(invulnerableS: number): void {
    this.current = this.max;
    this.invulnerableLeftS = invulnerableS;
  }

  tick(deltaS: number): void {
    this.invulnerableLeftS = Math.max(0, this.invulnerableLeftS - deltaS);
  }
}
