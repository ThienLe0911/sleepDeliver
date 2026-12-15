const CHANNELS = 4;
const BLUE = 2;
const ALPHA = 3;
const OPAQUE = 255;

/**
 * Làm mờ hộp nhiều lượt trên ảnh RGBA 8 bit (xấp xỉ Gaussian), dùng để dựng sẵn texture cho DOF
 * giả (FR3). Màu được nhân trước với alpha nên vùng trong suốt không làm tối viền. Bọc ngang để ô
 * lặp không lộ đường nối; dọc thì kẹp mép. Hàm thuần, không phụ thuộc Phaser hay canvas.
 */
export function boxBlurRgba(
  src: ArrayLike<number>,
  w: number,
  h: number,
  radius: number,
  passes: number,
): Uint8ClampedArray<ArrayBuffer> {
  if (radius <= 0 || passes <= 0) return Uint8ClampedArray.from(src);
  const n = w * h;
  // Nhân trước alpha: [r·a, g·a, b·a, a] theo thang 0..1 cho alpha.
  let cur = new Float32Array(n * CHANNELS);
  for (let i = 0; i < n; i++) {
    const a = src[i * CHANNELS + ALPHA]! / OPAQUE;
    cur[i * CHANNELS] = src[i * CHANNELS]! * a;
    cur[i * CHANNELS + 1] = src[i * CHANNELS + 1]! * a;
    cur[i * CHANNELS + BLUE] = src[i * CHANNELS + BLUE]! * a;
    cur[i * CHANNELS + ALPHA] = a * OPAQUE;
  }
  const win = radius + radius + 1;
  for (let p = 0; p < passes; p++) {
    const tmp = new Float32Array(cur.length);
    for (let y = 0; y < h; y++) {
      for (let c = 0; c < CHANNELS; c++) {
        let sum = 0;
        for (let k = -radius; k <= radius; k++) {
          sum += cur[(y * w + ((k + w) % w)) * CHANNELS + c]!;
        }
        for (let x = 0; x < w; x++) {
          tmp[(y * w + x) * CHANNELS + c] = sum / win;
          const out = (((x - radius) % w) + w) % w;
          const inn = (x + radius + 1) % w;
          sum += cur[(y * w + inn) * CHANNELS + c]! - cur[(y * w + out) * CHANNELS + c]!;
        }
      }
    }
    const next = new Float32Array(cur.length);
    for (let x = 0; x < w; x++) {
      for (let c = 0; c < CHANNELS; c++) {
        for (let y = 0; y < h; y++) {
          let sum = 0;
          for (let k = -radius; k <= radius; k++) {
            const yy = Math.min(h - 1, Math.max(0, y + k));
            sum += tmp[(yy * w + x) * CHANNELS + c]!;
          }
          next[(y * w + x) * CHANNELS + c] = sum / win;
        }
      }
    }
    cur = next;
  }
  const out = new Uint8ClampedArray(n * CHANNELS);
  for (let i = 0; i < n; i++) {
    const a = cur[i * CHANNELS + ALPHA]! / OPAQUE;
    for (let c = 0; c < ALPHA; c++) out[i * CHANNELS + c] = a > 0 ? cur[i * CHANNELS + c]! / a : 0;
    out[i * CHANNELS + ALPHA] = cur[i * CHANNELS + ALPHA]!;
  }
  return out;
}
