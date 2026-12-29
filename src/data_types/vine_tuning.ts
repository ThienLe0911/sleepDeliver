import { asNumber, asObject, field } from '../core/data/validate';

const KEYS = [
  'rangePx',
  'minRangePx',
  'speedPxS',
  'launchApexPx',
  'arrivePx',
  'behindPenaltyPx',
] as const;

/** Dây Leo Đom Đóm (F32): tầm móc, tốc độ kéo, độ hất khi tới nụ. */
export type VineTuning = Record<(typeof KEYS)[number], number>;

export const FIREFLY_VINE_ABILITY = 'ability_firefly_vine';

export function validateVineTuning(t: VineTuning): string[] {
  const e = KEYS.filter((k) => !(t[k] > 0)).map((k) => `${k} phải > 0`);
  if (t.minRangePx >= t.rangePx) e.push('minRangePx phải nhỏ hơn rangePx');
  return e;
}

export function loadVineTuning(raw: unknown, file = 'vine_tuning.json'): VineTuning {
  const o = asObject(raw, file, '$');
  const t = Object.fromEntries(
    KEYS.map((k) => [k, asNumber(field(o, k, file, '$'), file, `$.${k}`)]),
  ) as VineTuning;
  const errors = validateVineTuning(t);
  if (errors.length > 0) throw new Error(`${file}: ${errors.join('; ')}`);
  return t;
}
