import { asNumber, asObject, field } from '../core/data/validate';

/** Thông số ghế đá (F5b FR1). */
export interface BenchTuning {
  /** Lam phải ở trong tầm này (theo x) mới ngồi được. */
  interactRangePx: number;
  /** Ngồi quá ngần này thì ngủ gật (GDD: 30 giây). */
  dozeAfterS: number;
  /** Zoom camera khi ngồi (nhỏ hơn zoom thường thì kéo xa). */
  sitZoom: number;
  /** Chưa hết thời gian này sau khi ngồi thì lệnh đứng dậy bị bỏ. */
  standUpLockS: number;
  /** Chỗ Bơ cuộn trên đùi, tính từ chân Lam theo hướng mặt (y âm là lên). */
  lapOffsetX: number;
  lapOffsetY: number;
}

const NUMBER_FIELDS = [
  'interactRangePx',
  'dozeAfterS',
  'sitZoom',
  'standUpLockS',
  'lapOffsetX',
  'lapOffsetY',
] as const;

/** Trả danh sách lỗi, mỗi lỗi nêu tên trường. Rỗng nghĩa là hợp lệ. */
export function validateBenchTuning(t: BenchTuning): string[] {
  const errors: string[] = [];
  for (const k of ['interactRangePx', 'dozeAfterS', 'sitZoom'] as const) {
    if (!(t[k] > 0)) errors.push(`${k} phải > 0`);
  }
  if (!(t.standUpLockS >= 0)) errors.push('standUpLockS phải >= 0');
  return errors;
}

export function loadBenchTuning(raw: unknown, file = 'bench_tuning.json'): BenchTuning {
  const o = asObject(raw, file, '$');
  const nums = {} as Record<(typeof NUMBER_FIELDS)[number], number>;
  for (const k of NUMBER_FIELDS) nums[k] = asNumber(field(o, k, file, '$'), file, `$.${k}`);
  const errors = validateBenchTuning(nums);
  if (errors.length > 0) throw new Error(`${file}: ${errors.join('; ')}`);
  return nums;
}
