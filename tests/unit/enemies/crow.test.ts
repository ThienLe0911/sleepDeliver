import { describe, expect, it } from 'vitest';
import type { AttackInfo } from '../../../src/combat/attack_info';
import type { PlayerView } from '../../../src/combat/combat_target';
import type { EnemyData } from '../../../src/data_types/enemy_data';
import { CrowBehavior, type CrowParams } from '../../../src/enemies/behaviors/crow';
import { Enemy } from '../../../src/enemies/enemy';
import { Flock } from '../../../src/enemies/flock';

const DT = 1 / 60;
const P: CrowParams = {
  hoverRadiusPx: 80,
  hoverBobPx: 20,
  hoverSpeedRadS: 1.5,
  flockPhaseStepRad: 2,
  diveRangePx: 500,
  telegraphS: 0.5,
  diveSpeedPxS: 900,
  overshootPx: 100,
  retreatSpeedPxS: 450,
  cooldownS: 2,
  damage: 1,
  knockbackPxS: 250,
  hitStopS: 0.06,
  shakeStrength: 3,
};
const DATA: EnemyData = {
  id: 'crow',
  behavior: 'crow',
  maxHealth: 2,
  bodyWidthPx: 70,
  bodyHeightPx: 50,
  flashS: 0.1,
  staggerS: 0.6,
  dozingS: 1,
  detectRadiusPx: 700,
  wanderSpeedPxS: 50,
  wanderRangePx: 100,
  contactDamage: 0,
  contactKnockbackPxS: 0,
  contactHitStopS: 0,
  contactShakeStrength: 0,
  params: {},
};
const HOME = { x: 1000, y: 500 };
const FLOOR_Y = 1000;
const player = (x: number): PlayerView => ({
  x,
  y: FLOOR_Y,
  facing: 1,
  w: 64,
  h: 160,
  onFloor: true,
});
const ticks = (s: number): number => Math.round(s / DT);

interface C {
  e: Enemy;
  b: CrowBehavior;
}

function crow(id = 'c1', flock?: Flock, homeX = HOME.x): C {
  const b = new CrowBehavior(id, P, flock);
  const e = new Enemy(id, DATA, b, homeX, HOME.y);
  return { e, b };
}

const run = (c: C, n: number, px = 100000): void => {
  for (let i = 0; i < n; i++) c.e.step(DT, px, player(px));
};

const hit = (): AttackInfo => ({
  damage: 1,
  knockbackPxS: 0,
  hitStopS: 0,
  shakeStrength: 0,
  parryable: false,
  grantsOil: true,
  ownerId: 'lam',
  faction: 'player',
  swingId: 1,
});

/** Chạy tới khi pha = `phase`; trả số tick đã chạy. */
function until(c: C, phase: string, px: number, max = 3000): number {
  for (let i = 0; i < max; i++) {
    if (c.b.phaseName === phase) return i;
    c.e.step(DT, px, player(px));
  }
  throw new Error(`không tới pha ${phase}`);
}

describe('CrowBehavior hover (F4b T2)', () => {
  it('F4B-TC-03 lượn trong elip quanh gốc, không hitbox; hai quạ trong đàn lệch pha', () => {
    const f = new Flock();
    const a = crow('a', f);
    const b = crow('b', f);
    let apart = 0;
    for (let i = 0; i < ticks(10); i++) {
      run(a, 1);
      run(b, 1);
      for (const c of [a, b]) {
        expect(Math.abs(c.e.body.x - HOME.x)).toBeLessThanOrEqual(P.hoverRadiusPx + 1e-6);
        expect(Math.abs(c.e.body.y - HOME.y)).toBeLessThanOrEqual(P.hoverBobPx + 1e-6);
        expect(c.e.hitbox).toBeNull();
      }
      apart = Math.max(apart, Math.abs(a.e.body.x - b.e.body.x));
    }
    expect(apart).toBeGreaterThan(P.hoverRadiusPx / 2);
  });
});

describe('CrowBehavior telegraph/dive/retreat (F4b T2)', () => {
  it('F4B-TC-04 Lam ngoài tầm thì không báo hiệu; trong tầm thì báo hiệu đúng telegraphS, không hitbox', () => {
    const c = crow();
    run(c, 60, HOME.x + P.diveRangePx + P.hoverRadiusPx + 50);
    expect(c.b.phaseName).toBe('hover');
    const px = HOME.x + 200;
    c.e.step(DT, px, player(px));
    expect(c.b.phaseName).toBe('telegraph');
    let n = 1;
    while (c.b.phaseName === 'telegraph') {
      expect(c.e.hitbox).toBeNull();
      c.e.step(DT, px, player(px));
      n += 1;
    }
    expect(c.b.phaseName).toBe('dive');
    expect(Math.abs(n - ticks(P.telegraphS))).toBeLessThanOrEqual(1);
  });

  it('F4B-TC-05 lao tới ngực Lam theo đường chéo, đúng tốc độ, không dưới sàn, một swingId mỗi lần', () => {
    const c = crow();
    const px = HOME.x + 300;
    until(c, 'dive', px);
    const start = { x: c.e.body.x, y: c.e.body.y };
    const ids = new Set<number>();
    let prev = { ...start };
    let lowest = 0;
    let steps = 0;
    while (c.b.phaseName === 'dive') {
      c.e.step(DT, px, player(px));
      steps += 1;
      expect(c.e.hitbox).not.toBeNull();
      ids.add(c.e.hitbox!.info.swingId);
      expect(c.e.hitbox!.info.parryable).toBe(true);
      lowest = Math.max(lowest, c.e.body.y);
      const moved = Math.hypot(c.e.body.x - prev.x, c.e.body.y - prev.y);
      expect(moved).toBeLessThanOrEqual(P.diveSpeedPxS * DT + 1e-6);
      prev = { x: c.e.body.x, y: c.e.body.y };
    }
    expect(ids.size).toBe(1);
    expect(c.e.body.x).toBeGreaterThan(start.x + 100); // về phía Lam (bên phải)
    expect(c.e.body.y).toBeGreaterThan(start.y + 100); // xuống dưới
    expect(lowest).toBeLessThanOrEqual(FLOOR_Y + 1e-6);
    expect(steps).toBeGreaterThan(3);
    c.e.step(DT, px, player(px));
    expect(c.e.hitbox).toBeNull();
    expect(c.b.phaseName).toBe('retreat');
  });

  it('F4B-TC-05 cú lao thứ hai có swingId khác', () => {
    const c = crow();
    const px = HOME.x + 300;
    until(c, 'dive', px);
    c.e.step(DT, px, player(px));
    const first = c.e.hitbox!;
    until(c, 'retreat', px);
    until(c, 'hover', px);
    run(c, ticks(P.cooldownS) + 2, px);
    until(c, 'dive', px);
    c.e.step(DT, px, player(px));
    expect(c.e.hitbox!.info.swingId).not.toBe(first.info.swingId);
  });

  it('F4B-TC-06 retreat: không hitbox, về quỹ đạo, chờ cooldown mới báo hiệu lại', () => {
    const c = crow();
    const px = HOME.x + 300;
    until(c, 'retreat', px);
    c.e.step(DT, px, player(px));
    let n = 1;
    while (c.b.phaseName === 'retreat') {
      expect(c.e.hitbox).toBeNull();
      c.e.step(DT, px, player(px));
      n += 1;
      expect(n).toBeLessThan(600);
    }
    expect(c.b.phaseName).toBe('hover');
    // Cooldown chưa hết: vẫn hover nếu thời gian từ lúc bắt đầu retreat chưa tới cooldownS
    const sinceRetreat = n * DT;
    if (sinceRetreat < P.cooldownS) {
      c.e.step(DT, px, player(px));
      expect(c.b.phaseName).toBe('hover');
      run(c, ticks(P.cooldownS - sinceRetreat) + 3, px);
      expect(c.b.phaseName).toBe('telegraph');
    }
  });
});

describe('CrowBehavior đàn và choáng (F4b T2)', () => {
  it('F4B-TC-07 đàn 3 quạ: không bao giờ hai con báo hiệu/lao cùng lúc, nhưng nhiều con lần lượt lao', () => {
    const f = new Flock();
    const cs = [crow('a', f, 1000), crow('b', f, 1100), crow('c', f, 1200)];
    const px = 1100;
    const dived = new Set<string>();
    for (let i = 0; i < ticks(40); i++) {
      for (const c of cs) c.e.step(DT, px, player(px));
      const active = cs.filter((c) => c.b.phaseName === 'telegraph' || c.b.phaseName === 'dive');
      expect(active.length).toBeLessThanOrEqual(1);
      for (const c of active) if (c.b.phaseName === 'dive') dived.add(c.e.id);
    }
    expect(dived.size).toBeGreaterThanOrEqual(2);
  });

  it('F4B-TC-08 stagger giữa báo hiệu: hủy, trả token, vào retreat sau choáng', () => {
    const f = new Flock();
    const a = crow('a', f);
    const px = HOME.x + 200;
    run(a, 5, px);
    expect(a.b.phaseName).toBe('telegraph');
    a.e.stagger();
    expect(f.tryAcquire('other')).toBe(true);
    expect(a.b.phaseName).toBe('retreat');
    expect(a.e.hitbox).toBeNull();
    run(a, ticks(DATA.staggerS) + ticks(5), px);
    expect(['retreat', 'hover']).toContain(a.b.phaseName);
  });

  it('F4B-TC-08 stagger giữa lao: ngắt cú lao, không còn hitbox', () => {
    const a = crow();
    const px = HOME.x + 300;
    until(a, 'dive', px);
    run(a, 3, px);
    expect(a.e.hitbox).not.toBeNull();
    a.e.stagger();
    expect(a.e.hitbox).toBeNull();
    run(a, 3, px);
    expect(a.e.hitbox).toBeNull();
  });

  it('F4B-TC-08 bị hạ khi đang giữ token thì trả token', () => {
    const f = new Flock();
    const a = crow('a', f);
    const px = HOME.x + 200;
    run(a, 5, px);
    expect(f.tryAcquire('other')).toBe(false);
    a.e.takeHit({ ...hit(), damage: DATA.maxHealth }, 1);
    expect(a.e.stateName).toBe('dozing');
    expect(f.tryAcquire('other')).toBe(true);
  });
});
