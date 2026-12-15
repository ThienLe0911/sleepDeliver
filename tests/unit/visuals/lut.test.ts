import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { generateLuts, lutData } from '../../../tools/make_placeholder_luts.mjs';
import { applyLut, blendLut, identityLut, type Lut } from '../../../src/visuals/lut';

const sha = (b: Uint8Array): string => createHash('sha256').update(b).digest('hex');
const GRID = [0, 17, 64, 100, 128, 200, 255];

describe('F2B-TC-10 LUT định danh không đổi màu', () => {
  it('trên lưới màu', () => {
    const id = identityLut();
    for (const r of GRID) {
      for (const g of GRID) {
        for (const b of GRID) {
          const out = applyLut([r, g, b], id);
          expect(Math.abs(out[0] - r)).toBeLessThanOrEqual(2);
          expect(Math.abs(out[1] - g)).toBeLessThanOrEqual(2);
          expect(Math.abs(out[2] - b)).toBeLessThanOrEqual(2);
        }
      }
    }
  });
  it('LUT đảo đỏ ↔ lam đổi đúng hai kênh', () => {
    const swap: Lut = { data: identityLut().data.slice() };
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 256; x++) {
        const i = (y * 256 + x) * 4;
        const r = swap.data[i]!;
        swap.data[i] = swap.data[i + 2]!;
        swap.data[i + 2] = r;
      }
    }
    const out = applyLut([200, 60, 30], swap);
    expect(Math.abs(out[0] - 30)).toBeLessThanOrEqual(3);
    expect(Math.abs(out[2] - 200)).toBeLessThanOrEqual(3);
    expect(Math.abs(out[1] - 60)).toBeLessThanOrEqual(3);
  });
});

describe('F2B-TC-11 trộn LUT và công cụ placeholder', () => {
  const restless: Lut = { data: lutData('restless') };
  const asleep: Lut = { data: lutData('asleep') };

  it('t kẹp [0,1]; 0 = A, 1 = B, 0.5 = trung bình', () => {
    const at = (t: number): Uint8Array | Uint8ClampedArray => blendLut(restless, asleep, t).data;
    expect(Array.from(at(-1))).toEqual(Array.from(restless.data));
    expect(Array.from(at(0))).toEqual(Array.from(restless.data));
    expect(Array.from(at(1))).toEqual(Array.from(asleep.data));
    expect(Array.from(at(2))).toEqual(Array.from(asleep.data));
    const mid = at(0.5);
    for (let i = 0; i < mid.length; i += 97) {
      const want = (restless.data[i]! + asleep.data[i]!) / 2;
      expect(Math.abs(mid[i]! - want)).toBeLessThanOrEqual(1);
    }
  });
  it('hai lần sinh cùng byte', () => {
    const key = 'assets/luts/lut_restless.png';
    expect(sha(generateLuts().get(key)!)).toBe(sha(generateLuts().get(key)!));
  });
  it('restless lạnh hơn identity, asleep xanh sâu với vùng sáng ngả vàng', () => {
    const grey = applyLut([128, 128, 128], restless);
    expect(grey[2]).toBeGreaterThan(grey[0]);
    const dark = applyLut([40, 40, 40], asleep);
    expect(dark[2]).toBeGreaterThan(dark[0]);
    const bright = applyLut([220, 220, 220], asleep);
    expect(bright[0]).toBeGreaterThan(bright[2]);
  });
});
