import { describe, expect, it } from 'vitest';
import swarmJson from '../../../data/enemies/ticket_swarm.json';
import type { AttackInfo } from '../../../src/combat/attack_info';
import type { PlayerView } from '../../../src/combat/combat_target';
import { loadEnemyData, type EnemyData } from '../../../src/data_types/enemy_data';
import {
  SwarmBehavior,
  ticketOffsets,
  validateSwarmParams,
  type SwarmParams,
} from '../../../src/enemies/behaviors/ticket_swarm';
import { Enemy } from '../../../src/enemies/enemy';

const DT = 1 / 60;
const P: SwarmParams = {
  driftSpeedPxS: 120,
  leashPx: 400,
  swirlSpeedRadS: 4,
  swirlTightMult: 2,
  ticketCount: 6,
  ticketRadiusPx: 50,
  biteRangePx: 100,
  pulseIntervalS: 1.5,
  pulseWarnS: 0.4,
  pulseActiveS: 0.2,
  pulseReachPx: 0,
  hoverBobPx: 20,
  hoverSpeedRadS: 1,
  damage: 1,
  knockbackPxS: 150,
  hitStopS: 0.04,
  shakeStrength: 2,
};
const DATA: EnemyData = {
  id: 'swarm',
  behavior: 'ticket_swarm',
  maxHealth: 3,
  bodyWidthPx: 150,
  bodyHeightPx: 110,
  flashS: 0.1,
  staggerS: 0.7,
  dozingS: 1,
  detectRadiusPx: 600,
  wanderSpeedPxS: 40,
  wanderRangePx: 100,
  contactDamage: 0,
  contactKnockbackPxS: 0,
  contactHitStopS: 0,
  contactShakeStrength: 0,
  params: {},
};
const HOME = { x: 1000, y: 800 };
const ticks = (s: number): number => Math.round(s / DT);

const lam = (x: number, y = 1000): PlayerView => ({
  x,
  y,
  facing: 1,
  w: 64,
  h: 160,
  onFloor: true,
});

function make(): { e: Enemy; b: SwarmBehavior } {
  const b = new SwarmBehavior(P);
  return { e: new Enemy('s1', DATA, b, HOME.x, HOME.y), b };
}
const step = (c: { e: Enemy }, px: number, py = 1000): void => c.e.step(DT, px, lam(px, py));
const chest = (e: Enemy): { x: number; y: number } => ({ x: e.body.x, y: e.body.y - e.body.h / 2 });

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

describe('Swarm data và ticketOffsets (F4c T1)', () => {
  it('F4C-TC-01 dữ liệu thật hợp lệ; sai/thiếu param bị báo kèm tên', () => {
    const real = loadEnemyData(swarmJson, 'ticket_swarm.json');
    expect(validateSwarmParams(real.params)).toEqual([]);
    const bad: [string, Record<string, number>][] = [
      ['driftSpeedPxS', { driftSpeedPxS: 0 }],
      ['leashPx', { leashPx: 0 }],
      ['ticketCount', { ticketCount: 0 }],
      ['ticketCount', { ticketCount: 2.5 }],
      ['swirlTightMult', { swirlTightMult: 0.5 }],
      ['biteRangePx', { biteRangePx: 0 }],
      ['pulseWarnS', { pulseWarnS: 0 }],
      ['pulseActiveS', { pulseActiveS: 0 }],
      ['pulseReachPx', { pulseReachPx: -1 }],
      ['pulseIntervalS', { pulseIntervalS: 0.5 }],
      ['damage', { damage: 0 }],
      ['hitStopS', { hitStopS: 0.5 }],
    ];
    for (const [name, patch] of bad) {
      expect(validateSwarmParams({ ...real.params, ...patch }).join(' ')).toContain(name);
    }
    const { leashPx: _l, ...rest } = real.params;
    expect(validateSwarmParams(rest).join(' ')).toContain('leashPx');
  });

  it('F4C-TC-02 ticketOffsets: đúng số điểm, cách đều trên vòng, xoay theo góc', () => {
    const pts = ticketOffsets(6, 50, 0);
    expect(pts).toHaveLength(6);
    for (const p of pts) expect(Math.hypot(p.x, p.y)).toBeCloseTo(50, 6);
    expect(pts[0]!.x).toBeCloseTo(50, 6);
    expect(pts[1]!.x).toBeCloseTo(25, 6);
    const rot = ticketOffsets(6, 50, Math.PI / 2);
    expect(rot[0]!.x).toBeCloseTo(0, 6);
    expect(rot[0]!.y).toBeCloseTo(50, 6);
  });
});

describe('SwarmBehavior (F4c T2)', () => {
  it('F4C-TC-03 xoáy luôn tăng; Lam xa thì lượn quanh gốc, không rời gốc quá leashPx', () => {
    const c = make();
    let prev = c.b.swirlAngle;
    for (let i = 0; i < ticks(10); i++) {
      step(c, HOME.x + 5000);
      expect(c.b.swirlAngle).toBeGreaterThan(prev);
      prev = c.b.swirlAngle;
      expect(Math.hypot(c.e.body.x - HOME.x, c.e.body.y - HOME.y)).toBeLessThanOrEqual(P.leashPx);
    }
    expect(Math.abs(c.e.body.x - HOME.x)).toBeLessThan(P.hoverBobPx * 3 + 1);
  });

  it('F4C-TC-03 Lam trong tầm: trôi về ngực Lam đúng tốc độ', () => {
    const c = make();
    const px = HOME.x + 300;
    step(c, px);
    const x0 = c.e.body.x;
    for (let i = 0; i < 10; i++) step(c, px);
    expect(c.e.body.x - x0).toBeGreaterThan(0);
    expect(c.e.body.x - x0).toBeLessThanOrEqual(P.driftSpeedPxS * DT * 10 + 1e-6);
    for (let i = 0; i < ticks(10); i++) step(c, px);
    // tới sát Lam nhưng không vượt leash
    expect(Math.hypot(c.e.body.x - HOME.x, c.e.body.y - HOME.y)).toBeLessThanOrEqual(P.leashPx);
  });

  it('F4C-TC-03 Lam ngoài leash: bầy không đuổi tới', () => {
    const c = make();
    const px = HOME.x + P.leashPx + 400;
    for (let i = 0; i < ticks(15); i++) step(c, px);
    expect(Math.hypot(c.e.body.x - HOME.x, c.e.body.y - HOME.y)).toBeLessThanOrEqual(P.leashPx);
  });

  /** Đặt Lam ngay sát bầy để vào tầm cắn. */
  function nearLam(c: { e: Enemy }): number {
    return c.e.body.x + 30;
  }

  it('F4C-TC-04 warn đúng pulseWarnS (tight, không hitbox) → pulse đúng pulseActiveS (hitbox, một swingId); đợt kế cách pulseIntervalS', () => {
    const c = make();
    const px = nearLam(c);
    const phases: string[] = [];
    const startTicks: number[] = [];
    const swing = new Set<number>();
    let warnTicks = 0;
    let pulseTicks = 0;
    for (let i = 0; i < ticks(5); i++) {
      const before = c.b.phaseName;
      step(c, px, c.e.body.y + 80);
      if (c.b.phaseName === 'warn' && before !== 'warn') startTicks.push(i);
      if (c.b.phaseName === 'warn') {
        warnTicks += 1;
        expect(c.e.hitbox).toBeNull();
        expect(c.b.tightness).toBeGreaterThan(1);
      }
      if (c.b.phaseName === 'pulse') {
        pulseTicks += 1;
        expect(c.e.hitbox).not.toBeNull();
        expect(c.e.hitbox!.info.parryable).toBe(true);
        swing.add(c.e.hitbox!.info.swingId);
      }
      if (phases.at(-1) !== c.b.phaseName) phases.push(c.b.phaseName);
    }
    expect(startTicks.length).toBeGreaterThanOrEqual(3);
    expect(Math.abs(startTicks[1]! - startTicks[0]! - ticks(P.pulseIntervalS))).toBeLessThanOrEqual(
      1,
    );
    expect(swing.size).toBe(startTicks.length);
    // Đợt hoàn chỉnh đầu tiên: đo riêng.
    expect(warnTicks).toBeGreaterThanOrEqual(ticks(P.pulseWarnS) * 2);
    expect(pulseTicks).toBeGreaterThanOrEqual(ticks(P.pulseActiveS) * 2);
    const one = make();
    let w = 0;
    let q = 0;
    let started = false;
    for (let i = 0; i < ticks(3) && !(started && one.b.phaseName === 'seek'); i++) {
      step(one, one.e.body.x + 30, one.e.body.y + 80);
      if (one.b.phaseName === 'warn') {
        started = true;
        w += 1;
      }
      if (one.b.phaseName === 'pulse') q += 1;
    }
    expect(Math.abs(w - ticks(P.pulseWarnS))).toBeLessThanOrEqual(1);
    expect(Math.abs(q - ticks(P.pulseActiveS))).toBeLessThanOrEqual(1);
  });

  it('F4C-TC-04 Lam ngoài biteRangePx thì không cắn', () => {
    const c = make();
    for (let i = 0; i < ticks(3); i++) {
      step(c, c.e.body.x + P.biteRangePx + 300, c.e.body.y);
      expect(c.b.phaseName).toBe('seek');
    }
  });

  it('F4C-TC-05 choáng giữa warn hoặc pulse: hủy, đứng yên staggerS, cooldown đặt lại', () => {
    for (const target of ['warn', 'pulse']) {
      const c = make();
      for (let i = 0; i < 200 && c.b.phaseName !== target; i++)
        step(c, nearLam(c), c.e.body.y + 80);
      expect(c.b.phaseName).toBe(target);
      c.e.stagger();
      expect(c.e.hitbox).toBeNull();
      expect(c.b.phaseName).toBe('seek');
      const x = c.e.body.x;
      for (let i = 0; i < ticks(DATA.staggerS) - 2; i++) step(c, nearLam(c), c.e.body.y + 80);
      expect(c.e.body.x).toBe(x);
      // sau choáng phải chờ gần pulseIntervalS mới cắn lại
      let n = 0;
      while (c.b.phaseName === 'seek' && n < 600) {
        step(c, nearLam(c), c.e.body.y + 80);
        n += 1;
      }
      expect(n * DT).toBeGreaterThan(P.pulseIntervalS - DATA.staggerS - 0.1);
      expect(c.b.phaseName).toBe('warn');
    }
  });

  it('F4C-TC-06 hết máu ngủ thiếp; khu đã ngủ hiền không hitbox', () => {
    const c = make();
    c.e.takeHit(hit(3), 1);
    expect(c.e.stateName).toBe('dozing');
    expect(c.e.hitbox).toBeNull();
    const d = make();
    d.e.setMode('asleep');
    for (let i = 0; i < ticks(5); i++) step(d, d.e.body.x, d.e.body.y);
    expect(d.e.hitbox).toBeNull();
    expect(d.e.stateName).toBe('asleep');
  });

  it('F4C-TC-06 chuyển pha chỉ vào warn khi còn sống ở restless; reset về seek', () => {
    const c = make();
    for (let i = 0; i < 200 && c.b.phaseName !== 'warn'; i++) step(c, nearLam(c), c.e.body.y + 80);
    expect(c.b.phaseName).toBe('warn');
    c.e.reset();
    expect(c.b.phaseName).toBe('seek');
    expect(c.e.body.x).toBe(HOME.x);
  });

  it('khoảng giữa các đợt không nhỏ hơn thời gian warn + active', () => {
    expect(P.pulseIntervalS).toBeGreaterThan(P.pulseWarnS + P.pulseActiveS);
    expect(chest(make().e).y).toBeLessThan(HOME.y);
  });
});
