import { asArray, asObject, asString, field } from '../core/data/validate';
import type { LetterData } from './letter_data';
import type { RoomData } from './room';

export interface WorldMapRoom {
  id: string;
  /** Tên file trong `data/rooms/` (không có đường dẫn). */
  file: string;
}

export interface WorldMapData {
  startRoom: string;
  rooms: WorldMapRoom[];
}

export function loadWorldMap(raw: unknown, file = 'world_map.json'): WorldMapData {
  const o = asObject(raw, file, '$');
  return {
    startRoom: asString(field(o, 'startRoom', file, '$'), file, '$.startRoom'),
    rooms: asArray(field(o, 'rooms', file, '$'), file, '$.rooms').map((r, i) => {
      const q = `$.rooms[${i}]`;
      const ro = asObject(r, file, q);
      return {
        id: asString(field(ro, 'id', file, q), file, `${q}.id`),
        file: asString(field(ro, 'file', file, q), file, `${q}.file`),
      };
    }),
  };
}

/**
 * Kiểm chéo bản đồ (F10a FR2): cửa trỏ đúng và có cửa ngược, id không trùng, mọi phòng tới được
 * từ phòng đầu, mỗi lá thư đặt đúng một lần. Trả danh sách lỗi (rỗng nếu hợp lệ).
 */
export function validateWorldMap(
  map: WorldMapData,
  rooms: ReadonlyMap<string, RoomData>,
  letters: readonly LetterData[],
): string[] {
  const e: string[] = [];
  const ids = new Set<string>();
  for (const r of map.rooms) {
    if (ids.has(r.id)) e.push(`rooms: id phòng trùng "${r.id}"`);
    ids.add(r.id);
    const room = rooms.get(r.id);
    if (!room) e.push(`rooms: phòng "${r.id}" không có dữ liệu`);
    else if (room.id !== r.id) e.push(`rooms: id trong file "${room.id}" khác id bản đồ "${r.id}"`);
  }
  if (!ids.has(map.startRoom)) e.push(`startRoom "${map.startRoom}" không có trong rooms`);

  const benchIds = new Set<string>();
  const pickupCount = new Map<string, number>();
  for (const r of map.rooms) {
    const room = rooms.get(r.id);
    if (!room) continue;
    for (const b of room.benches) {
      if (benchIds.has(b.id)) e.push(`ghế đá "${b.id}" trùng giữa các phòng`);
      benchIds.add(b.id);
    }
    for (const p of room.letters)
      pickupCount.set(p.pickupId, (pickupCount.get(p.pickupId) ?? 0) + 1);
    for (const x of room.exits) {
      const to = rooms.get(x.toRoom);
      if (!to || !ids.has(x.toRoom)) {
        e.push(`${r.id}.exits[${x.id}]: toRoom "${x.toRoom}" không có trong bản đồ`);
        continue;
      }
      if (!to.entries.some((en) => en.id === x.toEntry)) {
        e.push(`${r.id}.exits[${x.id}]: toEntry "${x.toEntry}" không có ở phòng ${x.toRoom}`);
        continue;
      }
      // Cổng Nguyệt là lối về một chiều (F24 FR6).
      if (x.whenAsleep) continue;
      const back = to.exits.some((y) => y.toRoom === r.id);
      if (!back) e.push(`${r.id}.exits[${x.id}]: phòng ${x.toRoom} không có cửa ngược về ${r.id}`);
    }
  }
  for (const l of letters) {
    const n = pickupCount.get(l.pickupId) ?? 0;
    if (n !== 1) e.push(`thư "${l.id}" (${l.pickupId}) được đặt ${n} lần, phải đúng 1`);
  }
  for (const [pickupId] of pickupCount) {
    if (!letters.some((l) => l.pickupId === pickupId)) e.push(`pickupId lạ "${pickupId}"`);
  }

  // Tới được từ startRoom.
  const seen = new Set<string>();
  const queue = [map.startRoom];
  while (queue.length > 0) {
    const id = queue.pop()!;
    if (seen.has(id)) continue;
    seen.add(id);
    for (const x of rooms.get(id)?.exits ?? []) queue.push(x.toRoom);
  }
  for (const id of ids)
    if (!seen.has(id)) e.push(`phòng "${id}" không tới được từ ${map.startRoom}`);
  return e;
}
