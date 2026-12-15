import { asNumber, asObject, asString, field } from '../core/data/validate';

export interface PostFxTuning {
  /** Id LUT trong `sprite_manifest.luts`. */
  lutA: string;
  lutB: string;
  /** 0 = hoàn toàn LUT A, 1 = hoàn toàn LUT B. */
  lutBlend: number;
  grainAmplitude: number;
  grainSpeedHz: number;
  vignetteStrength: number;
  /** Tỉ lệ khoảng cách tới tâm bắt đầu tối, thuộc (0, 1]. */
  vignetteRadius: number;
  chromaticAberrationPx: number;
  bloomThreshold: number;
  bloomStrength: number;
  bloomRadiusPx: number;
}

const NUMBER_FIELDS = [
  'lutBlend',
  'grainAmplitude',
  'grainSpeedHz',
  'vignetteStrength',
  'vignetteRadius',
  'chromaticAberrationPx',
  'bloomThreshold',
  'bloomStrength',
  'bloomRadiusPx',
] as const;

const inUnit = (v: number): boolean => v >= 0 && v <= 1;

/** Trả danh sách lỗi (BR6), mỗi lỗi nêu tên trường. Rỗng nghĩa là hợp lệ. */
export function validatePostFxTuning(t: PostFxTuning, lutIds: string[]): string[] {
  const errors: string[] = [];
  if (!lutIds.includes(t.lutA)) errors.push(`lutA "${t.lutA}" không có trong sprite_manifest.luts`);
  if (!lutIds.includes(t.lutB)) errors.push(`lutB "${t.lutB}" không có trong sprite_manifest.luts`);
  if (!inUnit(t.lutBlend)) errors.push('lutBlend phải thuộc [0, 1]');
  if (!inUnit(t.grainAmplitude)) errors.push('grainAmplitude phải thuộc [0, 1]');
  if (!(t.grainSpeedHz > 0)) errors.push('grainSpeedHz phải > 0');
  if (!inUnit(t.vignetteStrength)) errors.push('vignetteStrength phải thuộc [0, 1]');
  if (!(t.vignetteRadius > 0 && t.vignetteRadius <= 1)) {
    errors.push('vignetteRadius phải thuộc (0, 1]');
  }
  if (!(t.chromaticAberrationPx >= 0)) errors.push('chromaticAberrationPx phải >= 0');
  if (!inUnit(t.bloomThreshold)) errors.push('bloomThreshold phải thuộc [0, 1]');
  if (!(t.bloomStrength >= 0)) errors.push('bloomStrength phải >= 0');
  if (!(t.bloomRadiusPx > 0)) errors.push('bloomRadiusPx phải > 0');
  return errors;
}

export function loadPostFxTuning(
  raw: unknown,
  lutIds: string[],
  file = 'postfx_tuning.json',
): PostFxTuning {
  const o = asObject(raw, file, '$');
  const out: Record<string, number | string> = {
    lutA: asString(field(o, 'lutA', file, '$'), file, '$.lutA'),
    lutB: asString(field(o, 'lutB', file, '$'), file, '$.lutB'),
  };
  for (const k of NUMBER_FIELDS) out[k] = asNumber(field(o, k, file, '$'), file, `$.${k}`);
  const tuning = out as unknown as PostFxTuning;
  const errors = validatePostFxTuning(tuning, lutIds);
  if (errors.length > 0) throw new Error(`${file}: ${errors.join('; ')}`);
  return tuning;
}
