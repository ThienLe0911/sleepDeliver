import { describe, expect, it } from 'vitest';
import { PauseController } from '../../../src/hud/pause_controller';

const TICK = 1 / 60;
const FRAME = 1 / 60;

describe('PauseController (F9 T3)', () => {
  it('F9-TC-04 bật rồi tắt; đang khóa input thì không bật được nhưng vẫn tắt được', () => {
    const p = new PauseController(TICK, 5);
    expect(p.toggle(true)).toBe(false);
    expect(p.paused).toBe(false);
    expect(p.toggle(false)).toBe(true);
    expect(p.toggle(true)).toBe(false);
    expect(p.toggle(false)).toBe(true);
    p.resume();
    expect(p.paused).toBe(false);
  });

  const run = (p: PauseController, frames: number): number => {
    let ticks = 0;
    for (let i = 0; i < frames; i++) {
      p.feed(FRAME);
      while (p.takeTick()) ticks += 1;
    }
    return ticks;
  };

  it('F9-TC-05 dừng 120 khung: không có tick; tiếp thì chạy đúng số tick, không tua nhanh', () => {
    const p = new PauseController(TICK, 5);
    expect(run(p, 60)).toBeGreaterThanOrEqual(59);
    p.toggle(false);
    expect(run(p, 120)).toBe(0);
    p.toggle(false);
    const after = run(p, 60);
    expect(after).toBeGreaterThanOrEqual(59);
    expect(after).toBeLessThanOrEqual(60);
  });

  it('F9-TC-05 khung chậm bị kẹp bởi maxStepsPerFrame', () => {
    const p = new PauseController(TICK, 5);
    p.feed(10);
    let n = 0;
    while (p.takeTick()) n += 1;
    expect(n).toBe(5);
  });
});
