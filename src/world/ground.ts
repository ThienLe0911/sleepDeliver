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

/** Mặt đứng gần nhất ngay dưới (x, y), kể cả bệ và cành; không có thì null (F31 FR4). */
export function floorBelow(solids: readonly Solid[], x: number, y: number): number | null {
  let best: number | null = null;
  for (const s of solids) {
    if (x < s.x || x > s.x + s.w || s.y < y - 1) continue;
    if (best === null || s.y < best) best = s.y;
  }
  return best;
}
