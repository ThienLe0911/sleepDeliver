import { asNumber, asObject, field } from '../core/data/validate';

/** Thông số tiếng bước chân (F15 FR4). */
export interface FootstepTuning {
  /** Quãng đường ngang trên đất giữa hai tiếng bước. */
  stepDistancePx: number;
  /** Phần của `stepDistancePx` đã tích sẵn khi bắt đầu chạy (bước đầu đến sớm hơn), [0, 1). */
  startFraction: number;
  /** Dung sai y khi tra mặt đất ở chân (px, phía trên mép vùng). */
  surfaceToleranceYPx: number;
}

export function validateFootstepTuning(d: FootstepTuning): string[] {
  const e: string[] = [];
  if (!(d.stepDistancePx > 0)) e.push('stepDistancePx phải > 0');
  if (!(d.startFraction >= 0 && d.startFraction < 1)) e.push('startFraction phải thuộc [0, 1)');
  if (!(d.surfaceToleranceYPx >= 0)) e.push('surfaceToleranceYPx phải >= 0');
  return e;
}

export function loadFootstepTuning(raw: unknown, file = 'footstep_tuning.json'): FootstepTuning {
  const o = asObject(raw, file, '$');
  const num = (k: string): number => asNumber(field(o, k, file, '$'), file, `$.${k}`);
  const data: FootstepTuning = {
    stepDistancePx: num('stepDistancePx'),
    startFraction: num('startFraction'),
    surfaceToleranceYPx: num('surfaceToleranceYPx'),
  };
  const errors = validateFootstepTuning(data);
  if (errors.length > 0) throw new Error(`${file}: ${errors.join('; ')}`);
  return data;
}
