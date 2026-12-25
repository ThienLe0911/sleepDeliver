import type { RoomSurfaceData, SurfaceKind } from '../data_types/room';

const DEFAULT_SURFACE: SurfaceKind = 'floor';

/**
 * Loại mặt đất tại điểm chân `(x, y)` (F15 FR2). Vùng khai báo sau thắng khi chồng nhau; ngoài mọi
 * vùng là `floor`. `y` được phép cao hơn mép trên vùng tối đa `toleranceY` (chân đứng trên mặt đất).
 */
export function surfaceAt(
  surfaces: readonly RoomSurfaceData[],
  x: number,
  y: number,
  toleranceY: number,
): SurfaceKind {
  for (let i = surfaces.length - 1; i >= 0; i -= 1) {
    const s = surfaces[i]!;
    const r = s.rect;
    if (x >= r.x && x < r.x + r.w && y >= r.y - toleranceY && y <= r.y + r.h) return s.kind;
  }
  return DEFAULT_SURFACE;
}
