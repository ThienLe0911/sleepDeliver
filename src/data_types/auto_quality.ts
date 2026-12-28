import { asArray, asNumber, asObject, asString, field } from '../core/data/validate';
import { EFFECT_NAMES, type EffectName } from './effect_names';

/** Thông số tự giảm hiệu ứng khi máy chậm (F16 FR1). */
export interface AutoQuality {
  /** Thời gian khung trung bình (ms) vượt mức này trong một cửa sổ thì coi là chậm. */
  slowFrameMs: number;
  /** Độ dài một cửa sổ đo (giây, tính theo tổng thời gian khung đã nhận). */
  windowS: number;
  /** Nghỉ sau mỗi lần tắt để đo lại trước khi tắt tiếp. */
  cooldownS: number;
  /** Ân hạn sau khi vào phòng hoặc tiếp tục từ tạm dừng; chưa đo. */
  graceS: number;
  /** Khung dài hơn mức này (ms) bị bỏ: tab ẩn, dựng texture, đổi phòng. */
  ignoreFrameMs: number;
  /** Từ khung quá dài liên tiếp thứ mấy thì vẫn tính: máy yếu thật, không phải khựng lẻ. */
  ignoreRun: number;
  /** Thứ tự tắt, hiệu ứng nặng trước. */
  order: EffectName[];
}

export function validateAutoQuality(d: AutoQuality): string[] {
  const e: string[] = [];
  for (const k of [
    'slowFrameMs',
    'windowS',
    'cooldownS',
    'graceS',
    'ignoreFrameMs',
    'ignoreRun',
  ] as const) {
    if (!(d[k] > 0)) e.push(`${k} phải > 0`);
  }
  if (!(d.ignoreFrameMs > d.slowFrameMs)) e.push('ignoreFrameMs phải > slowFrameMs');
  const seen = new Set<string>();
  for (const n of d.order) {
    if (!(EFFECT_NAMES as readonly string[]).includes(n)) e.push(`order có tên lạ "${n}"`);
    if (seen.has(n)) e.push(`order trùng "${n}"`);
    seen.add(n);
  }
  return e;
}

export function loadAutoQuality(raw: unknown, file = 'auto_quality.json'): AutoQuality {
  const o = asObject(raw, file, '$');
  const num = (k: string): number => asNumber(field(o, k, file, '$'), file, `$.${k}`);
  const data: AutoQuality = {
    slowFrameMs: num('slowFrameMs'),
    windowS: num('windowS'),
    cooldownS: num('cooldownS'),
    graceS: num('graceS'),
    ignoreFrameMs: num('ignoreFrameMs'),
    ignoreRun: num('ignoreRun'),
    order: asArray(field(o, 'order', file, '$'), file, '$.order').map(
      (v, i) => asString(v, file, `$.order[${i}]`) as EffectName,
    ),
  };
  const errors = validateAutoQuality(data);
  if (errors.length > 0) throw new Error(`${file}: ${errors.join('; ')}`);
  return data;
}
