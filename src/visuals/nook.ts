import type { Rect, Solid } from '../core/physics/solid_world';

/** Hốc kín giấu bùa (F37 FR1): một bên là vách, bên kia là cửa. */
export interface Nook {
  /** Phía có vách kín; cửa ở phía ngược lại. */
  wallSide: -1 | 1;
  wall: Rect;
  /** Mép ngoài của cửa, ngang tầm mép trần. */
  mouthX: number;
  /** Trần và sàn lòng hốc. */
  topY: number;
  floorY: number;
}

/** Vị trí bùa: `x`, `y` là chân. */
interface Spot {
  x: number;
  y: number;
}

const REACH = { eyePx: 100, wallPx: 300, roofPx: 400 };
/** Vách dày hơn mức này trông đã đủ là khối đặc, không cần mảng rễ. */
const MAX_THIN_WALL_PX = 160;
const PANEL = { insidePx: 24, outsidePx: 50, abovePx: 84, belowPx: 110 };
const FLY = { outPx: 190, risePx: 150, bobPx: 12, liftPx: 92, bobs: 3 };
const HALF = 0.5;
const TAU = Math.PI + Math.PI;

export function nookOf(solids: readonly Solid[], spot: Spot): Nook | null {
  const blocks = solids.filter((s) => s.thicket === true);
  const eye = spot.y - REACH.eyePx;
  const over = (s: Rect): boolean => s.x <= spot.x && s.x + s.w >= spot.x;
  const roof = blocks
    .filter((s) => over(s) && s.y + s.h <= eye && s.y + s.h >= spot.y - REACH.roofPx)
    .sort((a, b) => b.y + b.h - (a.y + a.h))[0];
  if (!roof) return null;
  const beside = blocks.filter((s) => s.y <= eye && s.y + s.h >= eye);
  const left = beside
    .filter((s) => s.x + s.w <= spot.x && s.x + s.w >= spot.x - REACH.wallPx)
    .sort((a, b) => b.x + b.w - (a.x + a.w))[0];
  const right = beside
    .filter((s) => s.x >= spot.x && s.x <= spot.x + REACH.wallPx)
    .sort((a, b) => a.x - b.x)[0];
  const wall = left ?? right;
  if (!wall || (left && right)) return null;
  return {
    wallSide: left ? -1 : 1,
    wall: { x: wall.x, y: wall.y, w: wall.w, h: wall.h },
    mouthX: left ? roof.x + roof.w : roof.x,
    topY: roof.y + roof.h,
    floorY: spot.y,
  };
}

/** Khung mảng rễ phủ vách mỏng (F37 FR2); vách dày thì không cần. */
export function rootPanel(n: Nook): Rect | null {
  if (n.wall.w > MAX_THIN_WALL_PX) return null;
  const { insidePx, outsidePx, abovePx, belowPx } = PANEL;
  return {
    x: n.wall.x - (n.wallSide < 0 ? outsidePx : insidePx),
    y: n.topY - abovePx,
    w: n.wall.w + insidePx + outsidePx,
    h: n.floorY - n.topY + abovePx + belowPx,
  };
}

/** Chỗ của một đom đóm trên đường từ ngoài cửa vào tới bùa; `u` chạy 0..1. */
export function guideFly(n: Nook, spot: Spot, u: number): { x: number; y: number; alpha: number } {
  const from = n.mouthX - n.wallSide * FLY.outPx;
  const midY = (n.topY + n.floorY) * HALF;
  // Qua cửa ở giữa lòng hốc: phần ngoài cửa hạ dần từ trên xuống, phần trong đi ngang.
  const x = from + (spot.x - from) * u;
  const outside = Math.max(0, ((n.mouthX - x) * n.wallSide) / FLY.outPx);
  const inside = u * u;
  const y = midY + (spot.y - FLY.liftPx - midY) * inside - outside * FLY.risePx;
  return {
    x,
    y: y + Math.sin(u * TAU * FLY.bobs) * FLY.bobPx,
    alpha: Math.sin(Math.PI * u),
  };
}
