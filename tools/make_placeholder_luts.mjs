// Sinh LUT placeholder tất định (dải 256×16: 16 lát 16×16 theo chiều ngang, lát = kênh lam).
// Dùng: node tools/make_placeholder_luts.mjs [thư_mục_đích]
import { mkdirSync, writeFileSync } from 'node:fs';
import process from 'node:process';
import { dirname, join } from 'node:path';
import { encodePng } from './make_placeholder_art.mjs';

const SIZE = 16;
const WIDTH = SIZE * SIZE;
const MAX = SIZE - 1;

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const lerp = (a, b, t) => a + (b - a) * t;
const luma = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;

/** Ba cách chỉnh màu (đầu vào và đầu ra trong [0,1]). */
const GRADES = {
  identity: (r, g, b) => [r, g, b],
  // Ga Tàu Mưa lúc mất ngủ: xám xanh lạnh, bớt bão hòa, đèn trắng gắt.
  restless: (r, g, b) => {
    const l = luma(r, g, b);
    const [dr, dg, db] = [lerp(r, l, 0.4), lerp(g, l, 0.4), lerp(b, l, 0.4)];
    return [clamp01(dr * 0.92), clamp01(dg * 1.0), clamp01(db * 1.1)];
  },
  // Sau khi ngủ: bóng tối xanh lam đậm, vùng sáng ngả vàng hổ phách.
  asleep: (r, g, b) => {
    const l = luma(r, g, b);
    const shadow = [0.65, 0.82, 1.25];
    const light = [1.18, 1.0, 0.78];
    return [0, 1, 2].map((c) => clamp01([r, g, b][c] * lerp(shadow[c], light[c], l)));
  },
};

export function lutData(name) {
  const grade = GRADES[name];
  if (!grade) throw new Error(`LUT không có: ${name}`);
  const data = new Uint8Array(WIDTH * SIZE * 4);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const [r, g, b] = grade((x % SIZE) / MAX, y / MAX, Math.floor(x / SIZE) / MAX);
      const i = (y * WIDTH + x) * 4;
      data[i] = Math.round(r * 255);
      data[i + 1] = Math.round(g * 255);
      data[i + 2] = Math.round(b * 255);
      data[i + 3] = 255;
    }
  }
  return data;
}

export function generateLuts() {
  const out = new Map();
  for (const name of Object.keys(GRADES)) {
    out.set(`assets/luts/lut_${name}.png`, encodePng(WIDTH, SIZE, lutData(name)));
  }
  return out;
}

const outRoot = process.argv[2] ?? 'public';
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  for (const [path, bytes] of generateLuts()) {
    const file = join(outRoot, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, bytes);
  }
}
