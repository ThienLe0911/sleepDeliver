import { describe, expect, it } from 'vitest';
import { explore } from './trail_explorer';
import { describeTrailRooms, FOREST, reg } from './trail_rooms_spec';

describeTrailRooms(['r4_ham_nuoc', 'r5_cau_vuot', 'r6_tien_sanh_soat_ve']);

describe('Hạt mơ cả rừng (F23 AC4)', () => {
  it('F23-TC-09 cả rừng có 60 hạt mơ, đúng bốn hạt cần Bước Sương, id không trùng', () => {
    const seeds = FOREST.flatMap((r) => r.trail.seeds);
    expect(seeds).toHaveLength(60);
    expect(new Set(seeds.map((s) => s.id)).size).toBe(60);
    expect(seeds.filter((s) => s.mist)).toHaveLength(4);
  });

  it('F10B-TC-04 đấu trường: trang nhật ký và cửa quay lại tới được từ cửa vào', () => {
    const arena = reg.get('f07_boss_arena');
    const r = explore(arena, arena.entries[0]!, ['ability_firefly_wings']);
    expect([...r.letters]).toEqual(arena.letters.map((l) => l.pickupId));
    expect([...r.exits]).toContain('to_prev');
  });

  it('F24-TC-03 hạ trùm xong đứng ở đảo nào cũng tới được Cổng Nguyệt', () => {
    const arena = reg.get('f07_boss_arena');
    for (const island of arena.solids.filter((s) => s.y === 1270 && s.x >= 4000)) {
      const at = { x: island.x + island.w / 2, y: island.y };
      const r = explore(arena, at, ['ability_firefly_wings', 'ability_mist_step']);
      expect([...r.exits], `đảo ${island.x}`).toContain('to_moon');
    }
  });
});
