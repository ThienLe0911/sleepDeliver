import { describe, expect, it } from 'vitest';
import plainJson from '../../../data/rooms/f01b_test_room.json';
import { loadRoom, type RoomData } from '../../../src/data_types/room';
import type { LetterData } from '../../../src/data_types/letter_data';
import { loadWorldMap, validateWorldMap } from '../../../src/data_types/world_map';
import { RoomRegistry } from '../../../src/world/room_registry';

const blank = (id: string, extra: Partial<RoomData> = {}): RoomData => ({
  ...loadRoom(plainJson, id),
  id,
  enemies: [],
  benches: [],
  letters: [],
  entries: [],
  exits: [],
  ...extra,
});
const door = (to: string, toEntry = 'from_prev') => ({
  id: `to_${to}`,
  rect: { x: 0, y: 0, w: 10, h: 10 },
  toRoom: to,
  toEntry,
  whenAsleep: false,
});
const entry = (id: string) => ({ id, x: 100, y: 1270, facing: 1 as const });
const letter = (id: string, pickupId: string): LetterData => ({
  id,
  zoneId: 'z',
  titleKey: 't',
  bodyKey: 'b',
  recipientId: '',
  pickupId,
});

function validMap() {
  const a = blank('a', {
    exits: [door('b', 'from_a')],
    entries: [entry('from_b')],
    letters: [{ pickupId: 'p1', x: 1, y: 1 }],
    benches: [{ id: 'bench_a', x: 1, y: 1 }],
  });
  const b = blank('b', { exits: [door('a', 'from_b')], entries: [entry('from_a')] });
  const rooms = new Map([
    ['a', a],
    ['b', b],
  ]);
  return { map: { startRoom: 'a', rooms: [] as { id: string; file: string }[] }, rooms };
}
const letters = [letter('l1', 'p1')];

describe('validateWorldMap (F10a T2)', () => {
  it('F10A-TC-02 bản đồ đúng hợp lệ', () => {
    const { map, rooms } = validMap();
    map.rooms = [
      { id: 'a', file: 'a.json' },
      { id: 'b', file: 'b.json' },
    ];
    expect(validateWorldMap(map, rooms, letters)).toEqual([]);
  });

  const check = (mutate: (m: ReturnType<typeof validMap>) => void, expected: RegExp): void => {
    const v = validMap();
    v.map.rooms = [
      { id: 'a', file: 'a.json' },
      { id: 'b', file: 'b.json' },
    ];
    mutate(v);
    expect(validateWorldMap(v.map, v.rooms, letters).join(' | ')).toMatch(expected);
  };

  it('F10A-TC-02 cửa tới phòng lạ', () => {
    check((v) => (v.rooms.get('a')!.exits[0]!.toRoom = 'zzz'), /toRoom "zzz"/);
  });
  it('F10A-TC-02 cửa tới điểm vào lạ', () => {
    check((v) => (v.rooms.get('a')!.exits[0]!.toEntry = 'khong_co'), /toEntry "khong_co"/);
  });
  it('F10A-TC-02 thiếu cửa ngược', () => {
    check((v) => (v.rooms.get('b')!.exits = []), /không có cửa ngược/);
  });
  it('F10A-TC-02 id phòng trùng, ghế trùng', () => {
    check((v) => v.map.rooms.push({ id: 'a', file: 'a.json' }), /id phòng trùng/);
    check(
      (v) => v.rooms.get('b')!.benches.push({ id: 'bench_a', x: 1, y: 1 }),
      /ghế đá "bench_a" trùng/,
    );
  });
  it('F10A-TC-02 phòng mồ côi', () => {
    const v = validMap();
    v.rooms.set('c', blank('c'));
    v.map.rooms = [
      { id: 'a', file: 'a.json' },
      { id: 'b', file: 'b.json' },
      { id: 'c', file: 'c.json' },
    ];
    expect(validateWorldMap(v.map, v.rooms, letters).join(' | ')).toMatch(/"c" không tới được/);
  });
  it('F10A-TC-02 thư thiếu, trùng, lạ', () => {
    check((v) => (v.rooms.get('a')!.letters = []), /\(p1\) được đặt 0 lần/);
    check(
      (v) => v.rooms.get('b')!.letters.push({ pickupId: 'p1', x: 1, y: 1 }),
      /\(p1\) được đặt 2 lần/,
    );
    check(
      (v) => v.rooms.get('b')!.letters.push({ pickupId: 'la', x: 1, y: 1 }),
      /pickupId lạ "la"/,
    );
  });
  it('F10A-TC-02 startRoom không có; id file khác id bản đồ', () => {
    check((v) => (v.map.startRoom = 'q'), /startRoom "q"/);
    check((v) => (v.rooms.get('a')!.id = 'khac'), /khác id bản đồ/);
  });
});

describe('RoomRegistry (F10a T2)', () => {
  it('F10A-TC-02 dựng từ file, tra phòng và ghế, báo thiếu file', () => {
    const map = loadWorldMap({
      startRoom: 'f01b_test_room',
      rooms: [{ id: 'f01b_test_room', file: 'f01b.json' }],
    });
    const reg = new RoomRegistry(map, { 'f01b.json': plainJson });
    expect(reg.get('f01b_test_room').id).toBe('f01b_test_room');
    expect(reg.roomOfBench('bench_test_1')?.id).toBe('f01b_test_room');
    expect(reg.roomOfBench('nope')).toBeNull();
    expect(() => reg.get('x')).toThrow(/Không có phòng/);
    expect(() => new RoomRegistry(map, {})).toThrow(/f01b\.json/);
    expect(() => loadWorldMap({ rooms: [] })).toThrow(/startRoom/);
  });
});
