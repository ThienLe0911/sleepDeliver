import { asNumber, asObject, asString, field } from '../core/data/validate';

/** Dữ liệu một khu (F6a FR1). */
export interface ZoneData {
  zoneId: string;
  transitionDurationS: number;
  /** Chờ bao lâu sau khi vào game thì `?zone=transition` bắt đầu chuyển. */
  debugTransitionDelayS: number;
  gasLampColorRestless: string;
  gasLampColorAsleep: string;
  /** Hệ số alpha mưa khi đã ngủ (mưa phùn nhạt hơn). */
  rainAlphaAsleepFactor: number;
  /** Tỉ lệ số hạt mưa còn lại khi đã ngủ. */
  rainDropFactorAsleep: number;
}

const COLOR_RE = /^#[0-9a-fA-F]{6}$/;

/** Trả danh sách lỗi, mỗi lỗi nêu tên trường. Rỗng nghĩa là hợp lệ. */
export function validateZoneData(d: ZoneData): string[] {
  const errors: string[] = [];
  if (d.zoneId === '') errors.push('zoneId không được rỗng');
  if (!(d.transitionDurationS > 0)) errors.push('transitionDurationS phải > 0');
  if (!(d.debugTransitionDelayS >= 0)) errors.push('debugTransitionDelayS phải >= 0');
  for (const k of ['gasLampColorRestless', 'gasLampColorAsleep'] as const) {
    if (!COLOR_RE.test(d[k])) errors.push(`${k} phải có dạng #rrggbb`);
  }
  for (const k of ['rainAlphaAsleepFactor', 'rainDropFactorAsleep'] as const) {
    if (!(d[k] >= 0 && d[k] <= 1)) errors.push(`${k} phải thuộc [0, 1]`);
  }
  return errors;
}

export function loadZoneData(raw: unknown, file = 'zone.json'): ZoneData {
  const o = asObject(raw, file, '$');
  const num = (k: string): number => asNumber(field(o, k, file, '$'), file, `$.${k}`);
  const str = (k: string): string => asString(field(o, k, file, '$'), file, `$.${k}`);
  const data: ZoneData = {
    zoneId: str('zoneId'),
    transitionDurationS: num('transitionDurationS'),
    debugTransitionDelayS: num('debugTransitionDelayS'),
    gasLampColorRestless: str('gasLampColorRestless'),
    gasLampColorAsleep: str('gasLampColorAsleep'),
    rainAlphaAsleepFactor: num('rainAlphaAsleepFactor'),
    rainDropFactorAsleep: num('rainDropFactorAsleep'),
  };
  const errors = validateZoneData(data);
  if (errors.length > 0) throw new Error(`${file}: ${errors.join('; ')}`);
  return data;
}
