import { describe, expect, it } from 'vitest';
import plainJson from '../../../data/rooms/f01b_test_room.json';
import roomJson from '../../../data/rooms/f02a_test_room.json';
import { loadRoom } from '../../../src/data_types/room';
import { createEnemy, ENEMY_KINDS } from '../../../src/enemies/enemy_registry';

describe('RoomData.enemies và registry (F4a T5)', () => {
  it('F4A-TC-12 hai phòng thử có quái hợp lệ và mọi kind tạo được', () => {
    for (const [raw, name] of [
      [plainJson, 'f01b_test_room.json'],
      [roomJson, 'f02a_test_room.json'],
    ] as const) {
      const room = loadRoom(raw, name);
      expect(room.enemies.length).toBeGreaterThan(0);
      for (const e of room.enemies) {
        expect(ENEMY_KINDS).toContain(e.kind);
        expect(createEnemy(e.id, e.kind, e.x, e.y).id).toBe(e.id);
      }
    }
  });

  it('F4A-TC-12 phòng cũ không có enemies vẫn nạp, mặc định rỗng', () => {
    const { enemies: _e, ...old } = roomJson as Record<string, unknown>;
    expect(loadRoom(old, 'old.json').enemies).toEqual([]);
  });

  it('F4A-TC-12 enemies sai kiểu bị từ chối kèm đường dẫn; kind lạ bị từ chối khi tạo', () => {
    expect(() =>
      loadRoom({ ...roomJson, enemies: [{ id: 'a', kind: 'k', x: 'z', y: 1 }] }, 'bad.json'),
    ).toThrow(/enemies\[0\]\.x/);
    expect(() => createEnemy('a', 'khong_co', 0, 0)).toThrow(/khong_co/);
  });
});
