import { asNumber, asObject, field } from '../core/data/validate';

const KEYS = [
  'platformThicknessPx',
  'springApexPx',
  'springHalfWidthPx',
  'springCapHeightPx',
  'crumbleShakeS',
  'crumbleGoneS',
  'hazardDamage',
  'fallLimitPx',
  'hazardInsetPx',
  'safeEdgePx',
  'safeThornPx',
  'seedRangePx',
  'relicRangePx',
  'seedsPerHeart',
  'waterSinkPx',
  'surfPace',
] as const;

/** Thông số vật cản và vật nhặt dọc đường (F23 FR4, FR5, FR7; mặt nước: F33 FR2, F35 FR2). */
export type TrailTuning = Record<(typeof KEYS)[number], number>;

const MAY_BE_ZERO: readonly string[] = ['hazardInsetPx', 'safeEdgePx', 'safeThornPx'];

export function validateTrailTuning(t: TrailTuning): string[] {
  const e: string[] = [];
  for (const k of KEYS) {
    if (MAY_BE_ZERO.includes(k)) {
      if (!(t[k] >= 0)) e.push(`${k} phải >= 0`);
    } else if (!(t[k] > 0)) e.push(`${k} phải > 0`);
  }
  if (!(t.surfPace >= 1)) e.push('surfPace phải >= 1');
  if (!Number.isInteger(t.seedsPerHeart)) e.push('seedsPerHeart phải là số nguyên');
  return e;
}

export function loadTrailTuning(raw: unknown, file = 'trail_tuning.json'): TrailTuning {
  const o = asObject(raw, file, '$');
  const t = Object.fromEntries(
    KEYS.map((k) => [k, asNumber(field(o, k, file, '$'), file, `$.${k}`)]),
  ) as TrailTuning;
  const errors = validateTrailTuning(t);
  if (errors.length > 0) throw new Error(`${file}: ${errors.join('; ')}`);
  return t;
}
