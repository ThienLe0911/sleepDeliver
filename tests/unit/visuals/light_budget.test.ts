import { describe, expect, it } from 'vitest';
import { selectLights, type LightCandidate } from '../../../src/visuals/light_budget';

const lamp = (id: string, x: number, y = 0): LightCandidate => ({ id, x, y, isLantern: false });
const lantern = (x: number, y = 0): LightCandidate => ({ id: 'lantern', x, y, isLantern: true });
const ids = (l: LightCandidate[]): string[] => l.map((c) => c.id);

describe('F2A-TC-11 ngân sách đèn', () => {
  it('10 đèn ga + đèn lồng, maxLights 8: chọn đúng 8 và có đèn lồng', () => {
    const lamps = Array.from({ length: 10 }, (_, i) => lamp(`g${i}`, i * 300));
    const out = selectLights([...lamps, lantern(600)], { x: 600, y: 0 }, 8);
    expect(out).toHaveLength(8);
    expect(ids(out)).toContain('lantern');
  });
});

describe('F2A-TC-12 đèn lồng luôn được giữ', () => {
  it('dù xa tâm khung nhìn nhất', () => {
    const lamps = [lamp('a', 0), lamp('b', 100), lamp('c', 200)];
    const out = selectLights([...lamps, lantern(9000)], { x: 0, y: 0 }, 2);
    expect(ids(out)).toContain('lantern');
    expect(ids(out)).toContain('a'); // đèn ga gần tâm nhất lấp chỗ còn lại
    expect(out).toHaveLength(2);
  });
  it('chọn các đèn ga gần tâm nhất', () => {
    const lamps = [lamp('far', 5000), lamp('near', 10), lamp('mid', 400), lamp('far2', -4000)];
    const out = selectLights([lantern(0), ...lamps], { x: 0, y: 0 }, 3);
    expect(new Set(ids(out))).toEqual(new Set(['lantern', 'near', 'mid']));
  });
  it('khoảng cách tính cả trục dọc', () => {
    const out = selectLights(
      [lantern(0), lamp('up', 0, -3000), lamp('side', 500, 0)],
      { x: 0, y: 0 },
      2,
    );
    expect(ids(out)).toContain('side');
    expect(ids(out)).not.toContain('up');
  });
});

describe('F2A-TC-13 hòa khoảng cách', () => {
  it('đèn khai báo trước thắng', () => {
    const out = selectLights(
      [lantern(0), lamp('first', 300), lamp('second', -300)],
      { x: 0, y: 0 },
      2,
    );
    expect(ids(out)).toContain('first');
    expect(ids(out)).not.toContain('second');
  });
});

describe('F2A-TC-14 ít đèn hơn ngân sách', () => {
  it('giữ hết cả 3', () => {
    const out = selectLights([lantern(0), lamp('a', 1), lamp('b', 2)], { x: 0, y: 0 }, 8);
    expect(ids(out).sort()).toEqual(['a', 'b', 'lantern']);
  });
  it('không đổi mảng đầu vào', () => {
    const input = [lantern(0), lamp('a', 1)];
    const copy = [...input];
    selectLights(input, { x: 0, y: 0 }, 1);
    expect(input).toEqual(copy);
  });
});
