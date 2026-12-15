import { asNumber, asObject, field } from '../core/data/validate';

export interface CameraTuning {
  followSmoothTimeS: number;
  lookAheadPx: number;
  lookAheadSmoothTimeS: number;
  verticalOffsetPx: number;
  zoomSmoothTimeS: number;
  defaultZoom: number;
  letterboxDurationS: number;
  letterboxAspect: number;
  viewWidthPx: number;
  viewHeightPx: number;
}

const FIELDS: (keyof CameraTuning)[] = [
  'followSmoothTimeS',
  'lookAheadPx',
  'lookAheadSmoothTimeS',
  'verticalOffsetPx',
  'zoomSmoothTimeS',
  'defaultZoom',
  'letterboxDurationS',
  'letterboxAspect',
  'viewWidthPx',
  'viewHeightPx',
];

/** Trả danh sách lỗi (BR6), mỗi lỗi nêu tên trường. Rỗng nghĩa là hợp lệ. */
export function validateCameraTuning(t: CameraTuning): string[] {
  const errors: string[] = [];
  for (const k of [
    'followSmoothTimeS',
    'lookAheadSmoothTimeS',
    'zoomSmoothTimeS',
    'letterboxDurationS',
    'lookAheadPx',
  ] as const) {
    if (!(t[k] >= 0)) errors.push(`${k} phải >= 0`);
  }
  for (const k of ['defaultZoom', 'viewWidthPx', 'viewHeightPx'] as const) {
    if (!(t[k] > 0)) errors.push(`${k} phải > 0`);
  }
  if (!(t.letterboxAspect > t.viewWidthPx / t.viewHeightPx)) {
    errors.push('letterboxAspect phải > viewWidthPx / viewHeightPx');
  }
  return errors;
}

export function loadCameraTuning(raw: unknown, file = 'camera_tuning.json'): CameraTuning {
  const o = asObject(raw, file, '$');
  const out = {} as Record<string, number>;
  for (const k of FIELDS) out[k] = asNumber(field(o, k, file, '$'), file, `$.${k}`);
  const tuning = out as unknown as CameraTuning;
  const errors = validateCameraTuning(tuning);
  if (errors.length > 0) throw new Error(`${file}: ${errors.join('; ')}`);
  return tuning;
}
