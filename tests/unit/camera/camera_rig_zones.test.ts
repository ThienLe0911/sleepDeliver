import { describe, expect, it } from 'vitest';
import { CameraZones } from '../../../src/camera/camera_zones';
import { BODY_H, CAM, DT, focus, makeRig, zone } from './fixtures';

const CONVERGE_FACTOR = 6;
const TALL = { x: 0, y: 0, w: 5760, h: 3000 };
const TARGET_Y = 1000 - BODY_H / 2;

describe('nhìn trước (T3)', () => {
  it('F1B-TC-04 quay phải, đứng yên đủ lâu: x ≈ Lam + lookAhead', () => {
    const rig = makeRig({ start: { x: 2000, y: TARGET_Y } });
    for (let i = 0; i < 400; i++) rig.step(DT, focus(2000, 1000, 1));
    expect(Math.abs(rig.x - (2000 + CAM.lookAheadPx))).toBeLessThanOrEqual(1);
  });
  it('F1B-TC-05 đổi hướng: chuyển dần, không nhảy ở tick đầu', () => {
    const rig = makeRig({ start: { x: 2000, y: TARGET_Y } });
    for (let i = 0; i < 400; i++) rig.step(DT, focus(2000, 1000, 1));
    const before = rig.x;
    rig.step(DT, focus(2000, 1000, -1));
    expect(Math.abs(rig.x - before)).toBeLessThan(CAM.lookAheadPx * 0.1);
    const ticks = Math.ceil((CONVERGE_FACTOR * CAM.lookAheadSmoothTimeS) / DT);
    for (let i = 0; i < ticks; i++) rig.step(DT, focus(2000, 1000, -1));
    expect(Math.abs(rig.x - (2000 - CAM.lookAheadPx))).toBeLessThanOrEqual(1);
  });
  it('F1B-TC-06 verticalOffsetPx áp dụng đúng theo trục dọc, đổi dấu thì đổi phía', () => {
    const run = (offset: number): number => {
      const rig = makeRig({
        tuning: { verticalOffsetPx: offset },
        bounds: TALL,
        start: { x: 2000, y: 1500 },
      });
      for (let i = 0; i < 400; i++) rig.step(DT, focus(2000, 2000, 1));
      return rig.y;
    };
    const base = 2000 - BODY_H / 2;
    expect(Math.abs(run(-80) - (base - 80))).toBeLessThanOrEqual(1);
    expect(Math.abs(run(60) - (base + 60))).toBeLessThanOrEqual(1);
  });
});

describe('CameraZones (T3)', () => {
  it('F1B-TC-15 vùng nhỏ nhất thắng; bằng nhau thì vùng khai báo sau', () => {
    const big = zone('big', { x: 0, y: 0, w: 1000, h: 1000 });
    const small = zone('small', { x: 400, y: 400, w: 100, h: 100 });
    const twin = zone('twin', { x: 400, y: 400, w: 100, h: 100 });
    const zs = new CameraZones([big, small]);
    expect(zs.at({ x: 450, y: 450 })?.id).toBe('small');
    expect(zs.at({ x: 100, y: 100 })?.id).toBe('big');
    expect(zs.at({ x: 2000, y: 100 })).toBeNull();
    expect(new CameraZones([small, twin]).at({ x: 450, y: 450 })?.id).toBe('twin');
    expect(new CameraZones([big, small]).at({ x: 450, y: 450 })?.id).toBe('small');
    expect(new CameraZones([small, big]).at({ x: 450, y: 450 })?.id).toBe('small');
  });
});

describe('zoom và bounds theo vùng (T3)', () => {
  const ZOOM = 1.25;
  const cave = zone('cave', { x: 2000, y: 0, w: 1500, h: 1080 }, { zoom: ZOOM });
  it('F1B-TC-13 vào vùng: zoom hội tụ, không vượt đích', () => {
    const rig = makeRig({ zones: [cave], start: { x: 2500, y: TARGET_Y } });
    const ticks = Math.ceil((CONVERGE_FACTOR * CAM.zoomSmoothTimeS) / DT);
    for (let i = 0; i < ticks; i++) {
      rig.step(DT, focus(2500));
      expect(rig.zoom).toBeLessThanOrEqual(ZOOM + 1e-9);
    }
    expect(Math.abs(rig.zoom - ZOOM)).toBeLessThan(0.001);
    expect(rig.activeZone?.id).toBe('cave');
  });
  it('F1B-TC-14 rời vùng: zoom về defaultZoom', () => {
    const rig = makeRig({ zones: [cave], start: { x: 2500, y: TARGET_Y } });
    for (let i = 0; i < 400; i++) rig.step(DT, focus(2500));
    const ticks = Math.ceil((CONVERGE_FACTOR * CAM.zoomSmoothTimeS) / DT);
    for (let i = 0; i < ticks; i++) rig.step(DT, focus(1000));
    expect(Math.abs(rig.zoom - CAM.defaultZoom)).toBeLessThan(0.001);
    expect(rig.activeZone).toBeNull();
  });
  it('F1B-TC-16 bounds riêng của vùng: khung nhìn luôn trong bounds ở mọi tick', () => {
    const bounds = { x: 2200, y: 300, w: 1200, h: 780 };
    const z = zone('cave', { x: 2000, y: 0, w: 1500, h: 1080 }, { zoom: ZOOM, bounds });
    const rig = makeRig({ zones: [z], start: { x: 1500, y: TARGET_Y } });
    const path = [1500, 2100, 2600, 3300, 3700, 2600, 1800];
    for (const x of path) {
      for (let i = 0; i < 120; i++) {
        rig.step(DT, focus(x));
        const b = rig.activeZone?.bounds ?? { x: 0, y: 0, w: 5760, h: 1080 };
        const v = rig.view();
        if (v.w <= b.w) {
          expect(v.x).toBeGreaterThanOrEqual(b.x - 1e-6);
          expect(v.x + v.w).toBeLessThanOrEqual(b.x + b.w + 1e-6);
        } else {
          expect(v.x).toBeGreaterThanOrEqual(-1e-6);
          expect(v.x + v.w).toBeLessThanOrEqual(5760 + 1e-6);
        }
        if (v.h <= b.h) {
          expect(v.y).toBeGreaterThanOrEqual(b.y - 1e-6);
          expect(v.y + v.h).toBeLessThanOrEqual(b.y + b.h + 1e-6);
        } else {
          // bounds nhỏ hơn khung nhìn: đặt giữa, nhưng phòng là giới hạn ngoài cứng
          expect(v.y).toBeGreaterThanOrEqual(-1e-6);
          expect(v.y + v.h).toBeLessThanOrEqual(1080 + 1e-6);
        }
      }
    }
  });
});
