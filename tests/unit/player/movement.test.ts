import { describe, expect, it } from 'vitest';
import { gravityPxS2 } from '../../../src/data_types/player_tuning';
import { DT, FLOOR, FLOOR_Y, TUNING, rig, settle } from './fixtures';

const G = gravityPxS2(TUNING);
const ACCEL_TICKS = Math.round(TUNING.groundAccelTimeS / DT);

describe('rơi và đáp đất (T2)', () => {
  it('F1A-TC-10 trọng lực khi rơi gấp fallGravityMultiplier', () => {
    const r = rig({ y: 100 });
    r.p.vy = -100;
    r.p.onFloor = false;
    r.step();
    expect(r.p.vy - -100).toBeCloseTo(G * DT, 6);
    r.p.vy = 100;
    r.step();
    expect(r.p.vy - 100).toBeCloseTo(G * DT * TUNING.fallGravityMultiplier, 6);
  });
  it('F1A-TC-11 vận tốc rơi bị chặn và đạt tới trần', () => {
    const r = rig({ y: -5000 });
    let max = 0;
    for (let i = 0; i < 600 && !r.p.onFloor; i++) {
      r.step();
      max = Math.max(max, r.p.vy);
      expect(r.p.vy).toBeLessThanOrEqual(TUNING.maxFallSpeedPxS);
    }
    expect(max).toBe(TUNING.maxFallSpeedPxS);
  });
  it('F1A-TC-12a chạm đất không giữ phím thì idle', () => {
    const r = rig({ y: 700 });
    r.step(120);
    expect(r.p.stateName).toBe('idle');
    expect(r.p.body.y).toBe(FLOOR_Y);
  });
  it('F1A-TC-12b chạm đất đang giữ hướng thì run', () => {
    const r = rig({ y: 700 });
    r.hold('KeyD');
    r.step(120);
    expect(r.p.stateName).toBe('run');
  });
  it('F1A-TC-13 đập trần: vy = 0, state fall, không dính trần', () => {
    const ceiling = { x: -1000, y: 600, w: 2000, h: 215 };
    const r = rig({ solids: [FLOOR, ceiling] });
    settle(r);
    r.hold('Space');
    let hit = false;
    for (let i = 0; i < 40 && !hit; i++) {
      r.step();
      hit = r.p.stateName === 'fall';
    }
    expect(hit).toBe(true);
    expect(r.p.body.y - TUNING.bodyHeightPx).toBeGreaterThanOrEqual(ceiling.y + ceiling.h);
    r.step(60);
    expect(r.p.body.y).toBe(FLOOR_Y);
  });
  it('đứng yên trên sàn không rung', () => {
    const r = rig();
    settle(r);
    for (let i = 0; i < 60; i++) {
      r.step();
      expect(r.p.body.y).toBe(FLOOR_Y);
      expect(r.p.stateName).toBe('idle');
    }
  });
});

describe('chạy (T3)', () => {
  it('F1A-TC-01 tăng tốc tuyến tính tới tốc độ tối đa', () => {
    const r = rig();
    settle(r);
    r.hold('KeyD');
    r.step(ACCEL_TICKS / 2);
    expect(r.p.vx).toBeCloseTo(TUNING.runSpeedPxS / 2, 0);
    r.step(ACCEL_TICKS / 2);
    expect(r.p.vx).toBeCloseTo(TUNING.runSpeedPxS, 0);
  });
  it('F1A-TC-02 thả phím thì dừng sau decelTime và về idle', () => {
    const r = rig();
    settle(r);
    r.hold('KeyD');
    r.step(30);
    r.release('KeyD');
    const ticks = Math.ceil(TUNING.groundDecelTimeS / DT);
    r.step(ticks - 1);
    expect(r.p.vx).toBeGreaterThan(0);
    r.step(2);
    expect(r.p.vx).toBe(0);
    expect(r.p.stateName).toBe('idle');
  });
  it('F1A-TC-03 giữ cả hai hướng thì đứng yên, nhả một phím thì theo phím còn lại', () => {
    const r = rig();
    settle(r);
    r.hold('KeyA');
    r.hold('KeyD');
    r.step(20);
    expect(r.p.vx).toBe(0);
    expect(r.p.facing).toBe(1);
    r.release('KeyD');
    r.step(10);
    expect(r.p.vx).toBeLessThan(0);
    expect(r.p.facing).toBe(-1);
  });
  it('F1A-TC-04 đổi hướng khi đang trên không thì facing đổi ngay', () => {
    const r = rig({ y: 100 });
    r.step();
    expect(r.p.onFloor).toBe(false);
    r.hold('KeyD');
    r.step();
    expect(r.p.facing).toBe(1);
    r.release('KeyD');
    r.hold('KeyA');
    r.step();
    expect(r.p.facing).toBe(-1);
  });
  it('F1A-TC-05 trên không tăng tốc bằng airControlFactor × trên đất', () => {
    const ground = rig();
    settle(ground);
    ground.hold('KeyD');
    ground.step();
    const air = rig({ y: 100 });
    air.step();
    air.hold('KeyD');
    air.step();
    expect(air.p.vx / ground.p.vx).toBeCloseTo(TUNING.airControlFactor, 2);
  });
});
