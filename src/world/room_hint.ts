import type { RoomData } from '../data_types/room';

/** Những gì còn trong một phòng, để nhắc người chơi khi bước vào (F24 FR7). */
export interface RoomHint {
  found: number;
  total: number;
  /** Số trang nhật ký chưa nhặt. */
  pages: number;
  /** Còn thứ chỉ tới được bằng Bước Sương, bằng Dây Leo Đom Đóm, bằng Ghe Giấy. */
  mist: boolean;
  vine: boolean;
  boat: boolean;
  /** Đèn lồng đã thắp và tổng số trong phòng (F30 FR3). */
  lamps: number;
  lampTotal: number;
}

export function roomHint(
  room: Pick<RoomData, 'letters' | 'trail'>,
  seeds: ReadonlySet<string>,
  letterFound: (pickupId: string) => boolean,
  lampsLit: ReadonlySet<string> = new Set(),
): RoomHint {
  const leftSeeds = room.trail.seeds.filter((s) => !seeds.has(s.id));
  const leftPages = room.letters.filter((l) => !letterFound(l.pickupId));
  const lamps = room.trail.lanterns.filter((l) => l.phase === undefined);
  return {
    lamps: lamps.filter((l) => lampsLit.has(l.id)).length,
    lampTotal: lamps.length,
    boat: leftSeeds.some((s) => s.boat) || leftPages.some((l) => l.boat === true),
    vine: leftSeeds.some((s) => s.vine) || leftPages.some((l) => l.vine === true),
    found: room.trail.seeds.length - leftSeeds.length,
    total: room.trail.seeds.length,
    pages: leftPages.length,
    mist: leftSeeds.some((s) => s.mist) || leftPages.some((l) => l.mist === true),
  };
}

/** Ghép dòng chữ; phòng không có gì để tìm thì chuỗi rỗng. */
export function roomHintText(h: RoomHint, text: (key: string) => string): string {
  const parts: string[] = [];
  if (h.total > 0 && h.found === h.total && h.pages === 0 && h.lamps === h.lampTotal)
    return text('ui.hint.done');
  if (h.total > 0) {
    parts.push(
      text('ui.hint.seeds').replace('{n}', String(h.found)).replace('{total}', String(h.total)),
    );
  }
  if (h.lampTotal > 0) {
    parts.push(
      text('ui.hint.lanterns')
        .replace('{n}', String(h.lamps))
        .replace('{total}', String(h.lampTotal)),
    );
  }
  if (h.pages > 0) parts.push(text('ui.hint.page'));
  if (h.mist) parts.push(text('ui.hint.mist'));
  if (h.vine) parts.push(text('ui.hint.vine'));
  if (h.boat) parts.push(text('ui.hint.boat'));
  return parts.join('  ·  ');
}
