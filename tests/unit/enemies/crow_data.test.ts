import { describe, expect, it } from 'vitest';
import crowJson from '../../../data/enemies/crow.json';
import { loadEnemyData } from '../../../src/data_types/enemy_data';
import { Flock } from '../../../src/enemies/flock';
import { validateCrowParams } from '../../../src/enemies/behaviors/crow';

const crow = loadEnemyData(crowJson, 'crow.json');

describe('Crow data và Flock (F4b T1)', () => {
  it('F4B-TC-01 dữ liệu thật hợp lệ', () => {
    expect(crow.behavior).toBe('crow');
    expect(validateCrowParams(crow.params)).toEqual([]);
  });

  const bad: [string, Record<string, number>][] = [
    ['hoverRadiusPx', { hoverRadiusPx: -1 }],
    ['hoverSpeedRadS', { hoverSpeedRadS: 0 }],
    ['diveRangePx', { diveRangePx: 0 }],
    ['telegraphS', { telegraphS: 0 }],
    ['diveSpeedPxS', { diveSpeedPxS: 0 }],
    ['retreatSpeedPxS', { retreatSpeedPxS: 0 }],
    ['cooldownS', { cooldownS: -1 }],
    ['overshootPx', { overshootPx: -1 }],
    ['damage', { damage: 0 }],
    ['hitStopS', { hitStopS: 0.5 }],
  ];
  it.each(bad)('F4B-TC-01 %s sai bị báo', (name, patch) => {
    expect(validateCrowParams({ ...crow.params, ...patch }).join(' ')).toContain(name);
  });

  it('F4B-TC-01 thiếu param bị báo kèm tên', () => {
    const { telegraphS: _t, ...rest } = crow.params;
    expect(validateCrowParams(rest).join(' ')).toContain('telegraphS');
  });

  it('F4B-TC-02 Flock: chỉ một token một lúc, trả rồi con kia được, join trả thứ tự', () => {
    const f = new Flock();
    expect(f.join('a')).toBe(0);
    expect(f.join('b')).toBe(1);
    expect(f.join('a')).toBe(0);
    expect(f.tryAcquire('a')).toBe(true);
    expect(f.tryAcquire('a')).toBe(true);
    expect(f.tryAcquire('b')).toBe(false);
    f.release('b');
    expect(f.tryAcquire('b')).toBe(false);
    f.release('a');
    expect(f.tryAcquire('b')).toBe(true);
  });
});
