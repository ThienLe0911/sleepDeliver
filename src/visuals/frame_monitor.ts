import type { AutoQuality } from '../data_types/auto_quality';
import type { EffectName } from '../data_types/effect_names';

const MS_PER_S = 1000;

/**
 * Bộ đo độ mượt (F16 FR2). Logic thuần: nhận thời gian mỗi khung vẽ (ms), tự đếm đồng hồ bằng tổng
 * thời gian đã nhận (tất định, không đồng hồ thật). Mỗi cửa sổ `windowS` đủ đầy mà khung trung bình
 * chậm hơn `slowFrameMs` thì trả tên hiệu ứng kế tiếp cần tắt; sau đó nghỉ `cooldownS`.
 */
export class FrameMonitor {
  private clockS = 0;
  private graceUntilS: number;
  private cooldownUntilS = 0;
  private sumMs = 0;
  private count = 0;
  private spanS = 0;
  /** Số khung quá dài liên tiếp. */
  private longRun = 0;
  private readonly off = new Set<EffectName>();
  private readonly skip: Set<EffectName>;

  constructor(
    private readonly tuning: AutoQuality,
    skip: Iterable<EffectName> = [],
    alreadyOff: Iterable<EffectName> = [],
  ) {
    this.skip = new Set(skip);
    for (const n of alreadyOff) this.off.add(n);
    this.graceUntilS = tuning.graceS;
  }

  /** Vào ân hạn mới và bỏ cửa sổ đang đo (đổi phòng, tiếp tục từ tạm dừng). */
  reset(): void {
    this.graceUntilS = this.clockS + this.tuning.graceS;
    this.clear();
  }

  /** Người chơi đã tự chọn hiệu ứng này: không tự tắt nó nữa (F16 Q6). */
  pin(name: EffectName): void {
    this.skip.add(name);
    this.off.delete(name);
  }

  /** Xóa mọi hiệu ứng đã tự tắt và mọi ghim (bỏ chọn "tự giảm"). */
  clearAll(): void {
    this.off.clear();
    this.skip.clear();
  }

  disabled(): EffectName[] {
    return [...this.off];
  }

  /** Trả tên hiệu ứng cần tắt khi vừa đủ điều kiện, ngược lại `null`. */
  push(frameMs: number): EffectName | null {
    this.clockS += frameMs / MS_PER_S;
    // Một khung quá dài là chuyển tab hay nạp tài nguyên; quá dài liên tục là máy thật sự yếu (F24).
    this.longRun = frameMs > this.tuning.ignoreFrameMs ? this.longRun + 1 : 0;
    if (this.longRun > 0 && this.longRun < this.tuning.ignoreRun) return null;
    if (this.clockS < this.graceUntilS || this.clockS < this.cooldownUntilS) return null;
    this.sumMs += frameMs;
    this.count += 1;
    this.spanS += frameMs / MS_PER_S;
    if (this.spanS < this.tuning.windowS) return null;
    const avg = this.sumMs / this.count;
    this.clear();
    if (!(avg > this.tuning.slowFrameMs)) return null;
    const next = this.tuning.order.find((n) => !this.off.has(n) && !this.skip.has(n));
    if (next === undefined) return null;
    this.off.add(next);
    this.cooldownUntilS = this.clockS + this.tuning.cooldownS;
    return next;
  }

  private clear(): void {
    this.sumMs = 0;
    this.count = 0;
    this.spanS = 0;
  }
}
