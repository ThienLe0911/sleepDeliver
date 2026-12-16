import { describe, expect, it } from 'vitest';
import passengerJson from '../../../data/enemies/passenger.json';
import type { AttackInfo } from '../../../src/combat/attack_info';
import type { PlayerView } from '../../../src/combat/combat_target';
import { loadEnemyData, type EnemyData } from '../../../src/data_types/enemy_data';
import {
  isWatched,
  PassengerBehavior,
  validatePassengerParams,
  type PassengerParams,
} from '../../../src/enemies/behaviors/passenger';
import { Enemy } from '../../../src/enemies/enemy';

const DT = 1 / 60;
const P: PassengerParams = {
  unwatchedDelayS: 0.25,
  creepSpeedPxS: 120,
  leashPx: 600,
  strikeRangePx: 150,
  strikeWarnS: 0.5,
  strikeActiveS: 0.2,
  strikeRecoverS: 0.8,
  reachPx: 140,
  heightPx: 200,
  bottomOffsetPx: 10,
  damage: 2,
  knockbackPxS: 300,
  hitStopS: 0.08,
  shakeStrength: 4,
};
const DATA: EnemyData = {
  id: 'p',
  behavior: 'passenger',
  maxHealth: 3,
  bodyWidthPx: 60,
  bodyHeightPx: 220,
  flashS: 0.1,
  staggerS: 0.9,
  dozingS: 1,
  detectRadiusPx: 800,
  wanderSpeedPxS: 30,
  wanderRangePx: 90,
  contactDamage: 0,
  contactKnockbackPxS: 0,
  contactHitStopS: 0,
  contactShakeStrength: 0,
  params: {},
};
const HOME = { x: 2000, y: 1000 };
const ticks = (s: number): number => Math.round(s / DT);

/** Lam ở bên trái hành khách. `facing` 1 = nhìn về phía hành khách (bị nhìn), -1 = quay lưng. */
const lam = (x: number, facing: 1 | -1): PlayerView => ({
  x,
  y: 1000,
  facing,
  w: 64,
  h: 160,
  onFloor: true,
});

function make(): { e: Enemy; b: PassengerBehavior } {
  const b = new PassengerBehavior(P);
  return { e: new Enemy('p1', DATA, b, HOME.x, HOME.y), b };
}
const step = (c: { e: Enemy }, x: number, facing: 1 | -1): void => c.e.step(DT, x, lam(x, facing));

const hit = (damage = 1): AttackInfo => ({
  damage,
  knockbackPxS: 0,
  hitStopS: 0,
  shakeStrength: 0,
  parryable: false,
  grantsOil: true,
  ownerId: 'lam',
  faction: 'player',
  swingId: 1,
});

describe('Passenger data và isWatched (F4d T1)', () => {
  it('F4D-TC-01 dữ liệu thật hợp lệ; sai/thiếu param báo kèm tên', () => {
    const real = loadEnemyData(passengerJson, 'passenger.json');
    expect(validatePassengerParams(real.params)).toEqual([]);
    const bad: [string, Record<string, number>][] = [
      ['unwatchedDelayS', { unwatchedDelayS: -1 }],
      ['creepSpeedPxS', { creepSpeedPxS: 0 }],
      ['leashPx', { leashPx: 0 }],
      ['strikeRangePx', { strikeRangePx: 0 }],
      ['strikeWarnS', { strikeWarnS: 0 }],
      ['strikeActiveS', { strikeActiveS: 0 }],
      ['strikeRecoverS', { strikeRecoverS: -1 }],
      ['reachPx', { reachPx: 0 }],
      ['heightPx', { heightPx: 0 }],
      ['damage', { damage: 0 }],
      ['hitStopS', { hitStopS: 0.5 }],
    ];
    for (const [name, patch] of bad) {
      expect(validatePassengerParams({ ...real.params, ...patch }).join(' ')).toContain(name);
    }
    const { damage: _d, ...rest } = real.params;
    expect(validatePassengerParams(rest).join(' ')).toContain('damage');
  });

  it('F4D-TC-02 isWatched: nó ở phía trước mặt Lam thì bị nhìn; dx = 0 thì không', () => {
    expect(isWatched(100, 0, 1)).toBe(true);
    expect(isWatched(100, 0, -1)).toBe(false);
    expect(isWatched(-100, 0, -1)).toBe(true);
    expect(isWatched(-100, 0, 1)).toBe(false);
    expect(isWatched(0, 0, 1)).toBe(false);
    expect(isWatched(0, 0, -1)).toBe(false);
  });
});

describe('PassengerBehavior (F4d T2)', () => {
  it('F4D-TC-03 Lam nhìn nó: đứng yên mãi, không hitbox', () => {
    const c = make();
    for (let i = 0; i < ticks(10); i++) {
      step(c, HOME.x - 300, 1);
      expect(c.e.body.x).toBe(HOME.x);
      expect(c.e.hitbox).toBeNull();
      expect(c.b.phaseName).toBe('still');
    }
  });

  it('F4D-TC-04 Lam quay lưng: chờ unwatchedDelayS rồi tiến đúng tốc độ, không qua Lam', () => {
    const c = make();
    const lx = HOME.x - 400;
    let waited = 0;
    while (c.e.body.x === HOME.x && waited < 100) {
      step(c, lx, -1);
      waited += 1;
    }
    expect(Math.abs(waited - ticks(P.unwatchedDelayS))).toBeLessThanOrEqual(2);
    const x0 = c.e.body.x;
    for (let i = 0; i < 10; i++) step(c, lx, -1);
    expect(x0 - c.e.body.x).toBeCloseTo(P.creepSpeedPxS * DT * 10, 3);
    for (let i = 0; i < ticks(20); i++) step(c, lx, -1);
    expect(c.e.body.x).toBeGreaterThanOrEqual(lx);
    expect(c.e.body.x - lx).toBeLessThanOrEqual(P.strikeRangePx + 1);
  });

  it('F4D-TC-04 không tiến khi Lam ngoài detectRadiusPx; không vượt leashPx', () => {
    const c = make();
    for (let i = 0; i < ticks(5); i++) step(c, HOME.x - 5000, -1);
    expect(c.e.body.x).toBe(HOME.x);
    const d = make();
    for (let i = 0; i < ticks(20); i++) step(d, HOME.x - 700, -1);
    expect(HOME.x - d.e.body.x).toBeLessThanOrEqual(P.leashPx);
  });

  /** Chạy với Lam quay lưng cách `gap` px cho tới khi vào `phase`. */
  function until(c: { e: Enemy; b: PassengerBehavior }, phase: string, gap: number): void {
    for (let i = 0; i < 3000 && c.b.phaseName !== phase; i++) step(c, c.e.body.x - gap, -1);
    expect(c.b.phaseName).toBe(phase);
  }

  it('F4D-TC-05 warn → strike → recover → still đúng thời gian; hitbox phía trước, một swingId', () => {
    const c = make();
    until(c, 'warn', 100);
    let warn = 0;
    while (c.b.phaseName === 'warn') {
      expect(c.e.hitbox).toBeNull();
      step(c, c.e.body.x - 100, -1);
      warn += 1;
    }
    expect(Math.abs(warn - ticks(P.strikeWarnS))).toBeLessThanOrEqual(1);
    expect(c.b.phaseName).toBe('strike');
    const ids = new Set<number>();
    let strike = 0;
    while (c.b.phaseName === 'strike') {
      const hb = c.e.hitbox!;
      ids.add(hb.info.swingId);
      expect(hb.info.parryable).toBe(true);
      expect(hb.info.damage).toBe(P.damage);
      expect(hb.rect.x).toBeLessThan(c.e.body.x); // Lam ở bên trái ⇒ vung sang trái
      step(c, c.e.body.x - 100, -1);
      strike += 1;
    }
    expect(ids.size).toBe(1);
    expect(Math.abs(strike - ticks(P.strikeActiveS))).toBeLessThanOrEqual(1);
    expect(c.b.phaseName).toBe('recover');
    let rec = 0;
    while (c.b.phaseName === 'recover') {
      expect(c.e.hitbox).toBeNull();
      step(c, c.e.body.x - 100, -1);
      rec += 1;
    }
    expect(Math.abs(rec - ticks(P.strikeRecoverS))).toBeLessThanOrEqual(1);
    expect(c.b.phaseName).toBe('still');
  });

  it('F4D-TC-05 hai lần vung có swingId khác nhau', () => {
    const c = make();
    const seen: number[] = [];
    for (let i = 0; i < ticks(8) && seen.length < 2; i++) {
      step(c, c.e.body.x - 100, -1);
      const id = c.e.hitbox?.info.swingId;
      if (id !== undefined && !seen.includes(id)) seen.push(id);
    }
    expect(seen).toHaveLength(2);
  });

  it('F4D-TC-06 Lam quay lại nhìn giữa warn: hủy về still; giữa strike: vẫn hoàn tất', () => {
    const c = make();
    until(c, 'warn', 100);
    step(c, c.e.body.x - 100, 1);
    expect(c.b.phaseName).toBe('still');
    const d = make();
    until(d, 'strike', 100);
    step(d, d.e.body.x - 100, 1);
    expect(d.b.phaseName).toBe('strike');
    expect(d.e.hitbox).not.toBeNull();
  });

  it('F4D-TC-07 choáng giữa warn/strike hủy, đứng yên staggerS rồi về still', () => {
    for (const ph of ['warn', 'strike']) {
      const c = make();
      until(c, ph, 100);
      c.e.stagger();
      expect(c.e.hitbox).toBeNull();
      expect(c.b.phaseName).toBe('still');
      const x = c.e.body.x;
      for (let i = 0; i < ticks(DATA.staggerS) - 2; i++) step(c, x - 100, -1);
      expect(c.e.body.x).toBe(x);
      expect(c.b.phaseName).toBe('still');
    }
  });

  it('F4D-TC-07 hết máu ngủ thiếp; khu đã ngủ hiền không hitbox', () => {
    const c = make();
    c.e.takeHit(hit(3), 1);
    expect(c.e.stateName).toBe('dozing');
    const d = make();
    d.e.setMode('asleep');
    for (let i = 0; i < ticks(5); i++) step(d, HOME.x - 100, -1);
    expect(d.e.hitbox).toBeNull();
    expect(d.e.stateName).toBe('asleep');
  });
});
