import { describe, expect, it } from 'vitest';
import plainJson from '../../../data/rooms/f01b_test_room.json';
import { loadRoom } from '../../../src/data_types/room';

const base = structuredClone(plainJson) as Record<string, unknown>;
const withExtra = (extra: Record<string, unknown>): unknown => ({ ...base, ...extra });
const entry = { id: 'e1', x: 100, y: 1270, facing: 1 };
const exit = { id: 'x1', rect: { x: 0, y: 0, w: 10, h: 10 }, toRoom: 'b', toEntry: 'e1' };

describe('RoomData entries/exits (F10a T1)', () => {
  it('F10A-TC-01 phòng cũ không có entries/exits vẫn hợp lệ', () => {
    const r = loadRoom(base, 'f01b');
    expect(r.entries).toEqual([]);
    expect(r.exits).toEqual([]);
  });

  it('F10A-TC-01 đọc đúng entries và exits', () => {
    const r = loadRoom(withExtra({ entries: [entry], exits: [exit] }), 'r');
    expect(r.entries).toEqual([entry]);
    expect(r.exits[0]).toMatchObject({ id: 'x1', toRoom: 'b', toEntry: 'e1' });
  });

  it('F10A-TC-01 lỗi bị báo đúng tên trường', () => {
    expect(() => loadRoom(withExtra({ entries: [entry, { ...entry, y: 5 }] }), 'r')).toThrow(
      /entries\[1\]\.id trùng/,
    );
    expect(() => loadRoom(withExtra({ exits: [exit, exit] }), 'r')).toThrow(/exits\[1\]\.id trùng/);
    expect(() =>
      loadRoom(withExtra({ exits: [{ ...exit, rect: { x: 0, y: 0, w: 0, h: 10 } }] }), 'r'),
    ).toThrow(/exits\[0\]\.rect w và h/);
    expect(() => loadRoom(withExtra({ entries: [{ ...entry, facing: 2 }] }), 'r')).toThrow(
      /entries\[0\]\.facing/,
    );
    const { toEntry: _drop, ...noEntry } = exit;
    expect(() => loadRoom(withExtra({ exits: [noEntry] }), 'r')).toThrow(/toEntry/);
  });
});
