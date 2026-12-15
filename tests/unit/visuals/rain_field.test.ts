import { describe, expect, it } from 'vitest';
import type { RainLayerTuning } from '../../../src/data_types/rain_tuning';
import { RainField } from '../../../src/visuals/rain_field';

const TICK = 1 / 60;
const far: RainLayerTuning = {
  dropCount: 220,
  speedPxPerS: 1100,
  angleDeg: 10,
  lengthPx: 18,
  alpha: 0.35,
  seed: 1101,
};
const near: RainLayerTuning = { ...far, dropCount: 70, speedPxPerS: 1700, seed: 2202 };

const run = (f: RainField, ticks: number): void => {
  for (let i = 0; i < ticks; i++) f.step(TICK);
};
const snapshot = (f: RainField): string =>
  f
    .drops()
    .map((d) => `${d.x.toFixed(6)},${d.y.toFixed(6)}`)
    .join(';');

describe('F2A-TC-15 tất định theo seed', () => {
  it('cùng seed, 600 tick, hai lần: giống hệt', () => {
    const a = new RainField(far, 1920, 1080);
    const b = new RainField(far, 1920, 1080);
    run(a, 600);
    run(b, 600);
    expect(snapshot(a)).toBe(snapshot(b));
  });
  it('khác seed thì khác', () => {
    const a = new RainField(far, 1920, 1080);
    const b = new RainField({ ...far, seed: far.seed + 1 }, 1920, 1080);
    expect(snapshot(a)).not.toBe(snapshot(b));
  });
  it('step không đọc đồng hồ thật: chia nhỏ bước vẫn cùng vị trí (±0,01 px)', () => {
    const a = new RainField(far, 1920, 1080);
    const b = new RainField(far, 1920, 1080);
    a.step(0.05);
    for (let i = 0; i < 5; i++) b.step(0.01);
    a.drops().forEach((d, i) => {
      expect(Math.abs(d.x - b.drops()[i]!.x)).toBeLessThan(0.01);
      expect(Math.abs(d.y - b.drops()[i]!.y)).toBeLessThan(0.01);
    });
  });
});

describe('F2A-TC-16 số hạt cố định, hạt luôn trong khung nhìn', () => {
  it('3000 tick', () => {
    const f = new RainField(far, 1920, 1080);
    for (let i = 0; i < 3000; i++) {
      f.step(TICK);
      if (i % 97 === 0) {
        const ds = f.drops();
        expect(ds).toHaveLength(220);
        for (const d of ds) {
          expect(d.x).toBeGreaterThanOrEqual(0);
          expect(d.x).toBeLessThan(1920);
          expect(d.y).toBeGreaterThanOrEqual(0);
          expect(d.y).toBeLessThan(1080);
        }
      }
    }
  });
  it('dropCount 0 thì không có hạt', () => {
    expect(new RainField({ ...far, dropCount: 0 }, 1920, 1080).drops()).toEqual([]);
  });
});

const coverageHolds = (f: RainField, w: number, h: number): boolean => {
  const cells = new Set<number>();
  for (const d of f.drops()) cells.add(Math.floor((d.x / w) * 4) + 4 * Math.floor((d.y / h) * 4));
  return cells.size === 16;
};

describe('F2A-TC-17 lấp đầy bốn góc', () => {
  it('lưới 4×4: mỗi ô có ít nhất một hạt ở mọi thời điểm kiểm', () => {
    for (const layer of [far, near]) {
      const f = new RainField(layer, 1920, 1080);
      for (let i = 0; i < 1200; i++) {
        f.step(TICK);
        if (i % 40 === 0) expect(coverageHolds(f, 1920, 1080)).toBe(true);
      }
    }
  });
});

describe('F2A-TC-18 mọi kích thước khung nhìn (zoom 0.8, 1.0, 1.25)', () => {
  for (const [w, h] of [
    [2400, 1350],
    [1920, 1080],
    [1536, 864],
  ] as const) {
    it(`${w}×${h}: lấp đầy và tốc độ theo px đúng dữ liệu`, () => {
      const f = new RainField(near, w, h);
      expect(coverageHolds(f, w, h)).toBe(true);
      const before = f.drops()[0]!;
      f.step(0.05);
      const after = f.drops()[0]!;
      const expectedDy = 1700 * Math.cos((10 * Math.PI) / 180) * 0.05;
      const expectedDx = 1700 * Math.sin((10 * Math.PI) / 180) * 0.05;
      const wrap = (d: number, size: number): number => ((d % size) + size) % size;
      expect(wrap(after.y - before.y, h)).toBeCloseTo(expectedDy, 4);
      expect(wrap(after.x - before.x, w)).toBeCloseTo(expectedDx, 4);
    });
  }
  it('đổi kích thước khung nhìn giữa chừng vẫn giữ hạt trong khung', () => {
    const f = new RainField(far, 1920, 1080);
    run(f, 30);
    f.setView(1536, 864);
    for (const d of f.drops()) {
      expect(d.x).toBeLessThan(1536);
      expect(d.y).toBeLessThan(864);
    }
  });
});
