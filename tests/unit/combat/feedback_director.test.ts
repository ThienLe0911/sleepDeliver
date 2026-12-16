import { describe, expect, it } from 'vitest';
import { EventBus } from '../../../src/autoload/event_bus';
import { FeedbackDirector } from '../../../src/combat/feedback_director';

const DT = 1 / 60;

function frozenTicks(fd: FeedbackDirector, max = 60): number {
  let n = 0;
  while (n < max && !fd.step(DT)) n++;
  return n;
}

describe('FeedbackDirector (hit-stop)', () => {
  it('F3A-TC-16 hitStop 0,05 s đóng băng đúng 3 tick rồi chạy tiếp', () => {
    const fd = new FeedbackDirector(new EventBus());
    expect(fd.step(DT)).toBe(true);
    fd.hitStop(0.05);
    expect(frozenTicks(fd)).toBe(3);
    expect(fd.step(DT)).toBe(true);
    expect(fd.step(DT)).toBe(true);
  });

  it('F3A-TC-16 hit-stop 0,09 s (đòn 3) đóng băng 5 tick', () => {
    const fd = new FeedbackDirector(new EventBus());
    fd.hitStop(0.09);
    expect(frozenTicks(fd)).toBe(5);
  });

  it('F3A-TC-17 hai đòn liên tiếp lấy max, không cộng dồn', () => {
    const fd = new FeedbackDirector(new EventBus());
    fd.hitStop(0.09);
    fd.step(DT); // còn ~0,073
    fd.hitStop(0.05); // ngắn hơn phần còn lại: không đổi
    expect(frozenTicks(fd)).toBe(4);
    fd.hitStop(0.05);
    fd.step(DT);
    fd.hitStop(0.09); // dài hơn phần còn lại: lấy 0,09
    expect(frozenTicks(fd)).toBe(5);
  });

  it('hitStop âm hoặc 0 không làm gì', () => {
    const fd = new FeedbackDirector(new EventBus());
    fd.hitStop(0);
    fd.hitStop(-1);
    expect(fd.step(DT)).toBe(true);
  });

  it('onHit đặt hit-stop và phát cameraShakeRequested', () => {
    const bus = new EventBus();
    const shakes: [number, number][] = [];
    bus.on('cameraShakeRequested', (s, d) => shakes.push([s, d]));
    const fd = new FeedbackDirector(bus);
    fd.onHit(0.05, 3, 0.18);
    expect(shakes).toEqual([[3, 0.18]]);
    expect(frozenTicks(fd)).toBe(3);
  });

  it('onHit với shakeStrength 0 không phát rung', () => {
    const bus = new EventBus();
    let n = 0;
    bus.on('cameraShakeRequested', () => n++);
    new FeedbackDirector(bus).onHit(0.05, 0, 0.18);
    expect(n).toBe(0);
  });
});
