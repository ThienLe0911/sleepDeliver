import { asNumber, asObject, asString, field } from '../core/data/validate';

export interface LightTuning {
  /** Màu dạng `#rrggbb`. */
  ambientColor: string;
  /** Ngân sách đèn (FR4, FR6); Phaser không đổi được lúc chạy. */
  maxLights: number;
  lanternRadiusPx: number;
  lanternIntensity: number;
  lanternColor: string;
  lanternOffsetX: number;
  lanternOffsetY: number;
  flickerAmplitude: number;
  flickerPeriodS: number;
  gasLampRadiusPx: number;
  gasLampIntensity: number;
  gasLampColor: string;
}

const NUMBER_FIELDS = [
  'maxLights',
  'lanternRadiusPx',
  'lanternIntensity',
  'lanternOffsetX',
  'lanternOffsetY',
  'flickerAmplitude',
  'flickerPeriodS',
  'gasLampRadiusPx',
  'gasLampIntensity',
] as const;
const COLOR_FIELDS = ['ambientColor', 'lanternColor', 'gasLampColor'] as const;
const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

/** Trả danh sách lỗi (BR7). Rỗng nghĩa là hợp lệ. */
export function validateLightTuning(t: LightTuning): string[] {
  const errors: string[] = [];
  if (!(t.maxLights >= 1) || !Number.isInteger(t.maxLights)) {
    errors.push('maxLights phải là số nguyên >= 1');
  }
  for (const k of [
    'lanternRadiusPx',
    'lanternIntensity',
    'gasLampRadiusPx',
    'gasLampIntensity',
    'flickerPeriodS',
  ] as const) {
    if (!(t[k] > 0)) errors.push(`${k} phải > 0`);
  }
  if (!(t.flickerAmplitude >= 0 && t.flickerAmplitude < 1)) {
    errors.push('flickerAmplitude phải thuộc [0, 1)');
  }
  for (const k of COLOR_FIELDS) {
    if (!HEX_COLOR.test(t[k])) errors.push(`${k} phải có dạng #rrggbb`);
  }
  return errors;
}

export function loadLightTuning(raw: unknown, file = 'light_tuning.json'): LightTuning {
  const o = asObject(raw, file, '$');
  const out: Record<string, number | string> = {};
  for (const k of NUMBER_FIELDS) out[k] = asNumber(field(o, k, file, '$'), file, `$.${k}`);
  for (const k of COLOR_FIELDS) out[k] = asString(field(o, k, file, '$'), file, `$.${k}`);
  const tuning = out as unknown as LightTuning;
  const errors = validateLightTuning(tuning);
  if (errors.length > 0) throw new Error(`${file}: ${errors.join('; ')}`);
  return tuning;
}
