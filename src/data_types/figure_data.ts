import { asArray, asNumber, asObject, asString, field } from '../core/data/validate';

/** Hình dáng bộ phận (F20 FR1): chữ nhật, elip hoặc đa giác tự do. */
export const FIGURE_SHAPES = ['rect', 'ellipse', 'poly'] as const;
export type FigureShape = (typeof FIGURE_SHAPES)[number];

/** Trạng thái chuyển động dùng để hiện/ẩn bộ phận và bật hoạt họa. */
export const FIGURE_STATES = [
  'still',
  'moving',
  'free',
  'attack',
  'guard',
  'cast',
  'hurt',
] as const;
export type FigureState = (typeof FIGURE_STATES)[number];

export const FIGURE_ANIMS = ['swing', 'bob', 'pulse', 'spin'] as const;
export type FigureAnimKind = (typeof FIGURE_ANIMS)[number];

export const FIGURE_IDS = [
  'lam',
  'crow',
  'ticket_swarm',
  'passenger',
  'boss_conductor',
  'bo',
] as const;
export type FigureId = (typeof FIGURE_IDS)[number];

export interface FigureAnim {
  kind: FigureAnimKind;
  /** `swing`: độ lệch góc (độ); `bob`: tỉ lệ chiều cao thân; `pulse`: tỉ lệ phóng; `spin`: độ/giây. */
  amp: number;
  hz: number;
  /** Lệch pha, theo tỉ lệ chu kỳ (0..1). */
  phase: number;
  /** Chỉ chạy khi một trong các trạng thái này đang bật; rỗng là luôn chạy. */
  when: FigureState[];
}

export interface FigurePart {
  id: string;
  shape: FigureShape;
  /** Tâm (tỉ lệ thân): x từ −0,5 đến 0,5 theo bề ngang, y từ 0 (chân) đến 1 (đỉnh). */
  x: number;
  y: number;
  w: number;
  h: number;
  /** Đỉnh của đa giác (cùng hệ tọa độ tỉ lệ); chỉ dùng cho `poly`. */
  points: [number, number][];
  color: number;
  alpha: number;
  rotDeg: number;
  /** Tâm xoay (hệ tọa độ tỉ lệ); mặc định là tâm bộ phận. */
  pivotX: number;
  pivotY: number;
  /** Chỉ hiện khi một trong các trạng thái này đang bật; rỗng là luôn hiện. */
  show: FigureState[];
  anim: FigureAnim | null;
}

export interface FigureDef {
  id: FigureId;
  parts: FigurePart[];
}

export interface FigureSet {
  /** Số cạnh xấp xỉ một elip. */
  ellipseSegments: number;
  figures: Record<FigureId, FigureDef>;
}

const MIN_ELLIPSE_SEGMENTS = 6;
const MIN_POLY_POINTS = 3;
const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

export function validateFigureSet(set: FigureSet): string[] {
  const e: string[] = [];
  if (!(set.ellipseSegments >= MIN_ELLIPSE_SEGMENTS))
    e.push(`ellipseSegments phải ≥ ${MIN_ELLIPSE_SEGMENTS}`);
  for (const id of FIGURE_IDS) {
    const fig = set.figures[id];
    if (!fig) {
      e.push(`thiếu figure "${id}"`);
      continue;
    }
    if (fig.parts.length === 0) e.push(`${id}: không có bộ phận nào`);
    const seen = new Set<string>();
    for (const p of fig.parts) {
      const at = `${id}.${p.id}`;
      if (seen.has(p.id)) e.push(`${at}: trùng id bộ phận`);
      seen.add(p.id);
      if (p.shape === 'poly' && p.points.length < MIN_POLY_POINTS)
        e.push(`${at}: poly cần ≥ ${MIN_POLY_POINTS} điểm`);
      if (p.shape !== 'poly' && !(p.w > 0 && p.h > 0)) e.push(`${at}: w và h phải > 0`);
      if (!(p.alpha > 0 && p.alpha <= 1)) e.push(`${at}: alpha phải trong (0, 1]`);
      if (p.anim !== null) {
        if (!(p.anim.hz > 0)) e.push(`${at}: anim.hz phải > 0`);
      }
    }
  }
  return e;
}

function states(v: unknown, file: string, path: string): FigureState[] {
  return asArray(v, file, path).map((s, i) => {
    const name = asString(s, file, `${path}[${i}]`);
    if (!(FIGURE_STATES as readonly string[]).includes(name)) {
      throw new Error(`${file}: ${path}[${i}] trạng thái lạ "${name}"`);
    }
    return name as FigureState;
  });
}

function color(v: unknown, file: string, path: string): number {
  const s = asString(v, file, path);
  if (!HEX_COLOR.test(s)) throw new Error(`${file}: ${path} màu phải dạng "#rrggbb", nhận "${s}"`);
  return parseInt(s.slice(1), 16);
}

function loadPart(raw: unknown, file: string, path: string): FigurePart {
  const o = asObject(raw, file, path);
  const num = (k: string, d: number): number => (k in o ? asNumber(o[k], file, `${path}.${k}`) : d);
  const shape = asString(field(o, 'shape', file, path), file, `${path}.shape`);
  if (!(FIGURE_SHAPES as readonly string[]).includes(shape)) {
    throw new Error(`${file}: ${path}.shape hình lạ "${shape}"`);
  }
  const points: [number, number][] =
    'points' in o
      ? asArray(o['points'], file, `${path}.points`).map((pt, i) => {
          const a = asArray(pt, file, `${path}.points[${i}]`);
          return [
            asNumber(a[0], file, `${path}.points[${i}][0]`),
            asNumber(a[1], file, `${path}.points[${i}][1]`),
          ];
        })
      : [];
  let anim: FigureAnim | null = null;
  if ('anim' in o) {
    const a = asObject(o['anim'], file, `${path}.anim`);
    const kind = asString(field(a, 'kind', file, `${path}.anim`), file, `${path}.anim.kind`);
    if (!(FIGURE_ANIMS as readonly string[]).includes(kind)) {
      throw new Error(`${file}: ${path}.anim.kind lạ "${kind}"`);
    }
    anim = {
      kind: kind as FigureAnimKind,
      amp: asNumber(field(a, 'amp', file, `${path}.anim`), file, `${path}.anim.amp`),
      hz: asNumber(field(a, 'hz', file, `${path}.anim`), file, `${path}.anim.hz`),
      phase: 'phase' in a ? asNumber(a['phase'], file, `${path}.anim.phase`) : 0,
      when: 'when' in a ? states(a['when'], file, `${path}.anim.when`) : [],
    };
  }
  const x = num('x', 0);
  const y = num('y', 0);
  return {
    id: asString(field(o, 'id', file, path), file, `${path}.id`),
    shape: shape as FigureShape,
    x,
    y,
    w: num('w', 0),
    h: num('h', 0),
    points,
    color: color(field(o, 'color', file, path), file, `${path}.color`),
    alpha: num('alpha', 1),
    rotDeg: num('rotDeg', 0),
    pivotX: num('pivotX', x),
    pivotY: num('pivotY', y),
    show: 'show' in o ? states(o['show'], file, `${path}.show`) : [],
    anim,
  };
}

export function loadFigureSet(raw: unknown, file = 'figures.json'): FigureSet {
  const o = asObject(raw, file, '$');
  const figs = asObject(field(o, 'figures', file, '$'), file, '$.figures');
  const figures = {} as Record<FigureId, FigureDef>;
  for (const id of FIGURE_IDS) {
    if (!(id in figs)) continue; // validate() báo thiếu
    const f = asObject(figs[id], file, `$.figures.${id}`);
    figures[id] = {
      id,
      parts: asArray(field(f, 'parts', file, `$.figures.${id}`), file, `$.figures.${id}.parts`).map(
        (p, i) => loadPart(p, file, `$.figures.${id}.parts[${i}]`),
      ),
    };
  }
  const set: FigureSet = {
    ellipseSegments: asNumber(field(o, 'ellipseSegments', file, '$'), file, '$.ellipseSegments'),
    figures,
  };
  const errors = validateFigureSet(set);
  if (errors.length > 0) throw new Error(`${file}: ${errors.join('; ')}`);
  return set;
}
