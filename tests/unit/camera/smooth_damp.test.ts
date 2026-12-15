import { describe, expect, it } from 'vitest';
import { smoothDamp } from '../../../src/core/math/smooth_damp';

const DT = 1 / 60;

describe('smoothDamp', () => {
  for (const time of [0.05, 0.35, 1.5]) {
    it(`hội tụ về đích không vượt qua (smoothTime ${time})`, () => {
      let s = { value: 0, velocity: 0 };
      for (let i = 0; i < 1000; i++) {
        s = smoothDamp(s.value, 100, s.velocity, time, DT);
        expect(s.value).toBeLessThanOrEqual(100);
      }
      expect(s.value).toBeCloseTo(100, 3);
    });
  }
  it('vận tốc ban đầu rất lớn hướng về đích vẫn không vượt đích (chống vượt)', () => {
    const s = smoothDamp(0, 100, 20000, 0.35, DT);
    expect(s.value).toBeLessThanOrEqual(100);
  });
  it('smoothTime 0 thì tới ngay', () => {
    expect(smoothDamp(0, 50, 9, 0, DT)).toEqual({ value: 50, velocity: 0 });
  });
  it('tất định: cùng đầu vào cùng kết quả', () => {
    const a = smoothDamp(3, 10, 1, 0.3, DT);
    const b = smoothDamp(3, 10, 1, 0.3, DT);
    expect(a).toEqual(b);
  });
});
