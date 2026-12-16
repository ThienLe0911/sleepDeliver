import { asNumber, asObject, asString, field } from '../core/data/validate';

export interface EnemyData {
  id: string;
  /** Tên hành vi đã đăng ký trong `behavior_registry`. */
  behavior: string;
  maxHealth: number;
  bodyWidthPx: number;
  bodyHeightPx: number;
  flashS: number;
  staggerS: number;
  dozingS: number;
  detectRadiusPx: number;
  /** Hành vi hiền khi khu đã ngủ (kiến trúc §7). */
  wanderSpeedPxS: number;
  wanderRangePx: number;
  /** Va chạm thân gây sát thương lên Lam (F3e); 0 = không gây. */
  contactDamage: number;
  contactKnockbackPxS: number;
  contactHitStopS: number;
  contactShakeStrength: number;
  /** Số riêng của hành vi; mỗi hành vi tự kiểm. */
  params: Record<string, number>;
}

const NUMBER_FIELDS = [
  'maxHealth',
  'bodyWidthPx',
  'bodyHeightPx',
  'flashS',
  'staggerS',
  'dozingS',
  'detectRadiusPx',
  'wanderSpeedPxS',
  'wanderRangePx',
  'contactDamage',
  'contactKnockbackPxS',
  'contactHitStopS',
  'contactShakeStrength',
] as const;

/** Trả danh sách lỗi, mỗi lỗi nêu tên trường. Rỗng nghĩa là hợp lệ. */
export function validateEnemyData(d: EnemyData): string[] {
  const errors: string[] = [];
  if (d.id === '') errors.push('id không được rỗng');
  if (d.behavior === '') errors.push('behavior không được rỗng');
  if (!(Number.isInteger(d.maxHealth) && d.maxHealth > 0)) {
    errors.push('maxHealth phải là số nguyên > 0');
  }
  for (const k of ['bodyWidthPx', 'bodyHeightPx', 'dozingS'] as const) {
    if (!(d[k] > 0)) errors.push(`${k} phải > 0`);
  }
  for (const k of [
    'flashS',
    'staggerS',
    'detectRadiusPx',
    'wanderSpeedPxS',
    'wanderRangePx',
    'contactDamage',
    'contactKnockbackPxS',
    'contactHitStopS',
    'contactShakeStrength',
  ] as const) {
    if (!(d[k] >= 0)) errors.push(`${k} phải >= 0`);
  }
  return errors;
}

export function loadEnemyData(raw: unknown, file = 'enemy.json'): EnemyData {
  const o = asObject(raw, file, '$');
  const nums = {} as Record<(typeof NUMBER_FIELDS)[number], number>;
  for (const k of NUMBER_FIELDS) nums[k] = asNumber(field(o, k, file, '$'), file, `$.${k}`);
  const paramsRaw = asObject(field(o, 'params', file, '$'), file, '$.params');
  const params: Record<string, number> = {};
  for (const [k, v] of Object.entries(paramsRaw)) params[k] = asNumber(v, file, `$.params.${k}`);
  const data: EnemyData = {
    id: asString(field(o, 'id', file, '$'), file, '$.id'),
    behavior: asString(field(o, 'behavior', file, '$'), file, '$.behavior'),
    ...nums,
    params,
  };
  const errors = validateEnemyData(data);
  if (errors.length > 0) throw new Error(`${file}: ${errors.join('; ')}`);
  return data;
}
