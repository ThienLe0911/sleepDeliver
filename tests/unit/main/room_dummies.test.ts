import { describe, expect, it } from 'vitest';
import plainJson from '../../../data/rooms/f01b_test_room.json';
import roomJson from '../../../data/rooms/f02a_test_room.json';
import { loadRoom } from '../../../src/data_types/room';

describe('hình nộm trong phòng thử (F3A-TC-25)', () => {
  it('F3A-TC-25 hai phòng thử nạp được và có hình nộm đứng yên lẫn ra đòn', () => {
    for (const [raw, name] of [
      [plainJson, 'f01b_test_room.json'],
      [roomJson, 'f02a_test_room.json'],
    ] as const) {
      const room = loadRoom(raw, name);
      expect(room.dummies.length).toBeGreaterThanOrEqual(2);
      expect(room.dummies.some((d) => d.attacks)).toBe(true);
      expect(room.dummies.some((d) => !d.attacks)).toBe(true);
      expect(new Set(room.dummies.map((d) => d.id)).size).toBe(room.dummies.length);
    }
  });

  it('F3A-TC-25 phòng không có trường dummies vẫn nạp được, mặc định rỗng', () => {
    const { dummies: _drop, ...old } = roomJson as Record<string, unknown>;
    expect(loadRoom(old, 'old.json').dummies).toEqual([]);
  });

  it('F3A-TC-25 dummies sai kiểu bị từ chối kèm đường dẫn', () => {
    expect(() =>
      loadRoom({ ...roomJson, dummies: [{ id: 'x', x: 'a', y: 1 }] }, 'bad.json'),
    ).toThrow(/dummies\[0\]\.x/);
  });
});
