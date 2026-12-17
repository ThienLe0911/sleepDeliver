import { describe, expect, it } from 'vitest';
import { CompanionBo } from '../../../src/companion/companion_bo';
import type { CompanionTuning } from '../../../src/data_types/companion_tuning';

const DT = 1 / 60;
const BO: CompanionTuning = {
  followSmoothTimeS: 0.5,
  followOffsetX: 70,
  followOffsetY: -190,
  bobAmplitudePx: 12,
  bobPeriodS: 2.4,
  maxDistancePx: 400,
  radiusPx: 14,
  glowRangePx: 520,
  glowRiseS: 0.8,
};
const PERIOD_TICKS = Math.round(BO.bobPeriodS / DT);

const lam = (x: number, facing: -1 | 1 = 1) => ({ x, y: 1000, facing });

describe('CompanionBo (T5)', () => {
  it('F1B-TC-23 Lam đứng yên: Bơ quanh Lam + (−70, −190) ± biên độ, nhấp nhô đúng chu kỳ', () => {
    const bo = new CompanionBo(BO, { x: 0, y: 0 });
    for (let i = 0; i < 300; i++) bo.step(DT, lam(1000));
    const ys: number[] = [];
    for (let i = 0; i < PERIOD_TICKS * 2; i++) {
      bo.step(DT, lam(1000));
      ys.push(bo.y);
      expect(Math.abs(bo.x - (1000 - 70))).toBeLessThan(1);
      expect(Math.abs(bo.y - (1000 - 190))).toBeLessThanOrEqual(BO.bobAmplitudePx + 1);
    }
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(BO.bobAmplitudePx * 1.8);
    for (let i = 0; i < PERIOD_TICKS; i++)
      expect(Math.abs(ys[i]! - ys[i + PERIOD_TICKS]!)).toBeLessThan(0.5);
  });

  it('F1B-TC-24 Lam quay trái: Bơ chuyển sang bên đối diện dần, không nhảy', () => {
    const bo = new CompanionBo(BO, { x: 0, y: 0 });
    for (let i = 0; i < 300; i++) bo.step(DT, lam(1000, 1));
    const before = bo.x;
    bo.step(DT, lam(1000, -1));
    expect(Math.abs(bo.x - before)).toBeLessThan(BO.followOffsetX * 0.2);
    for (let i = 0; i < 300; i++) bo.step(DT, lam(1000, -1));
    expect(Math.abs(bo.x - (1000 + 70))).toBeLessThan(1);
  });

  it('F1B-TC-25 Lam bị dịch tức thời 2000 px: khoảng cách không vượt maxDistancePx', () => {
    const bo = new CompanionBo(BO, { x: 0, y: 810 });
    bo.step(DT, lam(2000));
    const spring = Math.hypot(bo.x - 2000, bo.y - bo.bobOffsetPx() - 1000);
    expect(spring).toBeLessThanOrEqual(BO.maxDistancePx + 1e-6);
    let x = 0;
    for (let i = 0; i < 600; i++) {
      x += 600 * DT;
      bo.step(DT, lam(x));
      expect(Math.hypot(bo.x - x, bo.y - bo.bobOffsetPx() - 1000)).toBeLessThanOrEqual(
        BO.maxDistancePx + 1e-6,
      );
    }
  });

  it('F1B-TC-26 xuyên khối đặc: Lam sát tường, Bơ ở sau tường', () => {
    const wallX = 1000;
    const bo = new CompanionBo(BO, { x: wallX + 50, y: 810 });
    for (let i = 0; i < 300; i++) bo.step(DT, lam(wallX - 20, 1));
    expect(bo.x).toBeLessThan(wallX);
    const behind = new CompanionBo(BO, { x: wallX - 50, y: 810 });
    for (let i = 0; i < 300; i++) behind.step(DT, lam(wallX + 20, -1));
    expect(behind.x).toBeGreaterThan(wallX);
  });
});

describe('Bơ phát sáng (F8 T4)', () => {
  it('F8-TC-07 sáng dần tới 1 trong glowRiseS khi có thư gần, tắt dần khi không', () => {
    const bo = new CompanionBo(BO, { x: 0, y: 0 });
    const focus = { x: 0, y: 0, facing: 1 as const };
    expect(bo.glow).toBe(0);
    bo.setGlowTarget(1);
    const half = Math.round(BO.glowRiseS / 2 / (1 / 60));
    for (let i = 0; i < half; i++) bo.step(1 / 60, focus);
    expect(bo.glow).toBeGreaterThan(0.4);
    expect(bo.glow).toBeLessThan(0.6);
    for (let i = 0; i < half * 3; i++) bo.step(1 / 60, focus);
    expect(bo.glow).toBe(1);
    bo.setGlowTarget(0);
    for (let i = 0; i < half * 4; i++) bo.step(1 / 60, focus);
    expect(bo.glow).toBe(0);
  });
});
