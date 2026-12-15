/** Hằng số xấp xỉ e^(-x) của lò xo giảm chấn tới hạn (công thức kinh điển, không phải số gameplay). */
const OMEGA_NUMERATOR = 2;
const POLY_C2 = 0.48;
const POLY_C3 = 0.235;
const MIN_SMOOTH_TIME_S = 0.0001;

export interface Damped {
  value: number;
  velocity: number;
}

/**
 * Lò xo giảm chấn tới hạn: đi tới `target` trong khoảng `smoothTimeS`, không nảy qua đích,
 * tất định theo bước thời gian cố định. `smoothTimeS <= 0` nghĩa là tới ngay.
 */
export function smoothDamp(
  current: number,
  target: number,
  velocity: number,
  smoothTimeS: number,
  deltaS: number,
): Damped {
  if (smoothTimeS <= 0 || deltaS <= 0) return { value: target, velocity: 0 };
  const omega = OMEGA_NUMERATOR / Math.max(MIN_SMOOTH_TIME_S, smoothTimeS);
  const x = omega * deltaS;
  const decay = 1 / (1 + x + POLY_C2 * x * x + POLY_C3 * x * x * x);
  const change = current - target;
  const temp = (velocity + omega * change) * deltaS;
  let v = (velocity - omega * temp) * decay;
  let value = target + (change + temp) * decay;
  // Chống vượt đích (BR3)
  if (target - current > 0 === value > target) {
    value = target;
    v = (value - target) / deltaS;
  }
  return { value, velocity: v };
}
