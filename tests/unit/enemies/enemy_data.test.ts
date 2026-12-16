import { describe, expect, it } from 'vitest';
import idleJson from '../../../data/enemies/idle_test.json';
import { loadEnemyData, validateEnemyData } from '../../../src/data_types/enemy_data';

const real = loadEnemyData(idleJson, 'idle_test.json');

describe('EnemyData (F4a T1)', () => {
  it('F4A-TC-01 dữ liệu thật nạp được và hợp lệ', () => {
    expect(validateEnemyData(real)).toEqual([]);
    expect(real.id).toBe('idle_test');
    expect(real.behavior).toBe('idle');
  });

  const bad: [string, object][] = [
    ['maxHealth', { maxHealth: 0 }],
    ['maxHealth', { maxHealth: 1.5 }],
    ['bodyWidthPx', { bodyWidthPx: 0 }],
    ['bodyHeightPx', { bodyHeightPx: -1 }],
    ['flashS', { flashS: -1 }],
    ['staggerS', { staggerS: -1 }],
    ['dozingS', { dozingS: 0 }],
    ['detectRadiusPx', { detectRadiusPx: -5 }],
    ['wanderSpeedPxS', { wanderSpeedPxS: -1 }],
    ['wanderRangePx', { wanderRangePx: -1 }],
    ['contactDamage', { contactDamage: -1 }],
    ['contactKnockbackPxS', { contactKnockbackPxS: -1 }],
    ['id', { id: '' }],
    ['behavior', { behavior: '' }],
  ];
  it.each(bad)('F4A-TC-01 %s sai bị báo', (name, patch) => {
    expect(validateEnemyData({ ...real, ...patch }).join(' ')).toContain(name);
  });

  it('F4A-TC-01 thiếu trường hoặc sai kiểu bị từ chối kèm tên trường', () => {
    const { maxHealth: _m, ...rest } = idleJson;
    expect(() => loadEnemyData(rest, 'x.json')).toThrow(/maxHealth/);
    expect(() => loadEnemyData({ ...idleJson, params: { a: 'b' } }, 'x.json')).toThrow(/params/);
    expect(() => loadEnemyData({ ...idleJson, behavior: 3 }, 'x.json')).toThrow(/behavior/);
  });
});
