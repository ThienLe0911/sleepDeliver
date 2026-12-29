import type { Rect } from '../core/physics/solid_world';

/** Một đoạn mép hở của các khối rậm ghép nhau (F25 FR2); `x`,`y` là đầu trên hoặc đầu trái. */
export interface Edge {
  side: 'top' | 'bottom' | 'left' | 'right';
  x: number;
  y: number;
  length: number;
}

const MIN_EDGE_PX = 24;
const SCATTER = { a: 12.9898, b: 78.233, k: 43758.5453 };

/** Số 0..1 tất định theo toạ độ, để cảnh vẽ giống nhau mỗi lần vào phòng. */
export function scatter(x: number, y: number): number {
  const v = Math.sin(x * SCATTER.a + y * SCATTER.b) * SCATTER.k;
  return v - Math.floor(v);
}

/** Bỏ các khoảng `cuts` khỏi [from, to]. */
function subtract(from: number, to: number, cuts: [number, number][]): [number, number][] {
  let left: [number, number][] = [[from, to]];
  for (const [a, b] of cuts) {
    left = left.flatMap(([p, q]): [number, number][] => {
      if (b <= p || a >= q) return [[p, q]];
      const out: [number, number][] = [];
      if (a > p) out.push([p, a]);
      if (b < q) out.push([b, q]);
      return out;
    });
  }
  return left;
}

/** Các mép không bị khối khác che và không trùng mép phòng: chỉ những chỗ này cần viền lá. */
export function exposedEdges(
  blocks: readonly Rect[],
  room: { widthPx: number; heightPx: number },
): Edge[] {
  const out: Edge[] = [];
  const wall = 40;
  for (const s of blocks) {
    const others = blocks.filter((o) => o !== s);
    const right = s.x + s.w;
    const bottom = s.y + s.h;
    const flat = (y: number, side: 'top' | 'bottom'): void => {
      const covers = others.filter((o) =>
        side === 'top' ? o.y < y && o.y + o.h >= y : o.y <= y && o.y + o.h > y,
      );
      const cuts = covers.map((o): [number, number] => [o.x, o.x + o.w]);
      for (const [a, b] of subtract(s.x, right, cuts))
        if (b - a >= MIN_EDGE_PX) out.push({ side, x: a, y, length: b - a });
    };
    const steep = (x: number, side: 'left' | 'right'): void => {
      const covers = others.filter((o) =>
        side === 'left' ? o.x < x && o.x + o.w >= x : o.x <= x && o.x + o.w > x,
      );
      const cuts = covers.map((o): [number, number] => [o.y, o.y + o.h]);
      for (const [a, b] of subtract(s.y, bottom, cuts))
        if (b - a >= MIN_EDGE_PX) out.push({ side, x, y: a, length: b - a });
    };
    if (s.y > wall) flat(s.y, 'top');
    if (bottom < room.heightPx) flat(bottom, 'bottom');
    if (s.x > wall) steep(s.x, 'left');
    if (right < room.widthPx - wall) steep(right, 'right');
  }
  return out;
}
