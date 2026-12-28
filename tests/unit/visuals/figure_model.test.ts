import { describe, expect, it } from 'vitest';
import figuresJson from '../../../data/visuals/figures.json';
import {
  FIGURE_IDS,
  loadFigureSet,
  validateFigureSet,
  type FigureSet,
} from '../../../src/data_types/figure_data';
import { buildFigure, type FigureMotion } from '../../../src/visuals/figure_model';

const set = loadFigureSet(figuresJson);
const BOX = { w: 64, h: 160 };
const STILL: FigureMotion = { moving: false, action: 'none', hurt: false };
const clone = (): Record<string, unknown> => JSON.parse(JSON.stringify(figuresJson));

describe('figures.json (F20 FR1)', () => {
  it('F20-TC-01 nạp được, đủ 6 figure, mỗi figure có bộ phận', () => {
    for (const id of FIGURE_IDS) expect(set.figures[id].parts.length, id).toBeGreaterThan(0);
    expect(validateFigureSet(set)).toEqual([]);
  });

  it('F20-TC-02 validator báo lỗi theo tên trường', () => {
    const bad = (mut: (o: Record<string, unknown>) => void): string => {
      const o = clone();
      mut(o);
      try {
        loadFigureSet(o);
      } catch (e) {
        return (e as Error).message;
      }
      return '';
    };
    const lamParts = (o: Record<string, unknown>): Record<string, unknown>[] =>
      (
        (o['figures'] as Record<string, { parts: Record<string, unknown>[] }>)['lam'] as {
          parts: Record<string, unknown>[];
        }
      ).parts;
    expect(bad((o) => (lamParts(o)[0]!['shape'] = 'star'))).toContain('hình lạ');
    expect(bad((o) => (lamParts(o)[0]!['color'] = 'red'))).toContain('#rrggbb');
    expect(bad((o) => (lamParts(o)[0]!['show'] = ['flying']))).toContain('trạng thái lạ');
    expect(
      bad((o) => {
        const p = lamParts(o).find((x) => x['shape'] === 'poly')!;
        p['points'] = [[0, 0]];
      }),
    ).toContain('poly cần');
    expect(
      bad((o) => {
        const p = lamParts(o).find((x) => x['anim'])!;
        (p['anim'] as Record<string, unknown>)['hz'] = 0;
      }),
    ).toContain('anim.hz');
    expect(bad((o) => delete (o['figures'] as Record<string, unknown>)['bo'])).toContain('bo');
  });
});

describe('FigureModel (F20 FR2)', () => {
  const lam = set.figures.lam;

  it('F20-TC-03 tất định và facing −1 là ảnh gương của +1', () => {
    const a = buildFigure(set, lam, BOX, 1, 0.37, { ...STILL, moving: true });
    const b = buildFigure(set, lam, BOX, 1, 0.37, { ...STILL, moving: true });
    expect(a).toEqual(b);
    const m = buildFigure(set, lam, BOX, -1, 0.37, { ...STILL, moving: true });
    expect(m.length).toBe(a.length);
    a.forEach((poly, i) => {
      poly.points.forEach((v, k) => {
        const w = m[i]!.points[k]!;
        expect(Math.abs(k % 2 === 0 ? -v : v) - Math.abs(w)).toBeCloseTo(0, 9);
        expect(w).toBeCloseTo(k % 2 === 0 ? -v : v, 9);
      });
    });
  });

  it('F20-TC-04 show lọc theo trạng thái; anim.when chỉ chạy khi trạng thái bật', () => {
    const ids = (m: FigureMotion): string[] => buildFigure(set, lam, BOX, 1, 0, m).map((p) => p.id);
    expect(ids(STILL)).toContain('umbrella');
    expect(ids(STILL)).not.toContain('umbrella_open');
    expect(ids({ ...STILL, action: 'guard' })).toContain('umbrella_open');
    expect(ids({ ...STILL, action: 'guard' })).not.toContain('umbrella');
    expect(ids({ ...STILL, action: 'attack' })).toContain('umbrella_swing');
    expect(ids(STILL)).not.toContain('hurt_wash');
    expect(ids({ ...STILL, hurt: true })).toContain('hurt_wash');
    // chân chỉ vung khi chạy
    const leg = (m: FigureMotion, t: number): number[] =>
      buildFigure(set, lam, BOX, 1, t, m).find((p) => p.id === 'leg_front')!.points;
    expect(leg(STILL, 0)).toEqual(leg(STILL, 0.11));
    expect(leg({ ...STILL, moving: true }, 0.11)).not.toEqual(leg({ ...STILL, moving: true }, 0));
  });

  it('F20-TC-05 swing quay đúng biên độ, bob nhấp nhô đúng biên độ', () => {
    const mini: FigureSet = {
      ellipseSegments: 8,
      figures: {
        ...set.figures,
        lam: {
          id: 'lam',
          parts: [
            {
              id: 'bar',
              shape: 'rect',
              x: 0.5,
              y: 0,
              w: 0.2,
              h: 0.02,
              points: [],
              color: 0xffffff,
              alpha: 1,
              rotDeg: 0,
              pivotX: 0,
              pivotY: 0,
              show: [],
              anim: { kind: 'swing', amp: 90, hz: 1, phase: 0, when: [] },
            },
            {
              id: 'dot',
              shape: 'rect',
              x: 0,
              y: 0.5,
              w: 0.1,
              h: 0.1,
              points: [],
              color: 0xffffff,
              alpha: 1,
              rotDeg: 0,
              pivotX: 0,
              pivotY: 0.5,
              show: [],
              anim: { kind: 'bob', amp: 0.1, hz: 1, phase: 0, when: [] },
            },
          ],
        },
      },
    };
    const at = (t: number, id: string): number[] =>
      buildFigure(mini, mini.figures.lam, BOX, 1, t, STILL).find((p) => p.id === id)!.points;
    const cx = (pts: number[]): number => (pts[0]! + pts[4]!) / 2;
    const cy = (pts: number[]): number => (pts[1]! + pts[5]!) / 2;
    // t = 0: thanh nằm ngang bên phải gốc xoay
    expect(cx(at(0, 'bar'))).toBeCloseTo(0.5 * BOX.w, 6);
    expect(cy(at(0, 'bar'))).toBeCloseTo(0, 6);
    // t = 1/4 chu kỳ: sin = 1 → quay 90° (xuống màn hình): tâm thanh ở dưới gốc xoay
    expect(cx(at(0.25, 'bar'))).toBeCloseTo(0, 6);
    expect(cy(at(0.25, 'bar'))).toBeCloseTo(0.5 * BOX.w, 6);
    // bob: lên tối đa amp × h
    expect(cy(at(0, 'dot'))).toBeCloseTo(-0.5 * BOX.h, 6);
    expect(cy(at(0.25, 'dot'))).toBeCloseTo(-(0.5 + 0.1) * BOX.h, 6);
  });
});
