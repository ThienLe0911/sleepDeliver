import { asNumber, asObject, field } from '../core/data/validate';

export interface CompanionTuning {
  followSmoothTimeS: number;
  followOffsetX: number;
  followOffsetY: number;
  bobAmplitudePx: number;
  bobPeriodS: number;
  maxDistancePx: number;
  radiusPx: number;
  /** Bơ bắt đầu sáng khi có thư chưa nhặt trong tầm này (F8 FR7); phải lớn hơn tầm nhặt. */
  glowRangePx: number;
  /** Thời gian để độ sáng đi hết 0→1 (và ngược lại). */
  glowRiseS: number;
}

const FIELDS: (keyof CompanionTuning)[] = [
  'followSmoothTimeS',
  'followOffsetX',
  'followOffsetY',
  'bobAmplitudePx',
  'bobPeriodS',
  'maxDistancePx',
  'radiusPx',
  'glowRangePx',
  'glowRiseS',
];

export function validateCompanionTuning(t: CompanionTuning): string[] {
  const errors: string[] = [];
  if (!(t.followSmoothTimeS >= 0)) errors.push('followSmoothTimeS phải >= 0');
  if (!(t.bobAmplitudePx >= 0)) errors.push('bobAmplitudePx phải >= 0');
  for (const k of [
    'bobPeriodS',
    'maxDistancePx',
    'radiusPx',
    'glowRangePx',
    'glowRiseS',
  ] as const) {
    if (!(t[k] > 0)) errors.push(`${k} phải > 0`);
  }
  return errors;
}

export function loadCompanionTuning(raw: unknown, file = 'companion_bo.json'): CompanionTuning {
  const o = asObject(raw, file, '$');
  const out = {} as Record<string, number>;
  for (const k of FIELDS) out[k] = asNumber(field(o, k, file, '$'), file, `$.${k}`);
  const tuning = out as unknown as CompanionTuning;
  const errors = validateCompanionTuning(tuning);
  if (errors.length > 0) throw new Error(`${file}: ${errors.join('; ')}`);
  return tuning;
}
