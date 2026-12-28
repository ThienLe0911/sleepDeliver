import { describe, expect, it } from 'vitest';
import { explore } from './trail_explorer';
import { describeTrailRooms, FOREST, reg } from './trail_rooms_spec';

describeTrailRooms(['r4_ham_nuoc', 'r5_cau_vuot', 'r6_tien_sanh_soat_ve']);

describe('Hạt mơ cả rừng (F23 AC4)', () => {
  it('F23-TC-09 cả rừng có 36 hạt mơ, đúng bốn hạt cần Bước Sương, id không trùng', () => {
    const seeds = FOREST.flatMap((r) => r.trail.seeds);
    expect(seeds).toHaveLength(36);
    expect(new Set(seeds.map((s) => s.id)).size).toBe(36);
    expect(seeds.filter((s) => s.mist)).toHaveLength(4);
  });

  it('F10B-TC-04 đấu trường: trang nhật ký và cửa quay lại tới được từ cửa vào', () => {
    const arena = reg.get('f07_boss_arena');
    const r = explore(arena, arena.entries[0]!, ['ability_firefly_wings']);
    expect([...r.letters]).toEqual(arena.letters.map((l) => l.pickupId));
    expect([...r.exits]).toEqual(arena.exits.map((x) => x.id));
  });
});
