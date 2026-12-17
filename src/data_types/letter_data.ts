import { asArray, asObject, asString, field } from '../core/data/validate';

export interface LetterData {
  id: string;
  zoneId: string;
  titleKey: string;
  bodyKey: string;
  /** Để trống trong slice (GDD: gửi đúng người nhận nằm ngoài slice). */
  recipientId: string;
  pickupId: string;
}

/** Trả danh sách lỗi (mỗi lỗi nêu tên trường). Rỗng nghĩa là hợp lệ. */
export function validateLetters(letters: LetterData[], hasKey: (key: string) => boolean): string[] {
  const e: string[] = [];
  const ids = new Set<string>();
  const pickups = new Set<string>();
  letters.forEach((l, i) => {
    const q = `letters[${i}]`;
    if (l.id === '') e.push(`${q}.id không được rỗng`);
    else if (ids.has(l.id)) e.push(`${q}.id trùng "${l.id}"`);
    ids.add(l.id);
    if (l.pickupId === '') e.push(`${q}.pickupId không được rỗng`);
    else if (pickups.has(l.pickupId)) e.push(`${q}.pickupId trùng "${l.pickupId}"`);
    pickups.add(l.pickupId);
    if (l.zoneId === '') e.push(`${q}.zoneId không được rỗng`);
    if (!hasKey(l.titleKey)) e.push(`${q}.titleKey thiếu trong text.csv: "${l.titleKey}"`);
    if (!hasKey(l.bodyKey)) e.push(`${q}.bodyKey thiếu trong text.csv: "${l.bodyKey}"`);
  });
  return e;
}

export function loadLetters(
  raw: unknown,
  hasKey: (key: string) => boolean,
  file = 'letters.json',
): LetterData[] {
  const o = asObject(raw, file, '$');
  const letters = asArray(field(o, 'letters', file, '$'), file, '$.letters').map((l, i) => {
    const q = `$.letters[${i}]`;
    const lo = asObject(l, file, q);
    const s = (k: string): string => asString(field(lo, k, file, q), file, `${q}.${k}`);
    return {
      id: s('id'),
      zoneId: s('zoneId'),
      titleKey: s('titleKey'),
      bodyKey: s('bodyKey'),
      recipientId: s('recipientId'),
      pickupId: s('pickupId'),
    };
  });
  const errors = validateLetters(letters, hasKey);
  if (errors.length > 0) throw new Error(`${file}: ${errors.join('; ')}`);
  return letters;
}
