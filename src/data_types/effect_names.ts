/** Tên mọi cờ hiệu ứng hình (Settings, menu tùy chọn và `resolveEffectFlags` dùng chung). */
export const EFFECT_NAMES = [
  'parallaxBlur',
  'lighting',
  'rain',
  'lut',
  'grain',
  'vignette',
  'chromaticAberration',
  'bloom',
] as const;
export type EffectName = (typeof EFFECT_NAMES)[number];
