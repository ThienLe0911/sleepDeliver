import type {
  FigureAnim,
  FigureDef,
  FigurePart,
  FigureSet,
  FigureState,
} from '../data_types/figure_data';

/** Chuyển động của một nhân vật tại một khung hình (F20 FR2). */
export interface FigureMotion {
  moving: boolean;
  action: 'none' | 'attack' | 'guard' | 'cast';
  hurt: boolean;
}

/** Một đa giác đã tính: `points` phẳng `[x0, y0, x1, y1, ...]`, pixel, gốc ở giữa chân, y xuống. */
export interface FigurePolygon {
  id: string;
  points: number[];
  color: number;
  alpha: number;
}

export interface FigureBox {
  w: number;
  h: number;
}

const FULL_TURN_DEG = 360;
const HALF_TURN_DEG = 180;
const HALF = 0.5;
const TWO_PI = Math.PI + Math.PI;

/** Tập trạng thái đang bật: chuyển động cơ bản, hành động, trúng đòn. */
export function activeStates(m: FigureMotion): Set<FigureState> {
  const s = new Set<FigureState>([m.moving ? 'moving' : 'still']);
  if (m.action === 'none') s.add('free');
  else s.add(m.action);
  if (m.hurt) s.add('hurt');
  return s;
}

function matches(list: readonly FigureState[], active: ReadonlySet<FigureState>): boolean {
  return list.length === 0 || list.some((x) => active.has(x));
}

function wave(a: FigureAnim, timeS: number): number {
  return Math.sin((timeS * a.hz + a.phase) * TWO_PI);
}

interface Pt {
  x: number;
  y: number;
}

function rotateAround(p: Pt, c: Pt, deg: number): Pt {
  if (deg === 0) return p;
  const r = (deg * Math.PI) / HALF_TURN_DEG;
  const cos = Math.cos(r);
  const sin = Math.sin(r);
  const dx = p.x - c.x;
  const dy = p.y - c.y;
  return { x: c.x + dx * cos - dy * sin, y: c.y + dx * sin + dy * cos };
}

function localPoints(part: FigurePart, segments: number): [number, number][] {
  if (part.shape === 'poly') return part.points;
  const hw = part.w * HALF;
  const hh = part.h * HALF;
  if (part.shape === 'rect') {
    return [
      [part.x - hw, part.y - hh],
      [part.x + hw, part.y - hh],
      [part.x + hw, part.y + hh],
      [part.x - hw, part.y + hh],
    ];
  }
  const pts: [number, number][] = [];
  for (let i = 0; i < segments; i++) {
    const a = (i / segments) * TWO_PI;
    pts.push([part.x + Math.cos(a) * hw, part.y + Math.sin(a) * hh]);
  }
  return pts;
}

/**
 * Tính các đa giác của một nhân vật (F20 FR2). Tất định theo (định nghĩa, hộp thân, hướng nhìn,
 * thời gian, chuyển động). Tọa độ ra: pixel, x nhân với `facing`, y hướng xuống từ chân.
 */
export function buildFigure(
  set: FigureSet,
  def: FigureDef,
  box: FigureBox,
  facing: 1 | -1,
  timeS: number,
  motion: FigureMotion,
): FigurePolygon[] {
  const active = activeStates(motion);
  const out: FigurePolygon[] = [];
  for (const part of def.parts) {
    if (!matches(part.show, active)) continue;
    const anim = part.anim !== null && matches(part.anim.when, active) ? part.anim : null;
    let dyFrac = 0;
    let scale = 1;
    let rot = part.rotDeg;
    if (anim) {
      const w = wave(anim, timeS);
      if (anim.kind === 'swing') rot += w * anim.amp;
      else if (anim.kind === 'bob') dyFrac = w * anim.amp;
      else if (anim.kind === 'pulse') scale = 1 + w * anim.amp;
      else rot += (timeS * anim.amp) % FULL_TURN_DEG;
    }
    const toPx = (p: [number, number]): Pt => ({ x: p[0] * box.w, y: -(p[1] + dyFrac) * box.h });
    const centre = toPx([part.x, part.y]);
    const pivot = toPx([part.pivotX, part.pivotY]);
    const flat: number[] = [];
    for (const lp of localPoints(part, set.ellipseSegments)) {
      let p = toPx(lp);
      if (scale !== 1)
        p = { x: centre.x + (p.x - centre.x) * scale, y: centre.y + (p.y - centre.y) * scale };
      p = rotateAround(p, pivot, rot);
      flat.push(p.x * facing, p.y);
    }
    out.push({ id: part.id, points: flat, color: part.color, alpha: part.alpha });
  }
  return out;
}

const RED_SHIFT = 16;
const GREEN_SHIFT = 8;
const CHANNEL_MASK = 0xff;

/** Trộn màu `a` về phía màu `b` theo `t` (0..1); dùng để nhuộm hình theo trạng thái. */
export function mixColor(a: number, b: number, t: number): number {
  const ch = (c: number, shift: number): number => (c >> shift) & CHANNEL_MASK;
  const mix = (shift: number): number =>
    Math.round(ch(a, shift) + (ch(b, shift) - ch(a, shift)) * t);
  return (mix(RED_SHIFT) << RED_SHIFT) | (mix(GREEN_SHIFT) << GREEN_SHIFT) | mix(0);
}
