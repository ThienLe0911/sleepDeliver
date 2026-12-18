import { asNumber, asObject, field } from '../core/data/validate';

export interface RoomTravelTuning {
  /** Mờ dần trước khi đổi phòng (giây). */
  fadeOutS: number;
  /** Sáng lại sau khi vào phòng (giây). */
  fadeInS: number;
  /** Sau khi vào phòng, đứng trong cửa ngần này giây thì chưa đi tiếp (tránh nảy qua lại). */
  graceS: number;
  /** Ngưỡng thời gian khởi động lại scene; vượt thì báo (F10 overview Q4). */
  restartBudgetMs: number;
  /** Biên an toàn khi test tính tầm nhảy/Bước Sương của bản đồ (0..0,5). */
  reachMargin: number;
}

const FIELDS: (keyof RoomTravelTuning)[] = [
  'fadeOutS',
  'fadeInS',
  'graceS',
  'restartBudgetMs',
  'reachMargin',
];

export function validateRoomTravelTuning(t: RoomTravelTuning): string[] {
  const e: string[] = [];
  if (!(t.fadeOutS >= 0)) e.push('fadeOutS phải >= 0');
  if (!(t.fadeInS >= 0)) e.push('fadeInS phải >= 0');
  if (!(t.graceS >= 0)) e.push('graceS phải >= 0');
  if (!(t.restartBudgetMs > 0)) e.push('restartBudgetMs phải > 0');
  if (!(t.reachMargin >= 0 && t.reachMargin < 0.5)) e.push('reachMargin phải thuộc [0, 0,5)');
  return e;
}

export function loadRoomTravelTuning(
  raw: unknown,
  file = 'room_travel_tuning.json',
): RoomTravelTuning {
  const o = asObject(raw, file, '$');
  const out = {} as Record<string, number>;
  for (const k of FIELDS) out[k] = asNumber(field(o, k, file, '$'), file, `$.${k}`);
  const t = out as unknown as RoomTravelTuning;
  const errors = validateRoomTravelTuning(t);
  if (errors.length > 0) throw new Error(`${file}: ${errors.join('; ')}`);
  return t;
}
