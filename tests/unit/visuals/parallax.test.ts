import { describe, expect, it } from 'vitest';
import { parallaxOffset, tileXPositions } from '../../../src/visuals/parallax';

const layer = (s: number, auto = 0) => ({
  scrollScaleX: s,
  scrollScaleY: s,
  autoScrollPxPerS: auto,
});

/** Vị trí trên màn hình của một điểm gắn với lớp: vị trí thế giới trừ tâm camera. */
const screenX = (s: number, camX: number, t = 0, auto = 0): number =>
  parallaxOffset(layer(s, auto), { x: camX, y: 0 }, t).x - camX;

describe('F2A-TC-01 lớp dịch theo scrollScale', () => {
  it('scrollScale 0.5, camera dịch 400 px thì lớp dịch 200 px trên màn hình', () => {
    const shift = screenX(0.5, 400) - screenX(0.5, 0);
    expect(Math.abs(shift)).toBeCloseTo(200, 2);
    expect(shift).toBeLessThan(0); // nội dung trôi ngược chiều camera
  });
  it('trục dọc dùng scrollScaleY riêng', () => {
    const o = parallaxOffset(
      { scrollScaleX: 1, scrollScaleY: 0.25, autoScrollPxPerS: 0 },
      { x: 100, y: 400 },
      0,
    );
    expect(o.x).toBeCloseTo(0, 6);
    expect(o.y).toBeCloseTo(300, 6);
  });
});

describe('F2A-TC-02 hai biên scrollScale', () => {
  it('scrollScale 1 đứng yên so với thế giới', () => {
    expect(parallaxOffset(layer(1), { x: 0, y: 0 }, 0).x).toBeCloseTo(0, 6);
    expect(parallaxOffset(layer(1), { x: 900, y: 0 }, 0).x).toBeCloseTo(0, 6);
    expect(screenX(1, 900) - screenX(1, 0)).toBeCloseTo(-900, 6);
  });
  it('scrollScale 0 đứng yên so với màn hình', () => {
    expect(screenX(0, 900) - screenX(0, 0)).toBeCloseTo(0, 6);
  });
  it('scrollScale 1.3 (tiền cảnh) dịch nhanh hơn camera', () => {
    expect(screenX(1.3, 100) - screenX(1.3, 0)).toBeCloseTo(-130, 6);
  });
});

describe('F2A-TC-03 tự cuộn và lặp ngang', () => {
  it('autoScroll 60 px/s sau 120 tick (2 s) cộng thêm đúng 120 px', () => {
    const a = parallaxOffset(layer(0.3, 60), { x: 500, y: 0 }, 0).x;
    const b = parallaxOffset(layer(0.3, 60), { x: 500, y: 0 }, 120 / 60).x;
    expect(b - a).toBeCloseTo(120, 6);
  });
  it('lặp ngang không để lộ khoảng trống ở mọi vị trí camera và mọi offset', () => {
    const tileW = 1024;
    const viewW = 1920;
    for (let cam = -3000; cam <= 9000; cam += 137) {
      for (const offset of [0, 250.5, -777, 4096]) {
        const xs = tileXPositions(offset, tileW, cam - viewW / 2, viewW);
        const sorted = [...xs].sort((p, q) => p - q);
        expect(sorted[0]!).toBeLessThanOrEqual(cam - viewW / 2 + 1e-6);
        expect(sorted[sorted.length - 1]! + tileW).toBeGreaterThanOrEqual(cam + viewW / 2 - 1e-6);
        for (let i = 1; i < sorted.length; i++) {
          expect(sorted[i]! - sorted[i - 1]!).toBeCloseTo(tileW, 6); // liền kề, không hở
        }
        expect(xs.length).toBeLessThanOrEqual(Math.ceil(viewW / tileW) + 1);
      }
    }
  });
});
