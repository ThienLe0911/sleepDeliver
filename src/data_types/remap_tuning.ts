import { asArray, asObject, asString, field } from '../core/data/validate';
import { ACTIONS, type Action } from './input_map';

/** Action không bao giờ đổi phím (F13 Q4). */
export const FIXED_ACTIONS: readonly Action[] = ['pause', 'hint'];

export interface RemapTuning {
  /** Action người chơi được đổi phím chính. */
  remappable: Action[];
  /** Mã phím không cho gán (trình duyệt hoặc hệ điều hành chiếm). */
  reservedKeys: string[];
}

export function validateRemapTuning(d: RemapTuning): string[] {
  const e: string[] = [];
  const seen = new Set<string>();
  d.remappable.forEach((a, i) => {
    if (!(ACTIONS as readonly string[]).includes(a)) e.push(`remappable[${i}] là action lạ (${a})`);
    if (FIXED_ACTIONS.includes(a)) e.push(`remappable[${i}] không được là action cố định (${a})`);
    if (seen.has(a)) e.push(`remappable[${i}] trùng (${a})`);
    seen.add(a);
  });
  if (d.remappable.length === 0) e.push('remappable không được rỗng');
  const keys = new Set<string>();
  d.reservedKeys.forEach((k, i) => {
    if (k.length === 0) e.push(`reservedKeys[${i}] không được rỗng`);
    if (keys.has(k)) e.push(`reservedKeys[${i}] trùng (${k})`);
    keys.add(k);
  });
  return e;
}

export function loadRemapTuning(raw: unknown, file = 'remap_tuning.json'): RemapTuning {
  const o = asObject(raw, file, '$');
  const list = (k: string): string[] =>
    asArray(field(o, k, file, '$'), file, `$.${k}`).map((v, i) =>
      asString(v, file, `$.${k}[${i}]`),
    );
  const data: RemapTuning = {
    remappable: list('remappable') as Action[],
    reservedKeys: list('reservedKeys'),
  };
  const errors = validateRemapTuning(data);
  if (errors.length > 0) throw new Error(`${file}: ${errors.join('; ')}`);
  return data;
}
