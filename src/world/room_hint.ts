import type { RoomData } from '../data_types/room';

/** Những gì còn trong một phòng, để nhắc người chơi khi bước vào (F24 FR7). */
export interface RoomHint {
  found: number;
  total: number;
  /** Số trang nhật ký chưa nhặt. */
  pages: number;
  /** Còn thứ chỉ tới được bằng Bước Sương. */
  mist: boolean;
}

export function roomHint(
  room: Pick<RoomData, 'letters' | 'trail'>,
  seeds: ReadonlySet<string>,
  letterFound: (pickupId: string) => boolean,
): RoomHint {
  const leftSeeds = room.trail.seeds.filter((s) => !seeds.has(s.id));
  const leftPages = room.letters.filter((l) => !letterFound(l.pickupId));
  return {
    found: room.trail.seeds.length - leftSeeds.length,
    total: room.trail.seeds.length,
    pages: leftPages.length,
    mist: leftSeeds.some((s) => s.mist) || leftPages.some((l) => l.mist === true),
  };
}

/** Ghép dòng chữ; phòng không có gì để tìm thì chuỗi rỗng. */
export function roomHintText(h: RoomHint, text: (key: string) => string): string {
  const parts: string[] = [];
  if (h.total > 0 && h.found === h.total && h.pages === 0) return text('ui.hint.done');
  if (h.total > 0) {
    parts.push(
      text('ui.hint.seeds').replace('{n}', String(h.found)).replace('{total}', String(h.total)),
    );
  }
  if (h.pages > 0) parts.push(text('ui.hint.page'));
  if (h.mist) parts.push(text('ui.hint.mist'));
  return parts.join('  ·  ');
}
