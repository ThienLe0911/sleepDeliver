import type { FootstepTuning } from '../data_types/footstep_tuning';
import type { RoomSurfaceData, SurfaceKind } from '../data_types/room';
import type { SfxCueId } from '../data_types/sfx_bank';
import { surfaceAt } from './surface';

/** Cue của từng loại mặt đất (F15 Q5). */
export const FOOTSTEP_CUE: Record<SurfaceKind, SfxCueId> = {
  floor: 'footstepFloor',
  puddle: 'footstepPuddle',
};

export interface FootstepInput {
  /** Giữa chân; y là mặt đất. */
  x: number;
  y: number;
  onFloor: boolean;
  /** Lam đang ở trạng thái chạy. */
  running: boolean;
}

/**
 * Nhịp bước chân theo quãng đường (F15 FR3). Logic thuần: mỗi tick nhận vị trí, trả cue cần phát
 * hoặc `null`. Chỉ đếm khi chạy trên đất; rời đất hoặc dừng chạy thì đặt lại bộ cộng dồn.
 */
export class FootstepTracker {
  private acc: number;
  private lastX: number | null = null;

  constructor(
    private readonly tuning: FootstepTuning,
    private readonly surfaces: readonly RoomSurfaceData[],
  ) {
    this.acc = this.startAcc();
  }

  reset(): void {
    this.acc = this.startAcc();
    this.lastX = null;
  }

  step(s: FootstepInput): SfxCueId | null {
    if (!s.onFloor || !s.running) {
      this.reset();
      return null;
    }
    const prev = this.lastX;
    this.lastX = s.x;
    if (prev === null) return null;
    this.acc += Math.abs(s.x - prev);
    if (this.acc < this.tuning.stepDistancePx) return null;
    this.acc %= this.tuning.stepDistancePx;
    return FOOTSTEP_CUE[surfaceAt(this.surfaces, s.x, s.y, this.tuning.surfaceToleranceYPx)];
  }

  private startAcc(): number {
    return this.tuning.stepDistancePx * this.tuning.startFraction;
  }
}
