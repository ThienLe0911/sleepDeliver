import { asArray, asNumber, asObject, asString, field } from '../core/data/validate';

export interface CaptionData {
  /** Lam đi tới hoành độ này thì câu được xếp hàng. */
  x: number;
  key: string;
  /** Bản cho màn cảm ứng (không nhắc tên phím). */
  touchKey?: string;
  /** Chỉ kích hoạt khi chân Lam ở trong khoảng cao độ này (phòng nhiều tầng, F24). */
  minY?: number;
  maxY?: number;
  /** Ghi đè `windowPx` chung cho câu này. */
  windowPx?: number;
  /** Chỉ kích hoạt khi khu đã ngủ. */
  asleep?: true;
  /** Chỉ kích hoạt khi khu còn thức (câu tả trùm đang thức). */
  awake?: true;
}

/** Lời dẫn dọc đường (F22 FR7): theo id phòng, xếp theo `x` tăng dần. */
export interface CaptionSet {
  rooms: Record<string, CaptionData[]>;
  /** Rời xa sớm thì câu vẫn hiện đủ ngần này giây (F39 FR3). */
  showS: number;
  gapS: number;
  fadeS: number;
  /** Chỉ kích hoạt khi Lam còn trong khoảng này sau mốc (vào phòng từ đầu kia thì không dội cả loạt). */
  windowPx: number;
  /** Ra khỏi khoảng trên thêm ngần này mới tính là rời xa. */
  leavePx: number;
}

export function loadCaptions(
  raw: unknown,
  hasKey: (key: string) => boolean,
  file = 'captions.json',
): CaptionSet {
  const root = asObject(raw, file, '$');
  const n = (k: string): number => asNumber(field(root, k, file, '$'), file, `$.${k}`);
  const errors: string[] = [];
  const rooms: Record<string, CaptionData[]> = {};
  for (const [id, list] of Object.entries(
    asObject(field(root, 'rooms', file, '$'), file, '$.rooms'),
  )) {
    const path = `$.rooms.${id}`;
    let last = Number.NEGATIVE_INFINITY;
    rooms[id] = asArray(list, file, path).map((v, i): CaptionData => {
      const p = `${path}[${i}]`;
      const o = asObject(v, file, p);
      const c: CaptionData = {
        x: asNumber(field(o, 'x', file, p), file, `${p}.x`),
        key: asString(field(o, 'key', file, p), file, `${p}.key`),
      };
      if ('touchKey' in o) c.touchKey = asString(o['touchKey'], file, `${p}.touchKey`);
      for (const k of ['minY', 'maxY', 'windowPx'] as const)
        if (k in o) c[k] = asNumber(o[k], file, `${p}.${k}`);
      if (o['asleep'] === true) c.asleep = true;
      if (o['awake'] === true) c.awake = true;
      if (c.x <= last) errors.push(`${p}.x: phải tăng dần`);
      last = c.x;
      for (const k of [c.key, c.touchKey]) {
        if (k !== undefined && !hasKey(k)) errors.push(`${p}.key: "${k}" không có trong text.csv`);
      }
      return c;
    });
  }
  const set = {
    rooms,
    showS: n('showS'),
    gapS: n('gapS'),
    fadeS: n('fadeS'),
    windowPx: n('windowPx'),
    leavePx: n('leavePx'),
  };
  if (!(set.showS > 0)) errors.push('$.showS: phải > 0');
  if (!(set.fadeS > 0 && set.fadeS < set.showS)) errors.push('$.fadeS: phải > 0 và < showS');
  if (!(set.leavePx >= 0)) errors.push('$.leavePx: phải >= 0');
  if (!(set.gapS >= 0)) errors.push('$.gapS: phải >= 0');
  if (!(set.windowPx > 0)) errors.push('$.windowPx: phải > 0');
  if (errors.length > 0) throw new Error(`${file}: ${errors.join('; ')}`);
  return set;
}
