import type { Solid } from '../core/physics/solid_world';

/** Khối hẹp hơn mức này là vách ngăn mép phòng, không phải mặt đất. */
export const WALL_MAX_WIDTH_PX = 100;

/** Mặt đất gần `nearY` nhất tại `x` (bỏ trần, vách, khối rậm và bệ mỏng; cành lớn tính là đất); không có thì null. */
export function groundAt(solids: readonly Solid[], x: number, nearY: number): Solid | null {
  let best: Solid | null = null;
  for (const s of solids) {
    if (s.thicket === true) continue;
    if ((s.oneWay === true && s.bough !== true) || s.y <= 0 || s.w <= WALL_MAX_WIDTH_PX) continue;
    if (x < s.x || x > s.x + s.w) continue;
    if (best === null || Math.abs(s.y - nearY) < Math.abs(best.y - nearY)) best = s;
  }
  return best;
}

/** Khoảng trống quanh (x, y), xa nhất `rx`, `ry` mỗi phía và dừng ở khối đặc (F33 FR5). */
export function openBox(
  solids: readonly Solid[],
  x: number,
  y: number,
  rx: number,
  ry: number,
): { x0: number; x1: number; y0: number; y1: number } {
  const box = { x0: x - rx, x1: x + rx, y0: y - ry, y1: y + ry };
  const hard = solids.filter((s) => s.oneWay !== true);
  for (const s of hard) {
    if (y <= s.y || y >= s.y + s.h) continue;
    if (s.x + s.w <= x) box.x0 = Math.max(box.x0, s.x + s.w);
    if (s.x >= x) box.x1 = Math.min(box.x1, s.x);
  }
  // Trần và sàn phải tránh mọi khối nằm trong bề ngang vừa tìm được.
  for (const s of hard) {
    if (s.x >= box.x1 || s.x + s.w <= box.x0) continue;
    if (s.y + s.h <= y) box.y0 = Math.max(box.y0, s.y + s.h);
    if (s.y >= y) box.y1 = Math.min(box.y1, s.y);
  }
  return box;
}

/** Mặt đứng gần nhất ngay dưới (x, y), kể cả bệ và cành; không có thì null (F31 FR4). */
export function floorBelow(solids: readonly Solid[], x: number, y: number): number | null {
  let best: number | null = null;
  for (const s of solids) {
    if (x < s.x || x > s.x + s.w || s.y < y - 1) continue;
    if (best === null || s.y < best) best = s.y;
  }
  return best;
}
