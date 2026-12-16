import { describe, expect, it } from 'vitest';
import { COMBAT, DT, FLOOR_Y, rig, settle, type Rig } from './fixtures';

const L = COMBAT.lantern;
const ticks = (s: number): number => Math.round(s / DT);
const STARTUP = ticks(L.startupS);
const ACTIVE = ticks(L.activeS);
const TOTAL = ticks(L.startupS + L.activeS + L.recoveryS);

function start(): Rig {
  const r = rig({ combat: true, x: 500 });
  settle(r);
  return r;
}

function cast(r: Rig): void {
  r.press('KeyL');
  r.step();
  r.release('KeyL');
}

describe('lantern_cast (F3c T2)', () => {
  it('F3C-TC-03 bấm L đủ dầu: vào lantern_cast, trừ castCost, đứng yên, rồi về idle đúng thời lượng', () => {
    const r = start();
    cast(r);
    expect(r.p.stateName).toBe('lantern_cast');
    expect(r.p.oil!.current).toBe(L.maxOil - L.castCost);
    r.step(TOTAL - 3);
    expect(r.p.stateName).toBe('lantern_cast');
    expect(r.p.vx).toBe(0);
    r.step(4);
    expect(r.p.stateName).toBe('idle');
    expect(r.p.oil!.current).toBe(L.maxOil - L.castCost);
  });

  it('F3C-TC-04 thiếu dầu thì không vào, dầu không đổi', () => {
    const r = start();
    r.p.oil!.current = L.castCost - 1;
    cast(r);
    expect(r.p.stateName).toBe('idle');
    expect(r.p.oil!.current).toBe(L.castCost - 1);
  });

  it('F3C-TC-04 trên không không cast', () => {
    const r = rig({ combat: true, x: 500, y: FLOOR_Y - 300 });
    cast(r);
    expect(r.p.stateName).not.toBe('lantern_cast');
    expect(r.p.oil!.current).toBe(L.maxOil);
  });

  it('F3C-TC-04 đang cast bấm L lần nữa không trừ thêm dầu', () => {
    const r = start();
    cast(r);
    r.step(5);
    cast(r);
    expect(r.p.oil!.current).toBe(L.maxOil - L.castCost);
  });

  it('F3C-TC-05 hitbox chỉ sống trong active, phía trước đúng tầm, không parry được, không nạp dầu', () => {
    const r = start();
    cast(r); // tick 1 của state
    for (let i = 2; i <= TOTAL; i++) {
      r.step();
      const live = r.p.activeHitbox !== null;
      // sau tick thứ i: thời gian trước tick = (i - 1) * DT
      const expected = i - 1 >= STARTUP && i - 1 < STARTUP + ACTIVE;
      expect(live, `tick ${i}`).toBe(expected);
    }
    const r2 = start();
    cast(r2);
    r2.step(STARTUP);
    const hb = r2.p.activeHitbox!;
    expect(hb.info.parryable).toBe(false);
    expect(hb.info.grantsOil).toBe(false);
    expect(hb.info.damage).toBe(L.damage);
    expect(hb.rect.w).toBe(L.reachPx);
    expect(hb.rect.x).toBeGreaterThanOrEqual(r2.p.body.x);
  });

  it('F3C-TC-06 hồi sinh đưa dầu về đầy', () => {
    const r = start();
    r.p.oil!.current = 0;
    r.p.respawn();
    expect(r.p.oil!.current).toBe(L.maxOil);
  });
});
