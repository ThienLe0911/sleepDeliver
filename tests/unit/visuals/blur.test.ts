import { describe, expect, it } from 'vitest';
import { boxBlurRgba } from '../../../src/visuals/blur';

const W = 16;
const H = 8;
const make = (
  fill: (x: number, y: number) => [number, number, number, number],
): Uint8ClampedArray => {
  const d = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) d.set(fill(x, y), (y * W + x) * 4);
  }
  return d;
};
const px = (d: Uint8ClampedArray, x: number, y: number): number[] =>
  Array.from(d.slice((y * W + x) * 4, (y * W + x) * 4 + 4));

describe('F2A-TC-26 làm mờ hộp có bọc ngang (DOF giả bằng texture đã mờ)', () => {
  it('bán kính 0 hoặc 0 lượt: giữ nguyên', () => {
    const src = make((x) => [x * 10, 0, 0, 255]);
    expect(Array.from(boxBlurRgba(src, W, H, 0, 3))).toEqual(Array.from(src));
    expect(Array.from(boxBlurRgba(src, W, H, 2, 0))).toEqual(Array.from(src));
  });
  it('ảnh phẳng không đổi', () => {
    const src = make(() => [90, 120, 150, 255]);
    const out = boxBlurRgba(src, W, H, 3, 3);
    for (let i = 0; i < out.length; i++) expect(Math.abs(out[i]! - src[i]!)).toBeLessThanOrEqual(1);
  });
  it('xung đơn lan ra và đỉnh thấp hơn', () => {
    const src = make((x, y) => (x === 8 && y === 4 ? [255, 255, 255, 255] : [0, 0, 0, 255]));
    const out = boxBlurRgba(src, W, H, 2, 2);
    expect(px(out, 8, 4)[0]!).toBeLessThan(255);
    expect(px(out, 9, 4)[0]!).toBeGreaterThan(0);
    expect(px(out, 8, 5)[0]!).toBeGreaterThan(0);
  });
  it('bọc ngang để lặp ô không lộ đường nối: xung ở x = 0 lan sang x = W−1', () => {
    const src = make((x, y) => (x === 0 && y === 4 ? [255, 255, 255, 255] : [0, 0, 0, 255]));
    const out = boxBlurRgba(src, W, H, 2, 1);
    expect(px(out, W - 1, 4)[0]!).toBeGreaterThan(0);
  });
  it('không bọc dọc: xung ở hàng 0 không lan xuống hàng cuối', () => {
    const src = make((x, y) => (x === 8 && y === 0 ? [255, 255, 255, 255] : [0, 0, 0, 255]));
    expect(px(boxBlurRgba(src, W, H, 2, 1), 8, H - 1)[0]).toBe(0);
  });
  it('vùng trong suốt không làm tối màu: đỏ đục cạnh vùng trong suốt vẫn đỏ', () => {
    const src = make((x) => (x < 8 ? [255, 0, 0, 255] : [0, 0, 0, 0]));
    const out = boxBlurRgba(src, W, H, 2, 2);
    const edge = px(out, 8, 3);
    expect(edge[3]!).toBeGreaterThan(0);
    expect(edge[3]!).toBeLessThan(255);
    expect(edge[0]!).toBeGreaterThanOrEqual(250);
    expect(edge[1]!).toBeLessThanOrEqual(2);
  });
  it('tổng độ sáng (alpha) được bảo toàn khi ảnh có bọc ngang', () => {
    const src = make((x, y) =>
      x > 4 && x < 9 && y > 2 && y < 6 ? [200, 50, 20, 255] : [0, 0, 0, 0],
    );
    const out = boxBlurRgba(src, W, H, 1, 1);
    const total = (d: Uint8ClampedArray): number =>
      d.reduce((a, v, i) => a + (i % 4 === 3 ? v : 0), 0);
    expect(Math.abs(total(out) - total(src)) / total(src)).toBeLessThan(0.01);
  });
});
