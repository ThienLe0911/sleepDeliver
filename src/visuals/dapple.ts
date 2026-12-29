import type { Solid } from '../core/physics/solid_world';
import { WALL_MAX_WIDTH_PX } from '../world/ground';
import { scatter } from './thicket';

/** Một cột nắng: chân ở (x, y) trên mặt đi, cao `heightPx`. */
export interface Shaft {
  x: number;
  y: number;
  heightPx: number;
  widthPx: number;
  /** Lệch pha lung linh, 0..1. */
  phase: number;
}

const SHAFT = {
  everyPx: 430,
  jitter: 0.8,
  minPx: 300,
  maxPx: 1000,
  minW: 130,
  varW: 210,
  /** Tỉ lệ mặt đi có nắng; phần còn lại để tối. */
  share: 0.62,
  sideRoomPx: 40,
};
/** Hai sóng chậm không cùng chu kỳ cộng một gợn nhanh: tỏ mờ như lá động, không đều như đèn. */
const SHIMMER = {
  slow: 0.37,
  slower: 0.23,
  quick: 1.9,
  a: 0.24,
  b: 0.17,
  c: 0.07,
  base: 0.52,
  twist: 2,
};

const HALF = 0.5;
const TURN = Math.PI + Math.PI;

const inside = (s: Solid, x: number, y: number): boolean =>
  x >= s.x && x <= s.x + s.w && y >= s.y && y < s.y + s.h;

/** Đặt cột nắng lên các mặt đi có khoảng trống phía trên (F28 FR2, BR2). Tất định. */
export function shaftSpots(solids: readonly Solid[], widthPx: number): Shaft[] {
  const out: Shaft[] = [];
  for (const s of solids) {
    const walkable = s.w > WALL_MAX_WIDTH_PX && s.y > 0 && (s.oneWay !== true || s.bough === true);
    if (!walkable) continue;
    for (let at = SHAFT.everyPx * HALF; at < s.w; at += SHAFT.everyPx) {
      if (scatter(s.x + at, s.y + 1) > SHAFT.share) continue;
      const x = s.x + at + (scatter(s.x + at, s.y) - HALF) * SHAFT.everyPx * SHAFT.jitter;
      if (x < s.x + SHAFT.sideRoomPx || x > s.x + s.w - SHAFT.sideRoomPx || x > widthPx) continue;
      const y = s.y;
      const solid = solids.filter((o) => o !== s && (o.oneWay !== true || o.bough === true));
      if (solid.some((o) => inside(o, x, y - 1))) continue;
      const above = solid
        .filter((o) => x >= o.x && x <= o.x + o.w && o.y + o.h <= y)
        .map((o) => y - o.y - o.h);
      const heightPx = Math.min(SHAFT.maxPx, y, ...above);
      if (heightPx < SHAFT.minPx) continue;
      out.push({
        x,
        y,
        heightPx,
        widthPx: SHAFT.minW + SHAFT.varW * scatter(y, x),
        phase: scatter(x, y),
      });
    }
  }
  return out;
}

/** Độ tỏ của một nguồn sáng ở thời điểm `timeS`, trong [0, 1]. */
export function shimmer(timeS: number, phase: number): number {
  const p = phase * TURN;
  const wave = (rate: number, k: number): number => Math.sin(timeS * rate * Math.PI + p * k);
  return (
    SHIMMER.base +
    SHIMMER.a * wave(SHIMMER.slow, 1) +
    SHIMMER.b * wave(SHIMMER.slower, SHIMMER.twist) +
    SHIMMER.c * wave(SHIMMER.quick, 1)
  );
}
