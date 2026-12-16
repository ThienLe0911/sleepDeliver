import { describe, expect, it } from 'vitest';
import type { AttackInfo } from '../../../src/combat/attack_info';
import type { PlayerView } from '../../../src/combat/combat_target';
import { SLIDE_SCALE_S } from '../../../src/combat/knockback_slide';
import { Enemy, type EnemyBehavior } from '../../../src/enemies/enemy';
import type { EnemyData } from '../../../src/data_types/enemy_data';

const DT = 1 / 60;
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
  wanderSpeedPxS: 60,
  wanderRangePx: 90,
  contactDamage: 0,
  contactKnockbackPxS: 0,
  contactHitStopS: 0,
  contactShakeStrength: 0,
  params: {},
};
const ticks = (s: number): number => Math.round(s / DT);

const hit = (damage = 1): AttackInfo => ({
  damage,
  knockbackPxS: 120,
  hitStopS: 0,
  shakeStrength: 0,
  parryable: false,
  grantsOil: true,
  ownerId: 'lam',
  faction: 'player',
  swingId: 1,
});

const player = (x: number, y = 1000): PlayerView => ({
  x,
  y,
  facing: 1,
  w: 64,
  h: 160,
  onFloor: true,
});

/** Hành vi thử: đếm số lần chạy và luôn đặt một hitbox. */
class Probe implements EnemyBehavior {
  calls = 0;
  step(e: Enemy): void {
    this.calls += 1;
    e.attackHitbox = {
      rect: { x: e.body.x, y: e.body.y - 10, w: 10, h: 10 },
      info: { ...hit(), faction: 'enemy', ownerId: e.id, swingId: 7 },
    };
  }
}

function make(x = 1000): { e: Enemy; b: Probe } {
  const b = new Probe();
  return { e: new Enemy('e1', DATA, b, x, 1000), b };
}

function run(e: Enemy, n: number, px = 0): void {
  for (let i = 0; i < n; i++) e.step(DT, px, player(px));
}

describe('Enemy restless (F4a T2)', () => {
  it('F4A-TC-02 nhận đòn: mất máu, nháy flashS, giật lùi hiển thị; hurtbox đúng thân', () => {
    const { e } = make();
    expect(e.hurtbox!.rect).toEqual({ x: 960, y: 880, w: 80, h: 120 });
    expect(e.takeHit(hit(2), 1)).toBe(2);
    expect(e.health.current).toBe(1);
    expect(e.flashLeftS).toBeGreaterThan(0);
    run(e, ticks(DATA.flashS) + 2);
    expect(e.flashLeftS).toBe(0);
  });

  it('F3D-TC-02 đẩy lùi thật đúng quãng và hướng; ngủ thiếp/asleep/reset không đẩy', () => {
    for (const dir of [1, -1] as const) {
      const { e } = make();
      const x0 = e.body.x;
      e.takeHit({ ...hit(1), knockbackPxS: 200 }, dir);
      run(e, ticks(DATA.flashS) + 2);
      expect(e.body.x).toBeCloseTo(x0 + dir * 200 * SLIDE_SCALE_S, 3);
    }
    const { e: a } = make();
    a.setMode('asleep');
    const { e: control } = make();
    control.setMode('asleep');
    expect(a.takeHit({ ...hit(1), knockbackPxS: 200 }, 1)).toBe(0);
    run(a, 30);
    run(control, 30);
    expect(a.body.x).toBe(control.body.x); // chỉ đi lang thang, không bị đẩy
    const { e: r } = make();
    r.takeHit({ ...hit(1), knockbackPxS: 200 }, 1);
    run(r, 2);
    r.reset();
    run(r, 30);
    expect(r.body.x).toBe(r.home.x);
  });

  it('F4A-TC-02 hành vi chạy mỗi tick và đặt hitbox ra ngoài qua hitbox', () => {
    const { e, b } = make();
    run(e, 5);
    expect(b.calls).toBe(5);
    expect(e.hitbox).not.toBeNull();
  });

  it('F4A-TC-03 stagger hủy hitbox và chặn hành vi trong staggerS rồi cho chạy lại', () => {
    const { e, b } = make();
    run(e, 3);
    e.stagger();
    expect(e.hitbox).toBeNull();
    const calls = b.calls;
    run(e, ticks(DATA.staggerS) - 2);
    expect(b.calls).toBe(calls);
    expect(e.hitbox).toBeNull();
    run(e, 4);
    expect(b.calls).toBeGreaterThan(calls);
    expect(e.hitbox).not.toBeNull();
  });

  it('F4A-TC-04 hết máu: dozing không hurtbox/hitbox, tiến độ 0→1 trong dozingS rồi gone; gone không nhận đòn', () => {
    const { e } = make();
    run(e, 2);
    expect(e.takeHit(hit(3), 1)).toBe(3);
    expect(e.stateName).toBe('dozing');
    expect(e.hurtbox).toBeNull();
    expect(e.hitbox).toBeNull();
    expect(e.dozingProgress).toBe(0);
    run(e, ticks(DATA.dozingS) / 2);
    expect(e.dozingProgress).toBeCloseTo(0.5, 1);
    expect(e.takeHit(hit(), 1)).toBe(0);
    run(e, ticks(DATA.dozingS) / 2 + 2);
    expect(e.stateName).toBe('gone');
    expect(e.dozingProgress).toBe(1);
    expect(e.hurtbox).toBeNull();
    expect(e.takeHit(hit(), 1)).toBe(0);
  });
});

describe('Enemy modes, reset, aggro (F4a T3)', () => {
  it('F4A-TC-05 asleep: không hurtbox/hitbox, đi lại trong wanderRangePx đúng tốc độ, kể cả từ dozing/gone', () => {
    for (const pre of ['alive', 'dozing', 'gone'] as const) {
      const { e, b } = make(1000);
      if (pre !== 'alive') e.takeHit(hit(3), 1);
      if (pre === 'gone') run(e, ticks(DATA.dozingS) + 5);
      e.setMode('asleep');
      expect(e.stateName).toBe('asleep');
      expect(e.hurtbox).toBeNull();
      expect(e.hitbox).toBeNull();
      const calls = b.calls;
      let minX = e.body.x;
      let maxX = e.body.x;
      run(e, ticks(5));
      for (let i = 0; i < ticks(5); i++) {
        e.step(DT, 0, player(0));
        minX = Math.min(minX, e.body.x);
        maxX = Math.max(maxX, e.body.x);
      }
      expect(b.calls).toBe(calls); // hành vi hung không chạy
      expect(minX).toBeGreaterThanOrEqual(1000 - DATA.wanderRangePx - 1);
      expect(maxX).toBeLessThanOrEqual(1000 + DATA.wanderRangePx + 1);
      expect(maxX - minX).toBeGreaterThan(DATA.wanderRangePx);
      expect(e.hitbox).toBeNull();
    }
  });

  it('F4A-TC-05 tốc độ đi lang thang đúng wanderSpeedPxS', () => {
    const { e } = make(1000);
    e.setMode('asleep');
    const x0 = e.body.x;
    run(e, 10);
    expect(Math.abs(e.body.x - x0)).toBeCloseTo((DATA.wanderSpeedPxS * 10) / 60, 3);
  });

  it('F4A-TC-06 setMode restless từ asleep: về restless đầy máu', () => {
    const { e } = make();
    e.takeHit(hit(2), 1);
    e.setMode('asleep');
    e.setMode('restless');
    expect(e.stateName).toBe('restless');
    expect(e.health.current).toBe(DATA.maxHealth);
  });

  it('F4A-TC-07 reset: đầy máu, về gốc, restless; đang asleep thì giữ asleep', () => {
    const { e } = make(1000);
    e.takeHit(hit(3), 1);
    run(e, ticks(DATA.dozingS) + 5);
    e.body.x = 5;
    e.reset();
    expect(e.stateName).toBe('restless');
    expect(e.health.current).toBe(DATA.maxHealth);
    expect(e.body.x).toBe(1000);
    expect(e.hurtbox).not.toBeNull();
    e.setMode('asleep');
    run(e, 30);
    e.reset();
    expect(e.stateName).toBe('asleep');
    expect(e.body.x).toBe(1000);
  });

  it('F4A-TC-08 aggro: đúng một lần mỗi lần đổi; hết máu và asleep thì false', () => {
    const { e } = make(1000);
    const log: boolean[] = [];
    e.onAggroChanged = (_e, a) => log.push(a);
    for (let i = 0; i < 3; i++) e.step(DT, 1500, player(1500)); // xa
    expect(log).toEqual([]);
    for (let i = 0; i < 3; i++) e.step(DT, 1200, player(1200)); // trong 300
    expect(log).toEqual([true]);
    for (let i = 0; i < 3; i++) e.step(DT, 1500, player(1500));
    expect(log).toEqual([true, false]);
    e.step(DT, 1200, player(1200));
    e.takeHit(hit(3), 1);
    e.step(DT, 1200, player(1200));
    expect(log).toEqual([true, false, true, false]);
    expect(e.aggro).toBe(false);
    const asleep = make(1000);
    const log2: boolean[] = [];
    asleep.e.onAggroChanged = (_e, a) => log2.push(a);
    asleep.e.step(DT, 1200, player(1200));
    asleep.e.setMode('asleep');
    asleep.e.step(DT, 1200, player(1200));
    expect(log2).toEqual([true, false]);
  });
});
