import { asNumber, asObject, field } from '../core/data/validate';

export interface RainLayerTuning {
  dropCount: number;
  speedPxPerS: number;
  angleDeg: number;
  lengthPx: number;
  alpha: number;
  seed: number;
}

export interface RainTuning {
  /** Mưa xa: vẽ sau lớp chơi (Q7). */
  far: RainLayerTuning;
  /** Mưa sát ống kính: vẽ trước màn hình. */
  near: RainLayerTuning;
}

const FIELDS = ['dropCount', 'speedPxPerS', 'angleDeg', 'lengthPx', 'alpha', 'seed'] as const;

function validateLayer(name: string, l: RainLayerTuning, errors: string[]): void {
  if (!(l.dropCount >= 0) || !Number.isInteger(l.dropCount)) {
    errors.push(`${name}.dropCount phải là số nguyên >= 0`);
  }
  if (!(l.speedPxPerS > 0)) errors.push(`${name}.speedPxPerS phải > 0`);
  if (!(l.lengthPx > 0)) errors.push(`${name}.lengthPx phải > 0`);
  if (!(l.alpha >= 0 && l.alpha <= 1)) errors.push(`${name}.alpha phải thuộc [0, 1]`);
}

/** Trả danh sách lỗi (BR7). Rỗng nghĩa là hợp lệ. */
export function validateRainTuning(t: RainTuning): string[] {
  const errors: string[] = [];
  validateLayer('far', t.far, errors);
  validateLayer('near', t.near, errors);
  return errors;
}

function loadLayer(raw: unknown, file: string, path: string): RainLayerTuning {
  const o = asObject(raw, file, path);
  const out = {} as Record<string, number>;
  for (const k of FIELDS) out[k] = asNumber(field(o, k, file, path), file, `${path}.${k}`);
  return out as unknown as RainLayerTuning;
}

export function loadRainTuning(raw: unknown, file = 'rain_tuning.json'): RainTuning {
  const o = asObject(raw, file, '$');
  const tuning: RainTuning = {
    far: loadLayer(field(o, 'far', file, '$'), file, '$.far'),
    near: loadLayer(field(o, 'near', file, '$'), file, '$.near'),
  };
  const errors = validateRainTuning(tuning);
  if (errors.length > 0) throw new Error(`${file}: ${errors.join('; ')}`);
  return tuning;
}
