import { describe, expect, it } from 'vitest';
import { BODY_H, CAM, DT, focus, makeRig, ROOM } from './fixtures';

const CONVERGE_FACTOR = 6;
const NO_BIAS = { lookAheadPx: 0, verticalOffsetPx: 0 };
const TARGET_Y = 1000 - BODY_H / 2;

describe('CameraRig đi theo Lam (T2)', () => {
  it('F1B-TC-01 hội tụ trong 6×smoothTime, không vượt đích quá 1 px', () => {
    const rig = makeRig({ tuning: NO_BIAS, start: { x: 960, y: TARGET_Y } });
    const f = focus(2000);
    const ticks = Math.ceil((CONVERGE_FACTOR * CAM.followSmoothTimeS) / DT);
    for (let i = 0; i < ticks; i++) {
      rig.step(DT, f);
      expect(rig.x).toBeLessThanOrEqual(2000 + 1);
    }
    expect(Math.abs(rig.x - 2000)).toBeLessThanOrEqual(1);
  });

  it('F1B-TC-02 vận tốc không đổi dấu, tăng rồi giảm, không giật cục', () => {
    const rig = makeRig({ tuning: NO_BIAS, start: { x: 960, y: TARGET_Y } });
    const f = focus(2400);
    const dx: number[] = [];
    let prev = rig.x;
    for (let i = 0; i < 240; i++) {
      rig.step(DT, f);
      dx.push(rig.x - prev);
      prev = rig.x;
    }
    expect(dx.every((d) => d >= 0)).toBe(true);
    const peak = Math.max(...dx);
    const peakAt = dx.indexOf(peak);
    for (let i = 1; i <= peakAt; i++) expect(dx[i]!).toBeGreaterThanOrEqual(dx[i - 1]! - 1e-9);
    for (let i = peakAt + 1; i < dx.length; i++)
      expect(dx[i]!).toBeLessThanOrEqual(dx[i - 1]! + 1e-9);
    const JERK_LIMIT = 0.3;
    for (let i = 1; i < dx.length; i++) {
      expect(Math.abs(dx[i]! - dx[i - 1]!)).toBeLessThanOrEqual(peak * JERK_LIMIT);
    }
  });

  it('F1B-TC-03 Lam chạy đều: camera đuổi, độ trễ ổn định ≈ v×smoothTime', () => {
    const rig = makeRig({ tuning: NO_BIAS, start: { x: 960, y: TARGET_Y } });
    const speed = 380;
    let x = 960;
    for (let i = 0; i < 300; i++) {
      x += speed * DT;
      rig.step(DT, focus(x));
    }
    const lag1 = x - rig.x;
    for (let i = 0; i < 60; i++) {
      x += speed * DT;
      rig.step(DT, focus(x));
    }
    const lag2 = x - rig.x;
    const expected = speed * CAM.followSmoothTimeS;
    expect(Math.abs(lag1 - expected)).toBeLessThan(expected * 0.1);
    expect(Math.abs(lag2 - lag1)).toBeLessThan(1);
  });

  it('F1B-TC-10 khung nhìn luôn trong phòng, kể cả sát bốn mép', () => {
    const spots: [number, number][] = [
      [0, 1000],
      [5760, 1000],
      [0, 0],
      [5760, 1080],
      [100, 20],
    ];
    for (const [x, y] of spots) {
      const rig = makeRig({ start: { x: 2880, y: 540 } });
      for (let i = 0; i < 400; i++) {
        rig.step(DT, focus(x, y, x === 0 ? -1 : 1));
        const v = rig.view();
        expect(v.x).toBeGreaterThanOrEqual(ROOM.x - 1e-6);
        expect(v.y).toBeGreaterThanOrEqual(ROOM.y - 1e-6);
        expect(v.x + v.w).toBeLessThanOrEqual(ROOM.x + ROOM.w + 1e-6);
        expect(v.y + v.h).toBeLessThanOrEqual(ROOM.y + ROOM.h + 1e-6);
      }
    }
  });

  it('F1B-TC-11 bounds nhỏ hơn khung nhìn thì tâm đặt giữa', () => {
    const bounds = { x: 1000, y: 0, w: 1500, h: 1080 };
    const rig = makeRig({ bounds, start: { x: 0, y: 540 } });
    for (let i = 0; i < 200; i++) {
      rig.step(DT, focus(1200));
      expect(rig.x).toBe(1000 + 750);
    }
  });

  it('F1B-TC-12 không cần input: dựng và chạy chỉ với vị trí Lam', () => {
    const rig = makeRig();
    expect(() => rig.step(DT, focus(500))).not.toThrow();
  });
});
