import type { LightTuning } from '../data_types/light_tuning';

const TAU = Math.PI + Math.PI;

export interface LanternFocus {
  x: number;
  y: number;
  facing: -1 | 1;
}

export interface LanternState {
  x: number;
  y: number;
  intensity: number;
  radiusPx: number;
  color: string;
}

export type LanternTuning = Pick<
  LightTuning,
  | 'lanternRadiusPx'
  | 'lanternIntensity'
  | 'lanternColor'
  | 'lanternOffsetX'
  | 'lanternOffsetY'
  | 'flickerAmplitude'
  | 'flickerPeriodS'
>;

/**
 * Trạng thái đèn lồng của Lam (FR5): theo Lam với offset đổi dấu theo hướng mặt, cường độ nhấp
 * nháy `intensity × (1 + a × sin(2π t / T))`. `timeS` là thời gian mô phỏng (tick / 60), tất định.
 */
export function lanternState(lam: LanternFocus, timeS: number, t: LanternTuning): LanternState {
  const phase = (TAU * timeS) / t.flickerPeriodS;
  return {
    x: lam.x + lam.facing * t.lanternOffsetX,
    y: lam.y + t.lanternOffsetY,
    intensity: t.lanternIntensity * (1 + t.flickerAmplitude * Math.sin(phase)),
    radiusPx: t.lanternRadiusPx,
    color: t.lanternColor,
  };
}
