import type { ZoneData } from '../data_types/zone_data';

const HEX_BASE = 16;
const COLOR_HASH_SKIP = 1;
const BYTE_MASK = 0xff;
const SHIFT_R = 16;
const SHIFT_G = 8;

const channels = (c: string): [number, number, number] => {
  const n = parseInt(c.slice(COLOR_HASH_SKIP), HEX_BASE);
  return [(n >> SHIFT_R) & BYTE_MASK, (n >> SHIFT_G) & BYTE_MASK, n & BYTE_MASK];
};

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** Nội suy hai màu `#rrggbb` theo `t` ∈ [0, 1], trả số nguyên 0xRRGGBB (cắt phần lẻ). */
export function lerpColor(a: string, b: string, t: number): number {
  const ca = channels(a);
  const cb = channels(b);
  const r = Math.floor(lerp(ca[0], cb[0], t));
  const g = Math.floor(lerp(ca[1], cb[1], t));
  const bl = Math.floor(lerp(ca[2], cb[2], t));
  return (r << SHIFT_R) | (g << SHIFT_G) | bl;
}

/** Màu đèn ga theo blend (F6a FR5): trắng gắt → vàng hổ phách. */
export function gasLampColor(blend: number, zone: ZoneData): number {
  return lerpColor(zone.gasLampColorRestless, zone.gasLampColorAsleep, blend);
}

/** Mưa nặng → mưa phùn: hệ số alpha và tỉ lệ số hạt vẽ (F6a FR5). */
export function rainFactors(
  blend: number,
  zone: ZoneData,
): { alpha: number; dropFraction: number } {
  return {
    alpha: lerp(1, zone.rainAlphaAsleepFactor, blend),
    dropFraction: lerp(1, zone.rainDropFactorAsleep, blend),
  };
}
