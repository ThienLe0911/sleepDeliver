import { describe, expect, it } from 'vitest';
import { gravityPxS2, jumpSpeedPxS } from '../../../src/data_types/player_tuning';
import { DT, FLOOR_Y, TUNING, rig, settle, type Rig } from './fixtures';

const G = gravityPxS2(TUNING);
const V0 = jumpSpeedPxS(TUNING);
const MIN_HOLD_TICKS = Math.round(TUNING.jumpMinHoldS / DT);
const MAX_TICKS = 300;

/** Chạy tới khi hạ cánh, trả độ cao đỉnh (px) và số tick tới đỉnh. */
function runToLanding(r: Rig): { apex: number; apexTick: number } {
  let apex = 0;
  let apexTick = 0;
  for (let i = 1; i <= MAX_TICKS; i++) {
    r.step();
    const h = FLOOR_Y - r.p.body.y;
    if (h > apex) {
      apex = h;
      apexTick = i;
    }
    if (r.p.onFloor && i > 1) break;
  }
  return { apex, apexTick };
}

const jumpHeld = (): { apex: number; apexTick: number } => {
  const r = rig();
  settle(r);
  r.hold('Space');
  return runToLanding(r);
};

const jumpTap = (holdTicks: number): { apex: number } => {
  const r = rig();
  settle(r);
  r.hold('Space');
  r.step(holdTicks);
  r.release('Space');
  return runToLanding(r);
};

describe('nhảy cao thấp (T4)', () => {
  it('F1A-TC-06 giữ tới đỉnh thì đạt jumpApexHeightPx ±8%', () => {
    const { apex, apexTick } = jumpHeld();
    expect(apex).toBeGreaterThan(TUNING.jumpApexHeightPx * 0.92);
    expect(apex).toBeLessThan(TUNING.jumpApexHeightPx * 1.08);
    expect(Math.abs(apexTick * DT - TUNING.jumpTimeToApexS)).toBeLessThanOrEqual(2 * DT);
  });
  it('F1A-TC-07 bấm nhanh thì đỉnh thấp rõ rệt nhưng lớn hơn 0', () => {
    const full = jumpHeld().apex;
    const { apex } = jumpTap(MIN_HOLD_TICKS + 1);
    expect(apex).toBeGreaterThan(0);
    expect(apex).toBeLessThan(full * 0.75);
  });
  it('F1A-TC-08 nhả trước jumpMinHoldS thì chờ đủ rồi mới cắt, đỉnh bằng TC-07', () => {
    const a = jumpTap(1).apex;
    const b = jumpTap(MIN_HOLD_TICKS).apex;
    expect(Math.abs(a - b)).toBeLessThan(V0 * DT);
    expect(a).toBeGreaterThan(0);
  });
  it('F1A-TC-09 cắt đúng một lần; không cắt khi đã đi xuống', () => {
    const r = rig();
    settle(r);
    r.hold('Space');
    r.step(MIN_HOLD_TICKS + 1);
    r.release('Space');
    r.step();
    const afterCut = r.p.vy;
    expect(afterCut).toBeLessThan(0);
    for (let i = 0; i < 3; i++) {
      r.hold('Space');
      r.step();
      r.release('Space');
      const before = r.p.vy;
      r.step();
      expect(r.p.vy - before).toBeCloseTo(G * DT, 6);
    }
    // đã đi xuống: nhả/bấm không đổi vận tốc ngoài trọng lực
    for (let i = 0; i < MAX_TICKS && r.p.vy <= 0; i++) r.step();
    const before = r.p.vy;
    r.step();
    expect(r.p.vy - before).toBeCloseTo(G * DT * TUNING.fallGravityMultiplier, 6);
  });
  it('F1A-TC-28 bấm ở tick N thì vy < 0 ở tick N+1', () => {
    const r = rig();
    settle(r);
    r.hold('Space');
    r.step();
    expect(r.p.vy).toBeLessThan(0);
    expect(r.p.stateName).toBe('jump');
  });
  it('vận tốc nhảy ban đầu bằng -v0 cộng một tick trọng lực', () => {
    const r = rig();
    settle(r);
    r.hold('Space');
    r.step();
    expect(r.p.vy).toBeCloseTo(-V0 + G * DT, 6);
  });
});
