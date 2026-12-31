import { asNumber, asObject, field } from '../core/data/validate';

export interface LetterTuning {
  /** Lam vào trong tầm này (theo x và y) thì nhặt thư. */
  pickupRangePx: number;
  /** Đi xa thì bảng đọc cũng chỉ đóng sau ngần này giây (F39). */
  minReadS: number;
  /** Cách chỗ nhặt ngần này là đã đi xa. */
  leavePx: number;
}

export function validateLetterTuning(t: LetterTuning): string[] {
  const e: string[] = [];
  if (!(t.pickupRangePx > 0)) e.push('pickupRangePx phải > 0');
  if (!(t.minReadS > 0)) e.push('minReadS phải > 0');
  if (!(t.leavePx > 0)) e.push('leavePx phải > 0');
  return e;
}

export function loadLetterTuning(raw: unknown, file = 'letter_tuning.json'): LetterTuning {
  const o = asObject(raw, file, '$');
  const t: LetterTuning = {
    pickupRangePx: asNumber(field(o, 'pickupRangePx', file, '$'), file, '$.pickupRangePx'),
    minReadS: asNumber(field(o, 'minReadS', file, '$'), file, '$.minReadS'),
    leavePx: asNumber(field(o, 'leavePx', file, '$'), file, '$.leavePx'),
  };
  const errors = validateLetterTuning(t);
  if (errors.length > 0) throw new Error(`${file}: ${errors.join('; ')}`);
  return t;
}
