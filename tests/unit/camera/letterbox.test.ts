import { describe, expect, it } from 'vitest';
import { EventBus } from '../../../src/autoload/event_bus';
import { CameraZones } from '../../../src/camera/camera_zones';
import { Letterbox, LetterboxZoneWatcher } from '../../../src/camera/letterbox';
import { CAM, DT, focus, makeRig, zone } from './fixtures';

const DURATION_TICKS = Math.round(CAM.letterboxDurationS / DT);

describe('Letterbox (T4)', () => {
  it('F1B-TC-17 tăng tuyến tính 0→1 trong letterboxDurationS (±1 tick), đơn điệu, dừng ở 1', () => {
    const l = new Letterbox(CAM);
    l.set(true);
    let prev = l.ratio;
    let reached = -1;
    for (let i = 1; i <= DURATION_TICKS * 3; i++) {
      l.step(DT);
      expect(l.ratio).toBeGreaterThanOrEqual(prev);
      expect(l.ratio).toBeLessThanOrEqual(1);
      if (reached < 0 && l.ratio >= 1) reached = i;
      prev = l.ratio;
    }
    expect(Math.abs(reached - DURATION_TICKS)).toBeLessThanOrEqual(1);
    expect(l.ratio).toBe(1);
    const half = new Letterbox(CAM);
    half.set(true);
    for (let i = 0; i < DURATION_TICKS / 2; i++) half.step(DT);
    expect(half.ratio).toBeCloseTo(0.5, 2);
  });

  it('F1B-TC-18 đảo chiều giữa chừng: quay lại từ giá trị hiện tại, không nhảy', () => {
    const l = new Letterbox(CAM);
    l.set(true);
    for (let i = 0; i < DURATION_TICKS / 2; i++) l.step(DT);
    const mid = l.ratio;
    l.set(false);
    l.step(DT);
    expect(l.ratio).toBeLessThan(mid);
    expect(mid - l.ratio).toBeLessThan(2 / DURATION_TICKS);
    for (let i = 0; i < DURATION_TICKS; i++) l.step(DT);
    expect(l.ratio).toBe(0);
  });

  it('F1B-TC-19 chiều cao thanh đen ≈ 128,57 px ở ratio 1', () => {
    const l = new Letterbox(CAM);
    l.set(true);
    for (let i = 0; i < DURATION_TICKS + 5; i++) l.step(DT);
    expect(l.barHeightPx()).toBeCloseTo((1080 - 1920 / (21 / 9)) / 2, 1);
    expect(Math.abs(l.barHeightPx() - 128.57)).toBeLessThan(0.5);
  });

  it('nghe sự kiện letterboxRequested của EventBus', () => {
    const bus = new EventBus();
    const l = new Letterbox(CAM);
    l.attach(bus);
    bus.emit('letterboxRequested', true);
    for (let i = 0; i < DURATION_TICKS + 2; i++) l.step(DT);
    expect(l.ratio).toBe(1);
  });

  it('F1B-TC-22 vào vùng letterbox rồi ra: đúng một sự kiện mỗi lần, không lặp mỗi tick', () => {
    const cinema = zone('cinema', { x: 3000, y: 0, w: 1000, h: 1080 }, { letterbox: true });
    const rig = makeRig({ zones: [cinema], start: { x: 2500, y: 460 } });
    const bus = new EventBus();
    const seen: boolean[] = [];
    bus.on('letterboxRequested', (e) => seen.push(e));
    const watcher = new LetterboxZoneWatcher(bus);
    const walk = (x: number, ticks: number): void => {
      for (let i = 0; i < ticks; i++) {
        rig.step(DT, focus(x));
        watcher.update(rig.activeZone);
      }
    };
    walk(2500, 30);
    expect(seen).toEqual([]);
    walk(3500, 120);
    expect(seen).toEqual([true]);
    walk(2500, 30);
    expect(seen).toEqual([true, false]);
    walk(3500, 5);
    expect(seen).toEqual([true, false, true]);
  });

  it('CameraZones không có vùng thì không phát gì', () => {
    const bus = new EventBus();
    let n = 0;
    bus.on('letterboxRequested', () => n++);
    const watcher = new LetterboxZoneWatcher(bus);
    for (let i = 0; i < 10; i++) watcher.update(new CameraZones([]).at({ x: 0, y: 0 }));
    expect(n).toBe(0);
  });
});
