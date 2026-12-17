import { asNumber, asObject, field } from '../core/data/validate';

/** Bước Sương, kỹ năng lướt ngang (F7c FR4). */
export interface MistStepTuning {
  /** Quãng lướt. */
  distancePx: number;
  durationS: number;
  /** Chưa hết thời gian này sau một lần lướt thì chưa lướt tiếp được. */
  cooldownS: number;
  /** Số lần lướt trên không mỗi lần rời đất. */
  airUsesPerJump: number;
}

export const MIST_STEP_ABILITY = 'ability_mist_step';

export function validateMistStepTuning(t: MistStepTuning): string[] {
  const e: string[] = [];
  if (!(t.distancePx > 0)) e.push('distancePx phải > 0');
  if (!(t.durationS > 0)) e.push('durationS phải > 0');
  if (!(t.cooldownS >= 0)) e.push('cooldownS phải >= 0');
  if (!Number.isInteger(t.airUsesPerJump) || t.airUsesPerJump < 0) {
    e.push('airUsesPerJump phải là số nguyên >= 0');
  }
  return e;
}

export function loadMistStepTuning(raw: unknown, file = 'mist_step_tuning.json'): MistStepTuning {
  const o = asObject(raw, file, '$');
  const n = (k: string): number => asNumber(field(o, k, file, '$'), file, `$.${k}`);
  const t: MistStepTuning = {
    distancePx: n('distancePx'),
    durationS: n('durationS'),
    cooldownS: n('cooldownS'),
    airUsesPerJump: n('airUsesPerJump'),
  };
  const errors = validateMistStepTuning(t);
  if (errors.length > 0) throw new Error(`${file}: ${errors.join('; ')}`);
  return t;
}
