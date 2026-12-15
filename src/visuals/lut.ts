const SIZE = 16;
const WIDTH = SIZE * SIZE;
const MAX = SIZE - 1;
const CHANNELS = 4;
const GREEN = 1;
const BLUE = 2;
const ALPHA = 3;
const BYTE_MAX = 255;

/** LUT dạng dải 256×16 (16 lát 16×16 theo chiều ngang, lát = kênh lam), RGBA 8 bit. */
export interface Lut {
  data: Uint8Array | Uint8ClampedArray;
}

export type Rgb = [number, number, number];

export function identityLut(): Lut {
  const data = new Uint8Array(WIDTH * SIZE * CHANNELS);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const i = (y * WIDTH + x) * CHANNELS;
      data[i] = Math.round(((x % SIZE) / MAX) * BYTE_MAX);
      data[i + GREEN] = Math.round((y / MAX) * BYTE_MAX);
      data[i + BLUE] = Math.round((Math.floor(x / SIZE) / MAX) * BYTE_MAX);
      data[i + ALPHA] = BYTE_MAX;
    }
  }
  return { data };
}

function texel(lut: Lut, r: number, g: number, b: number): Rgb {
  const i = (g * WIDTH + b * SIZE + r) * CHANNELS;
  return [lut.data[i]!, lut.data[i + GREEN]!, lut.data[i + BLUE]!];
}

/**
 * Hàm tham chiếu CPU cho shader LUT (FR2): nội suy ba tuyến tính giữa các điểm lưới.
 * `rgb` là màu 0..255; kết quả cũng 0..255 (đã làm tròn).
 */
export function applyLut(rgb: Rgb, lut: Lut): Rgb {
  const [fr, fg, fb] = rgb.map((v) => (Math.min(BYTE_MAX, Math.max(0, v)) / BYTE_MAX) * MAX) as Rgb;
  const [r0, g0, b0] = [Math.floor(fr), Math.floor(fg), Math.floor(fb)];
  const [r1, g1, b1] = [Math.min(MAX, r0 + 1), Math.min(MAX, g0 + 1), Math.min(MAX, b0 + 1)];
  const [tr, tg, tb] = [fr - r0, fg - g0, fb - b0];
  const out: Rgb = [0, 0, 0];
  for (const [r, wr] of [
    [r0, 1 - tr],
    [r1, tr],
  ] as const) {
    for (const [g, wg] of [
      [g0, 1 - tg],
      [g1, tg],
    ] as const) {
      for (const [b, wb] of [
        [b0, 1 - tb],
        [b1, tb],
      ] as const) {
        const t = texel(lut, r, g, b);
        const w = wr * wg * wb;
        for (let c = 0; c < out.length; c++) out[c]! += t[c]! * w;
      }
    }
  }
  return out.map((v) => Math.round(v)) as Rgb;
}

/** Trộn hai LUT tuyến tính theo `t`, kẹp trong [0, 1] (BR4). */
export function blendLut(a: Lut, b: Lut, t: number): Lut {
  const k = Math.min(1, Math.max(0, t));
  const data = new Uint8Array(a.data.length);
  for (let i = 0; i < data.length; i++) data[i] = Math.round(a.data[i]! * (1 - k) + b.data[i]! * k);
  return { data };
}
