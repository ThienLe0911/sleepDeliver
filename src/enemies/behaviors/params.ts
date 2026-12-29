import { MAX_HIT_STOP_S } from '../../data_types/combat_tuning';

/** Kiểm params của một hành vi: thiếu, âm, hoặc phải dương mà không dương (F30 AC4). */
export function checkParams(
  p: Record<string, number>,
  keys: readonly string[],
  mayBeZero: readonly string[],
): string[] {
  const missing = keys.filter((k) => typeof p[k] !== 'number').map((k) => `params.${k} bị thiếu`);
  if (missing.length > 0) return missing;
  const e: string[] = [];
  for (const k of keys) {
    if (mayBeZero.includes(k)) {
      if (!(p[k]! >= 0)) e.push(`params.${k} phải >= 0`);
    } else if (!(p[k]! > 0)) e.push(`params.${k} phải > 0`);
  }
  if ('hitStopS' in p && p['hitStopS']! > MAX_HIT_STOP_S)
    e.push(`params.hitStopS phải <= ${MAX_HIT_STOP_S}`);
  return e;
}
