import { describe, expect, it } from 'vitest';
import type { HookData } from '../../../src/data_types/room_trail';
import { nearestHook } from '../../../src/world/hooks';
import { FLOOR, FLOOR_Y, rig, settle, VINE, type Rig } from './fixtures';

const ABILITY = 'ability_firefly_vine';
const HOOKS: HookData[] = [
  { id: 'a', x: 300, y: FLOOR_Y - 380 },
  { id: 'b', x: 700, y: FLOOR_Y - 420 },
];

function scene(abilities: string[], solids = [FLOOR], hooks = HOOKS): Rig {
  const r = rig({
    combat: true,
    bench: true,
    wings: true,
    mist: true,
    vine: true,
    abilities,
    solids,
  });
  r.p.hookProvider = (p) =>
    nearestHook(hooks, { x: p.body.x, y: p.body.y, h: p.body.h }, p.facing, VINE, p.lastHookId);
  settle(r);
  return r;
}
const until = (r: Rig, cond: () => boolean, max = 200): number => {
  let n = 0;
  for (; n < max && !cond(); n++) r.step();
  return n < max ? n : -1;
};

describe('Dây Leo Đom Đóm (F32)', () => {
  it('F32-TC-01 có kỹ năng và nụ trong tầm thì bay tới; thiếu một thứ thì không', () => {
    const r = scene([ABILITY]);
    r.press('KeyE');
    r.step();
    expect(r.p.stateName).toBe('vine_pull');
    expect(until(r, () => r.p.stateName !== 'vine_pull')).toBeLessThan(40);
    expect(Math.hypot(r.p.body.x - 300, r.p.body.y - 80 - HOOKS[0]!.y)).toBeLessThan(60);

    const without = scene([]);
    without.press('KeyE');
    without.step();
    expect(without.p.stateName).not.toBe('vine_pull');

    const far = scene([ABILITY], [FLOOR], [{ id: 'z', x: 2000, y: 600 }]);
    expect(far.p.reachableHook()).toBeNull();
    far.press('KeyE');
    far.step();
    expect(far.p.stateName).not.toBe('vine_pull');
  });

  it('F32-TC-02 tới nụ thì được hất lên và có lại lượt trên không', () => {
    const r = scene([ABILITY, 'ability_firefly_wings', 'ability_mist_step']);
    r.p.mistAirUsesLeft = 0;
    r.press('KeyE');
    r.step();
    until(r, () => r.p.stateName !== 'vine_pull');
    expect(r.p.vy).toBeLessThan(0);
    expect(r.p.mistAirUsesLeft).toBe(1);
  });

  it('F32-TC-02 có khối đặc chắn thì dừng ở khối, không xuyên', () => {
    const wall = { x: 150, y: FLOOR_Y - 900, w: 60, h: 900 };
    const r = scene([ABILITY], [FLOOR, wall]);
    r.press('KeyE');
    r.step();
    expect(until(r, () => r.p.stateName !== 'vine_pull')).toBeGreaterThanOrEqual(0);
    for (let i = 0; i < 60; i++) {
      r.step();
      expect(r.p.body.x + r.p.body.w / 2).toBeLessThanOrEqual(wall.x + 0.01);
    }
  });

  it('F32-TC-02 nối nụ này sang nụ khác; nụ vừa móc phải chạm đất mới móc lại được', () => {
    const r = scene([ABILITY]);
    r.press('KeyE');
    r.step();
    r.release('KeyE');
    until(r, () => r.p.stateName !== 'vine_pull');
    expect(r.p.reachableHook()?.id).toBe('b');
    r.press('KeyE');
    r.step();
    expect([r.p.stateName, r.p.lastHookId]).toEqual(['vine_pull', 'b']);
    r.release('KeyE');
    until(r, () => r.p.onFloor);
    r.step();
    expect(r.p.lastHookId).toBeNull();
  });

  it('F32-TC-01 ưu tiên nụ phía đang nhìn', () => {
    const lam = { x: 0, y: FLOOR_Y, h: 160 };
    const pair = [
      { id: 'l', x: -250, y: FLOOR_Y - 300 },
      { id: 'r', x: 300, y: FLOOR_Y - 300 },
    ];
    expect(nearestHook(pair, lam, 1, VINE)?.id).toBe('r');
    expect(nearestHook(pair, lam, -1, VINE)?.id).toBe('l');
  });
});
