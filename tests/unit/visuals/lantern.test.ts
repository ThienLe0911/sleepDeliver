import { describe, expect, it } from 'vitest';
import { lanternState } from '../../../src/visuals/lantern';

const tuning = {
  lanternRadiusPx: 420,
  lanternIntensity: 1.2,
  lanternColor: '#ffd9a0',
  lanternOffsetX: 40,
  lanternOffsetY: -100,
  flickerAmplitude: 0.05,
  flickerPeriodS: 2.8,
};

describe('F2A-TC-09 đèn lồng đi theo Lam', () => {
  it('facing +1: lệch phải; facing −1: đổi dấu offsetX', () => {
    const r = lanternState({ x: 1000, y: 500, facing: 1 }, 0, tuning);
    expect([r.x, r.y]).toEqual([1040, 400]);
    const l = lanternState({ x: 1000, y: 500, facing: -1 }, 0, tuning);
    expect([l.x, l.y]).toEqual([960, 400]);
  });
  it('mang theo bán kính và màu từ tuning', () => {
    const s = lanternState({ x: 0, y: 0, facing: 1 }, 0, tuning);
    expect(s.radiusPx).toBe(420);
    expect(s.color).toBe('#ffd9a0');
  });
});

describe('F2A-TC-10 nhấp nháy tất định', () => {
  const at = (t: number): number => lanternState({ x: 0, y: 0, facing: 1 }, t, tuning).intensity;
  it('đúng công thức intensity × (1 + a·sin(2πt/T))', () => {
    for (let tick = 0; tick <= 400; tick += 7) {
      const t = tick / 60;
      const expected = 1.2 * (1 + 0.05 * Math.sin((2 * Math.PI * t) / 2.8));
      expect(at(t)).toBeCloseTo(expected, 9);
    }
  });
  it('luôn nằm trong [1−a, 1+a] × intensity', () => {
    for (let tick = 0; tick <= 400; tick++) {
      const v = at(tick / 60);
      expect(v).toBeGreaterThanOrEqual(1.2 * 0.95 - 1e-9);
      expect(v).toBeLessThanOrEqual(1.2 * 1.05 + 1e-9);
    }
  });
  it('cùng thời điểm cùng giá trị; có dao động thật', () => {
    expect(at(1.5)).toBe(at(1.5));
    const values = new Set(Array.from({ length: 50 }, (_, i) => at(i / 60)));
    expect(values.size).toBeGreaterThan(10);
  });
  it('biên độ 0 thì không nhấp nháy', () => {
    const flat = { ...tuning, flickerAmplitude: 0 };
    expect(lanternState({ x: 0, y: 0, facing: 1 }, 0.7, flat).intensity).toBe(1.2);
  });
});
