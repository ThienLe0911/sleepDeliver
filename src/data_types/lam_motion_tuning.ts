import { asNumber, asObject, field } from '../core/data/validate';

const KEYS = ['brakeMinVxPxS', 'landMinVyPxS', 'lookEveryS', 'feelKeepS'] as const;

/** Ngưỡng bật các động tác nối và biểu cảm của Lam (F36 FR3, FR4); chỉ ảnh hưởng hình. */
export type LamMotionTuning = Record<(typeof KEYS)[number], number>;

export function validateLamMotion(t: LamMotionTuning): string[] {
  return KEYS.filter((k) => !(t[k] > 0)).map((k) => `${k} phải > 0`);
}

export function loadLamMotion(raw: unknown, file = 'lam_motion.json'): LamMotionTuning {
  const o = asObject(raw, file, '$');
  const t = Object.fromEntries(
    KEYS.map((k) => [k, asNumber(field(o, k, file, '$'), file, `$.${k}`)]),
  ) as LamMotionTuning;
  const errors = validateLamMotion(t);
  if (errors.length > 0) throw new Error(`${file}: ${errors.join('; ')}`);
  return t;
}
