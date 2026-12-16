import { describe, expect, it } from 'vitest';
import { EventBus } from '../../../src/autoload/event_bus';
import { CombatWorld } from '../../../src/combat/combat_world';
import { FeedbackDirector } from '../../../src/combat/feedback_director';
import type { EnemyData } from '../../../src/data_types/enemy_data';
import { Enemy, type EnemyBehavior } from '../../../src/enemies/enemy';
import { FLOOR, FLOOR_Y, COMBAT, DT, rig, settle } from '../player/fixtures';

const DATA: EnemyData = {
  id: 'e',
  behavior: 'probe',
  maxHealth: 3,
  bodyWidthPx: 80,
  bodyHeightPx: 120,
  flashS: 0.12,
  staggerS: 0.5,
  dozingS: 1.0,
  detectRadiusPx: 300,
  wanderSpeedPxS: 0,
  wanderRangePx: 0,
  contactDamage: 1,
  contactKnockbackPxS: 200,
  contactHitStopS: 0.05,
  contactShakeStrength: 3,
  params: {},
};
const idle: EnemyBehavior = { step: (e) => void (e.attackHitbox = null) };
const HALF = 0.5;

function scene(enemyX: number, data: EnemyData = DATA, playerX = 500, solids = [FLOOR]) {
  const r = rig({ combat: true, x: playerX, solids });
  settle(r);
  const enemy = new Enemy('e1', data, idle, enemyX, FLOOR_Y);
  const world = new CombatWorld(r.p, [enemy], COMBAT, new FeedbackDirector(new EventBus()));
  world.step(DT);
  return { r, world, enemy };
}

const gap = (s: ReturnType<typeof scene>): number =>
  Math.abs(s.enemy.body.x - s.r.p.body.x) - (s.enemy.body.w + s.r.p.body.w) * HALF;

describe('Enemy.hitbox va chạm (F3E T2)', () => {
  it('F3E-TC-01 hitbox = thân khi restless và contactDamage > 0; ưu tiên attackHitbox', () => {
    const e = new Enemy('e1', DATA, idle, 1000, FLOOR_Y);
    e.step(DT, 0);
    expect(e.hitbox!.rect).toEqual({ x: 960, y: FLOOR_Y - 120, w: 80, h: 120 });
    expect(e.hitbox!.info).toMatchObject({ damage: 1, faction: 'enemy', parryable: false });
    expect(e.hitbox!.info.knockbackPxS).toBe(200);
    const mine = { rect: { x: 0, y: 0, w: 1, h: 1 }, info: { ...e.hitbox!.info, swingId: 99 } };
    e.attackHitbox = mine;
    expect(e.hitbox).toBe(mine);
    e.attackHitbox = null;
    e.stagger();
    expect(e.hitbox).toBeNull();
    const z = new Enemy('z', { ...DATA, contactDamage: 0 }, idle, 1000, FLOOR_Y);
    z.step(DT, 0);
    expect(z.hitbox).toBeNull();
    const a = new Enemy('a', DATA, idle, 1000, FLOOR_Y);
    a.setMode('asleep');
    a.step(DT, 0);
    expect(a.hitbox).toBeNull();
    expect(a.blocksPlayer).toBe(false);
    expect(e.blocksPlayer).toBe(true);
  });
});

describe('Quái chặn Lam và va chạm (F3E T3)', () => {
  it.each([1, -1] as const)('F3E-TC-02 Lam đi vào quái hướng %i: dừng sát, không chồng', (dir) => {
    const s = scene(500 + dir * 300);
    s.r.hold(dir === 1 ? 'KeyD' : 'KeyA');
    let minGap = Infinity;
    for (let i = 0; i < 240; i++) {
      s.world.step(DT);
      minGap = Math.min(minGap, gap(s));
      expect(gap(s)).toBeGreaterThanOrEqual(-0.001);
    }
    expect(minGap).toBeLessThan(5);
  });

  it('F3E-TC-03 chạm quái mất đúng contactDamage; bất khả xâm phạm không mất thêm', () => {
    const s = scene(700);
    s.r.hold('KeyD');
    for (let i = 0; i < 120 && s.r.p.health!.current === COMBAT.maxHealth; i++) s.world.step(DT);
    expect(s.r.p.health!.current).toBe(COMBAT.maxHealth - 1);
    const invulnerableTicks = Math.floor(COMBAT.invulnerableAfterHitS / DT) - 5;
    for (let i = 0; i < invulnerableTicks; i++) s.world.step(DT);
    expect(s.r.p.health!.current).toBe(COMBAT.maxHealth - 1);
  });

  it('F3E-TC-04 quái asleep: Lam đi xuyên, không mất máu', () => {
    const s = scene(700);
    s.enemy.setMode('asleep');
    s.r.hold('KeyD');
    for (let i = 0; i < 120; i++) s.world.step(DT);
    expect(s.r.p.body.x).toBeGreaterThan(s.enemy.body.x);
    expect(s.r.p.health!.current).toBe(COMBAT.maxHealth);
  });

  it('F3E-TC-05 quái sát tường: Lam không vào tường, quái bị đẩy ngược', () => {
    const wall = { x: 760, y: FLOOR_Y - 400, w: 200, h: 400 };
    const s = scene(700, DATA, 500, [FLOOR, wall]);
    s.r.hold('KeyD');
    for (let i = 0; i < 120; i++) {
      s.world.step(DT);
      expect(s.r.p.body.x + s.r.p.body.w * HALF).toBeLessThanOrEqual(wall.x + 0.001);
      expect(gap(s)).toBeGreaterThanOrEqual(-0.001);
    }
  });
});
