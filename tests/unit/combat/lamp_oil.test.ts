import { describe, expect, it } from 'vitest';
import { LampOil } from '../../../src/combat/lamp_oil';

describe('LampOil (F3c T1)', () => {
  it('F3C-TC-01 spend đủ thì trừ và trả true; thiếu thì không đổi và trả false', () => {
    const o = new LampOil(100);
    expect(o.current).toBe(100);
    expect(o.spend(30)).toBe(true);
    expect(o.current).toBe(70);
    o.current = 20;
    expect(o.spend(30)).toBe(false);
    expect(o.current).toBe(20);
    expect(o.spend(20)).toBe(true);
    expect(o.current).toBe(0);
  });

  it('F3C-TC-01 gain kẹp ở max; restoreFull về đầy', () => {
    const o = new LampOil(100);
    o.current = 95;
    o.gain(10);
    expect(o.current).toBe(100);
    o.current = 3;
    o.restoreFull();
    expect(o.current).toBe(100);
    expect(o.ratio).toBe(1);
    o.current = 25;
    expect(o.ratio).toBe(0.25);
  });
});
