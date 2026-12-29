import { asNumber, asObject, field } from '../core/data/validate';

const KEYS = [
  'widthPx',
  'heightPx',
  'trialHits',
  'flashS',
  'dust',
  'drowsyS',
  'drowsyPace',
] as const;

/** Đèn lồng tắt và cơn buồn ngủ của Rừng Đèn Lồng Rêu (F30). */
export type LanternTuning = Record<(typeof KEYS)[number], number>;

export function validateLanternTuning(t: LanternTuning): string[] {
  const e = KEYS.filter((k) => !(t[k] > 0)).map((k) => `${k} phải > 0`);
  if (!Number.isInteger(t.trialHits)) e.push('trialHits phải là số nguyên');
  if (!(t.drowsyPace <= 1)) e.push('drowsyPace phải <= 1');
  return e;
}

export function loadLanternTuning(raw: unknown, file = 'lantern_tuning.json'): LanternTuning {
  const o = asObject(raw, file, '$');
  const t = Object.fromEntries(
    KEYS.map((k) => [k, asNumber(field(o, k, file, '$'), file, `$.${k}`)]),
  ) as LanternTuning;
  const errors = validateLanternTuning(t);
  if (errors.length > 0) throw new Error(`${file}: ${errors.join('; ')}`);
  return t;
}
