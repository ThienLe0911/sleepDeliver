import { describe, expect, it } from 'vitest';
import {
  attackRect,
  bodyRect,
  HitResolver,
  type Hitbox,
  type Hurtbox,
} from '../../../src/combat/hit_resolver';

const body = { x: 1000, y: 1000, w: 60, h: 160 };
const SWING = 7;
const info = (faction: 'player' | 'enemy' = 'player', swingId = SWING) => ({
  damage: 1,
  knockbackPxS: 100,
  hitStopS: 0,
  shakeStrength: 0,
  parryable: false,
  grantsOil: false,
  ownerId: 'lam',
  faction,
  swingId,
});
const dummyAt = (id: string, x: number, faction: 'player' | 'enemy' = 'enemy'): Hurtbox => ({
  id,
  faction,
  rect: bodyRect({ x, y: 1000, w: 70, h: 150 }),
});
const box = (facing: 1 | -1, faction: 'player' | 'enemy' = 'player', swingId = SWING): Hitbox => ({
  rect: attackRect(body, facing, 120, 110, 20),
  info: info(faction, swingId),
});

describe('HitResolver', () => {
  it('attackRect: nằm về phía mặt, tính từ mép thân, đáy cách chân bottomOffsetPx', () => {
    const r = attackRect(body, 1, 120, 110, 20);
    expect(r).toEqual({ x: 1030, y: 1000 - 20 - 110, w: 120, h: 110 });
    const l = attackRect(body, -1, 120, 110, 20);
    expect(l).toEqual({ x: 1000 - 30 - 120, y: 870, w: 120, h: 110 });
  });

  it('F3A-TC-07 chỉ trúng hình nộm ở đúng phía mặt và trong tầm', () => {
    const r = new HitResolver();
    const right = dummyAt('right', 1100);
    const left = dummyAt('left', 900);
    const far = dummyAt('far', 1400);
    expect(r.resolve([box(1)], [right, left, far]).map((h) => h.hurtbox.id)).toEqual(['right']);
    const r2 = new HitResolver();
    expect(r2.resolve([box(-1)], [right, left, far]).map((h) => h.hurtbox.id)).toEqual(['left']);
  });

  it('F3A-TC-08 mỗi lần vung trúng một hurtbox tối đa một lần', () => {
    const r = new HitResolver();
    const target = dummyAt('t', 1100);
    let total = 0;
    for (let i = 0; i < 5; i++) total += r.resolve([box(1)], [target]).length;
    expect(total).toBe(1);
    // vung mới (swingId khác) trúng lại
    expect(r.resolve([box(1, 'player', SWING + 1)], [target])).toHaveLength(1);
  });

  it('F3A-TC-08 đồng phe không trúng', () => {
    const r = new HitResolver();
    const friendly = dummyAt('f', 1100, 'player');
    expect(r.resolve([box(1, 'player')], [friendly])).toEqual([]);
    const enemyBoxOnEnemy = r.resolve([box(1, 'enemy')], [dummyAt('e', 1100, 'enemy')]);
    expect(enemyBoxOnEnemy).toEqual([]);
  });

  it('một hitbox trúng nhiều hurtbox khác phe cùng lúc', () => {
    const r = new HitResolver();
    const hits = r.resolve([box(1)], [dummyAt('a', 1100), dummyAt('b', 1120)]);
    expect(hits.map((h) => h.hurtbox.id).sort()).toEqual(['a', 'b']);
  });

  it('endSwing quên bộ nhớ của lần vung (tránh rò bộ nhớ), vung cùng id sau đó trúng lại', () => {
    const r = new HitResolver();
    const target = dummyAt('t', 1100);
    r.resolve([box(1)], [target]);
    r.endSwing(SWING);
    expect(r.resolve([box(1)], [target])).toHaveLength(1);
  });
});
