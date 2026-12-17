import { describe, expect, it } from 'vitest';
import { CompanionBo } from '../../../src/companion/companion_bo';
import type { CompanionTuning } from '../../../src/data_types/companion_tuning';
import { shouldHideHud } from '../../../src/hud/hud_model';
import { CAM, DT, focus, makeRig } from '../camera/fixtures';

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
const LAP = { dx: 20, dy: -60 };
const SIT_ZOOM = 0.7;

describe('camera kéo xa khi ngồi (F5B T4)', () => {
  it('F5B-TC-08 zoomOverride kéo zoom tới sitZoom rồi trả lại khi bỏ', () => {
    const rig = makeRig({});
    for (let i = 0; i < 120; i++) rig.step(DT, focus(2000));
    expect(rig.zoom).toBeCloseTo(CAM.defaultZoom, 3);
    rig.zoomOverride = SIT_ZOOM;
    for (let i = 0; i < 300; i++) rig.step(DT, focus(2000));
    expect(rig.zoom).toBeCloseTo(SIT_ZOOM, 2);
    rig.zoomOverride = null;
    for (let i = 0; i < 300; i++) rig.step(DT, focus(2000));
    expect(rig.zoom).toBeCloseTo(CAM.defaultZoom, 2);
  });
});

describe('HUD khi ngồi (F5B T4)', () => {
  it('F5B-TC-08 ẩn khi ngồi/ngủ gật hoặc cú máy điện ảnh; hiện khi không', () => {
    expect(shouldHideHud({ sitting: true, cinematic: false })).toBe(true);
    expect(shouldHideHud({ sitting: false, cinematic: true })).toBe(true);
    expect(shouldHideHud({ sitting: false, cinematic: false })).toBe(false);
  });
});

describe('Bơ cuộn trên đùi (F5B T4)', () => {
  it('F5B-TC-09 curl: Bơ bay tới đùi theo hướng mặt, đứng yên; bỏ curl thì bay lại chỗ theo sau', () => {
    const lam = { x: 1000, y: 1000, facing: 1 as const };
    const bo = new CompanionBo(BO, { x: 800, y: 700 });
    for (let i = 0; i < 300; i++) bo.step(DT, lam);
    expect(bo.x).toBeCloseTo(1000 - 70, 0);
    bo.curl(LAP);
    expect(bo.curled).toBe(true);
    for (let i = 0; i < 400; i++) bo.step(DT, lam);
    expect(Math.abs(bo.x - (1000 + LAP.dx))).toBeLessThan(1);
    expect(Math.abs(bo.y - (1000 + LAP.dy))).toBeLessThanOrEqual(BO.bobAmplitudePx + 1);
    bo.curl(null);
    for (let i = 0; i < 400; i++) bo.step(DT, lam);
    expect(bo.curled).toBe(false);
    expect(Math.abs(bo.x - (1000 - 70))).toBeLessThan(1);
  });

  it('F5B-TC-09 hướng mặt trái đặt Bơ bên trái', () => {
    const lam = { x: 1000, y: 1000, facing: -1 as const };
    const bo = new CompanionBo(BO, { x: 1000, y: 800 });
    bo.curl(LAP);
    for (let i = 0; i < 400; i++) bo.step(DT, lam);
    expect(Math.abs(bo.x - (1000 - LAP.dx))).toBeLessThan(1);
  });
});
