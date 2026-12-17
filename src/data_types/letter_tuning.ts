import { asNumber, asObject, field } from '../core/data/validate';

export interface LetterTuning {
  /** Lam vào trong tầm này (theo x và y) thì nhặt thư. */
  pickupRangePx: number;
  /** Bảng đọc tự đóng sau ngần này giây. */
  autoCloseS: number;
}

export function validateLetterTuning(t: LetterTuning): string[] {
  const e: string[] = [];
  if (!(t.pickupRangePx > 0)) e.push('pickupRangePx phải > 0');
  if (!(t.autoCloseS > 0)) e.push('autoCloseS phải > 0');
  return e;
}

export function loadLetterTuning(raw: unknown, file = 'letter_tuning.json'): LetterTuning {
  const o = asObject(raw, file, '$');
  const t: LetterTuning = {
    pickupRangePx: asNumber(field(o, 'pickupRangePx', file, '$'), file, '$.pickupRangePx'),
    autoCloseS: asNumber(field(o, 'autoCloseS', file, '$'), file, '$.autoCloseS'),
  };
  const errors = validateLetterTuning(t);
  if (errors.length > 0) throw new Error(`${file}: ${errors.join('; ')}`);
  return t;
}
