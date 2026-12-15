import { asNumber, asObject, field } from '../core/data/validate';

export interface PlayerTuning {
  runSpeedPxS: number;
  groundAccelTimeS: number;
  groundDecelTimeS: number;
  airControlFactor: number;
  jumpApexHeightPx: number;
  jumpTimeToApexS: number;
  jumpCutFactor: number;
  jumpMinHoldS: number;
  fallGravityMultiplier: number;
  maxFallSpeedPxS: number;
  coyoteTimeS: number;
  jumpBufferS: number;
  bodyWidthPx: number;
  bodyHeightPx: number;
}

const FIELDS: (keyof PlayerTuning)[] = [
  'runSpeedPxS',
  'groundAccelTimeS',
  'groundDecelTimeS',
  'airControlFactor',
  'jumpApexHeightPx',
  'jumpTimeToApexS',
  'jumpCutFactor',
  'jumpMinHoldS',
  'fallGravityMultiplier',
  'maxFallSpeedPxS',
  'coyoteTimeS',
  'jumpBufferS',
  'bodyWidthPx',
  'bodyHeightPx',
];

/** Trọng lực suy ra từ chiều cao và thời gian lên đỉnh: g = 2h/t². */
export function gravityPxS2(t: PlayerTuning): number {
  return (2 * t.jumpApexHeightPx) / (t.jumpTimeToApexS * t.jumpTimeToApexS);
}

/** Vận tốc nhảy ban đầu: v0 = 2h/t. */
export function jumpSpeedPxS(t: PlayerTuning): number {
  return (2 * t.jumpApexHeightPx) / t.jumpTimeToApexS;
}

/** Trả danh sách lỗi (BR6), mỗi lỗi nêu tên trường. Rỗng nghĩa là hợp lệ. */
export function validatePlayerTuning(t: PlayerTuning): string[] {
  const errors: string[] = [];
  const positive: (keyof PlayerTuning)[] = [
    'runSpeedPxS',
    'groundAccelTimeS',
    'groundDecelTimeS',
    'jumpApexHeightPx',
    'jumpTimeToApexS',
    'fallGravityMultiplier',
    'maxFallSpeedPxS',
    'bodyWidthPx',
    'bodyHeightPx',
  ];
  for (const k of positive) if (!(t[k] > 0)) errors.push(`${k} phải > 0`);
  for (const k of ['coyoteTimeS', 'jumpBufferS', 'jumpMinHoldS'] as const) {
    if (!(t[k] >= 0)) errors.push(`${k} phải >= 0`);
  }
  if (!(t.jumpCutFactor > 0 && t.jumpCutFactor < 1)) errors.push('jumpCutFactor phải trong (0, 1)');
  if (!(t.airControlFactor > 0 && t.airControlFactor <= 1)) {
    errors.push('airControlFactor phải trong (0, 1]');
  }
  if (t.jumpMinHoldS >= t.jumpTimeToApexS) errors.push('jumpMinHoldS phải < jumpTimeToApexS');
  return errors;
}

export function loadPlayerTuning(raw: unknown, file = 'player_tuning.json'): PlayerTuning {
  const o = asObject(raw, file, '$');
  const out = {} as Record<string, number>;
  for (const k of FIELDS) out[k] = asNumber(field(o, k, file, '$'), file, `$.${k}`);
  const tuning = out as unknown as PlayerTuning;
  const errors = validatePlayerTuning(tuning);
  if (errors.length > 0) throw new Error(`${file}: ${errors.join('; ')}`);
  return tuning;
}
