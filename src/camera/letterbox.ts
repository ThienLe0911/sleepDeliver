import type { EventBus } from '../autoload/event_bus';
import type { CameraTuning } from '../data_types/camera_tuning';
import type { CameraZoneData } from '../data_types/room';

const HALF = 0.5;

/** Khung phim 21:9: `ratio` 0 = 16:9 (không viền), 1 = 21:9 đủ viền. Mô phỏng thuần (F1b FR6). */
export class Letterbox {
  ratio = 0;
  private target = 0;

  constructor(private readonly tuning: CameraTuning) {}

  set(enabled: boolean): void {
    this.target = enabled ? 1 : 0;
  }

  /** Nghe `letterboxRequested` của EventBus. Trả hàm gỡ. */
  attach(bus: EventBus): () => void {
    return bus.on('letterboxRequested', (enabled) => this.set(enabled));
  }

  step(deltaS: number): void {
    const d = this.tuning.letterboxDurationS;
    if (d <= 0) {
      this.ratio = this.target;
      return;
    }
    const delta = deltaS / d;
    if (this.ratio < this.target) this.ratio = Math.min(this.target, this.ratio + delta);
    else if (this.ratio > this.target) this.ratio = Math.max(this.target, this.ratio - delta);
  }

  /** Chiều cao mỗi thanh đen (px, trong khung nhìn 1920×1080) ở `ratio` hiện tại. */
  barHeightPx(): number {
    const t = this.tuning;
    const full = (t.viewHeightPx - t.viewWidthPx / t.letterboxAspect) * HALF;
    return full * this.ratio;
  }
}

/** Phát `letterboxRequested` đúng một lần mỗi lần Lam vào hoặc ra vùng có `letterbox` (FR6). */
export class LetterboxZoneWatcher {
  private active = false;

  constructor(private readonly bus: EventBus) {}

  update(zone: CameraZoneData | null): void {
    const want = zone?.letterbox === true;
    if (want === this.active) return;
    this.active = want;
    this.bus.emit('letterboxRequested', want);
  }
}
