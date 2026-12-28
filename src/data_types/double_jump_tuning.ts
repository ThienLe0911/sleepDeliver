import { asNumber, asObject, field } from '../core/data/validate';

/** Cánh Đom Đóm, nhảy thêm trên không (F23 FR6). */
export interface DoubleJumpTuning {
  /** Độ cao của cú nhảy thêm, tính từ chỗ bấm. */
  apexHeightPx: number;
  airUsesPerJump: number;
  /** Đang rơi mà mặt đất gần hơn khoảng này thì để dành cho cú nhảy thường (buffer). */
  landingGracePx: number;
}

export const FIREFLY_WINGS_ABILITY = 'ability_firefly_wings';

export function validateDoubleJumpTuning(t: DoubleJumpTuning): string[] {
  const e: string[] = [];
  if (!(t.apexHeightPx > 0)) e.push('apexHeightPx phải > 0');
  if (!Number.isInteger(t.airUsesPerJump) || t.airUsesPerJump < 0)
    e.push('airUsesPerJump phải là số nguyên >= 0');
  if (!(t.landingGracePx >= 0)) e.push('landingGracePx phải >= 0');
  return e;
}

export function loadDoubleJumpTuning(
  raw: unknown,
  file = 'double_jump_tuning.json',
): DoubleJumpTuning {
  const o = asObject(raw, file, '$');
  const n = (k: string): number => asNumber(field(o, k, file, '$'), file, `$.${k}`);
  const t: DoubleJumpTuning = {
    apexHeightPx: n('apexHeightPx'),
    airUsesPerJump: n('airUsesPerJump'),
    landingGracePx: n('landingGracePx'),
  };
  const errors = validateDoubleJumpTuning(t);
  if (errors.length > 0) throw new Error(`${file}: ${errors.join('; ')}`);
  return t;
}
