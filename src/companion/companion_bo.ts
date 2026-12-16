import { smoothDamp } from '../core/math/smooth_damp';
import type { CompanionTuning } from '../data_types/companion_tuning';

/** Vị trí và hướng mặt của Lam (chân). Bơ không biết gì khác về thế giới. */
export interface BoFocus {
  x: number;
  y: number;
  facing: -1 | 1;
}

const FULL_TURN = Math.PI + Math.PI;

/**
 * Bơ: đom đóm bay theo Lam. Chỉ là hình ảnh (F1b FR7): không va chạm, không ánh sáng.
 * Lò xo giảm chấn tới hạn tới điểm cạnh Lam, cộng nhấp nhô dọc; không bao giờ xa Lam quá maxDistancePx.
 */
export class CompanionBo {
  /** Vị trí của lò xo (chưa cộng nhấp nhô). */
  private px: number;
  private py: number;
  private vx = 0;
  private vy = 0;
  private timeS = 0;
  private lap: { dx: number; dy: number } | null = null;

  constructor(
    private readonly tuning: CompanionTuning,
    start: { x: number; y: number },
  ) {
    this.px = start.x;
    this.py = start.y;
  }

  get x(): number {
    return this.px;
  }

  /** Đang cuộn trên đùi Lam (F5b FR6). */
  get curled(): boolean {
    return this.lap !== null;
  }

  /** Cuộn ở đùi Lam (`lap` tính từ chân Lam, dx theo hướng mặt); null thì bay theo như thường. */
  curl(lap: { dx: number; dy: number } | null): void {
    this.lap = lap;
  }

  /** Vị trí hiển thị, đã cộng nhấp nhô. */
  get y(): number {
    return this.py + this.bobOffsetPx();
  }

  bobOffsetPx(): number {
    const t = this.tuning;
    return t.bobAmplitudePx * Math.sin((FULL_TURN * this.timeS) / t.bobPeriodS);
  }

  step(deltaS: number, focus: BoFocus): void {
    const t = this.tuning;
    this.timeS += deltaS;
    const tx = this.lap
      ? focus.x + focus.facing * this.lap.dx
      : focus.x - focus.facing * t.followOffsetX;
    const ty = this.lap ? focus.y + this.lap.dy : focus.y + t.followOffsetY;
    const nx = smoothDamp(this.px, tx, this.vx, t.followSmoothTimeS, deltaS);
    const ny = smoothDamp(this.py, ty, this.vy, t.followSmoothTimeS, deltaS);
    this.px = nx.value;
    this.vx = nx.velocity;
    this.py = ny.value;
    this.vy = ny.velocity;
    this.limitDistance(focus);
  }

  private limitDistance(focus: BoFocus): void {
    const t = this.tuning;
    const dx = this.px - focus.x;
    const dy = this.py - focus.y;
    const dist = Math.hypot(dx, dy);
    if (dist <= t.maxDistancePx) return;
    const k = t.maxDistancePx / dist;
    this.px = focus.x + dx * k;
    this.py = focus.y + dy * k;
    this.vx = 0;
    this.vy = 0;
  }
}
