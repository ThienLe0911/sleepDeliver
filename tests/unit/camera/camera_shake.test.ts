import { describe, expect, it } from 'vitest';
import { EventBus } from '../../../src/autoload/event_bus';
import { CameraShake } from '../../../src/camera/camera_shake';

const DT = 1 / 60;
const mag = (s: CameraShake): number => Math.hypot(s.offsetX, s.offsetY);

function run(strengths: [number, number][], ticks: number): number[] {
  const bus = new EventBus();
  const s = new CameraShake(bus);
  const out: number[] = [];
  strengths.forEach(([a, b]) => bus.emit('cameraShakeRequested', a, b));
  for (let i = 0; i < ticks; i++) {
    s.step(DT);
    out.push(mag(s));
  }
  return out;
}

describe('CameraShake', () => {
  it('F3A-TC-18 biên độ ≤ strength, giảm đơn điệu về 0 sau durationS', () => {
    const m = run([[6, 0.18]], 20);
    for (const v of m) expect(v).toBeLessThanOrEqual(6 + 1e-9);
    expect(Math.max(...m)).toBeGreaterThan(3);
    for (let i = 1; i < 11; i++) expect(m[i]!).toBeLessThanOrEqual(m[i - 1]! + 1e-9);
    expect(m[11]!).toBe(0);
    expect(m[19]!).toBe(0);
  });

  it('F3A-TC-18 tất định: cùng chuỗi tick cho cùng chuỗi độ lệch', () => {
    expect(run([[6, 0.18]], 15)).toEqual(run([[6, 0.18]], 15));
  });

  it('F3A-TC-19 rung mạnh rồi yếu chồng lên: lấy cái mạnh hơn, không cộng', () => {
    const strongAlone = run([[6, 0.18]], 12);
    const both = run(
      [
        [6, 0.18],
        [2, 0.18],
      ],
      12,
    );
    expect(both).toEqual(strongAlone);
  });

  it('F3A-TC-19 rung yếu rồi mạnh: cái mạnh thay thế', () => {
    const strongAlone = run([[6, 0.18]], 12);
    const both = run(
      [
        [2, 0.18],
        [6, 0.18],
      ],
      12,
    );
    expect(both).toEqual(strongAlone);
  });

  it('rung mới mạnh hơn phần còn lại của rung cũ thì thay giữa chừng', () => {
    const bus = new EventBus();
    const s = new CameraShake(bus);
    bus.emit('cameraShakeRequested', 6, 0.18);
    for (let i = 0; i < 8; i++) s.step(DT); // còn yếu
    const before = mag(s);
    bus.emit('cameraShakeRequested', 4, 0.18);
    s.step(DT);
    expect(mag(s)).toBeGreaterThan(before);
  });

  it('strength 0 hoặc durationS 0 bị bỏ qua; detach thôi nghe', () => {
    const bus = new EventBus();
    const s = new CameraShake(bus);
    bus.emit('cameraShakeRequested', 0, 0.2);
    bus.emit('cameraShakeRequested', 5, 0);
    s.step(DT);
    expect(mag(s)).toBe(0);
    s.detach();
    bus.emit('cameraShakeRequested', 5, 0.2);
    s.step(DT);
    expect(mag(s)).toBe(0);
  });
});
