import { describe, expect, it, vi } from 'vitest';
import worldJson from '../../../data/world/world_map.json';
import { loadWorldMap } from '../../../src/data_types/world_map';
import { RoomRegistry } from '../../../src/world/room_registry';
import { explore } from './trail_explorer';

const files = import.meta.glob('../../../data/rooms/*.json', {
  eager: true,
  import: 'default',
}) as Record<string, unknown>;
const byFile: Record<string, unknown> = {};
for (const [path, raw] of Object.entries(files)) byFile[path.split('/').pop()!] = raw;
export const reg = new RoomRegistry(loadWorldMap(worldJson), byFile);

const WINGS = 'ability_firefly_wings';
const MIST = 'ability_mist_step';
const VINE = 'ability_firefly_vine';
const BOAT = 'ability_paper_boat';
export const FOREST = reg.inZone('zone_rain_station').filter((r) => r.boss === undefined);
/** Khu 2, Rừng Đèn Lồng Rêu (F30). */
export const MOSS = reg.inZone('zone_lantern_moss');
/** Khu 3, Chợ Nổi Hoàng Hôn (F33). */
export const DUSK = reg.inZone('zone_dusk_market');
/** Dò đường chạy vài giây một phòng; máy CI chậm hơn. */
const SLOW_MS = 90000;
/** Phòng có tán cây lên được khi chưa có Cánh Đom Đóm (F24 FR2). */
const FIRST_CLIMB_FREE = ['r1_sanh_ve', 'r2_san_ga_mot'];
/** Kỹ năng có trong tay khi tới phòng lần đầu. */
const FIRST_VISIT: Record<string, string[]> = {
  r1_sanh_ve: [],
  r2_san_ga_mot: [],
  r3_hanh_lang_cho: [],
};

/** Ca F23-TC-09, TC-10 cho các phòng `ids`; chia hai file để Vitest chạy song song. */
export function describeTrailRooms(ids: readonly string[]): void {
  vi.setConfig({ testTimeout: SLOW_MS });
  describe('Đường rừng đi được thật (F23 AC4, AC5)', () => {
    for (const room of FOREST.filter((r) => ids.includes(r.id))) {
      const entries =
        room.entries.length > 1 ? room.entries : [{ id: 'spawn', ...room.spawn }, ...room.entries];
      const first = FIRST_VISIT[room.id] ?? [WINGS];

      it(`F10B-TC-04 F23-TC-09 ${room.id}: lần đầu đi từ cửa vào tới cửa sau bằng kỹ năng đang có`, () => {
        const r = explore(room, entries[0]!, first);
        const relics = room.trail.relics.map((x) => x.ability);
        expect([...r.relics]).toEqual(relics);
        if (FIRST_CLIMB_FREE.includes(room.id)) expect(r.charms.size, 'bùa').toBe(1);
        // Kỹ năng trong phòng phải nhặt được trước chỗ cần tới nó.
        const after = relics.length > 0 ? explore(room, entries[0]!, [...first, ...relics]) : r;
        expect([...after.exits]).toContain('to_next');
      });

      it(`F23-TC-09 F25-TC-01 F25-TC-03 F25-TC-04 ${room.id}: có Cánh Đom Đóm thì đi được cả hai chiều, mọi hạt và trang tới được, trừ chỗ cần Bước Sương`, () => {
        const want = room.trail.seeds.filter((s) => !s.mist).map((s) => s.id);
        const pages = room.letters.filter((l) => !l.mist).map((l) => l.pickupId);
        for (const en of entries) {
          const r = explore(room, en, [WINGS]);
          expect([...r.exits].sort(), en.id).toEqual(room.exits.map((x) => x.id).sort());
          expect([...r.seeds].sort(), en.id).toEqual(want.sort());
          expect([...r.letters].sort(), en.id).toEqual(pages);
          // F25-TC-03, F25-TC-04: không chỗ nào kẹt, hốc giấu bùa tới được.
          expect(r.stuck, `${en.id}: chỗ kẹt`).toEqual([]);
          expect([...r.charms], en.id).toEqual(room.trail.charms.map((c) => c.id));
        }
      });

      it(`F10B-TC-04 F23-TC-09 ${room.id}: có Bước Sương thì tới được hết`, () => {
        const r = explore(room, entries[0]!, [WINGS, MIST]);
        expect([...r.seeds].sort()).toEqual(room.trail.seeds.map((s) => s.id).sort());
        expect(r.stuck, 'chỗ kẹt').toEqual([]);
        expect([...r.letters].sort()).toEqual(room.letters.map((l) => l.pickupId).sort());
        room.solids.forEach((s, i) => {
          if (s.oneWay) expect(r.solids.has(i), `bệ (${s.x},${s.y})`).toBe(true);
        });
      });

      const boughs = room.solids.flatMap((s, i) => (s.bough ? [i] : []));
      if (boughs.length > 0) {
        it(`F24-TC-01 ${room.id}: từ mặt đất leo được lên mọi cành lớn`, () => {
          const able = FIRST_CLIMB_FREE.includes(room.id) ? [] : [WINGS];
          for (const en of entries.filter((e) => e.y > 1300)) {
            const r = explore(room, en, able);
            for (const i of boughs)
              expect(r.solids.has(i), `${en.id} → cành ${room.solids[i]!.x}`).toBe(true);
          }
        });
      }

      it(`F23-TC-10 ${room.id}: chỉ đi bộ thì không tới được cửa bên kia`, () => {
        const r = explore(room, entries[0]!, [], { jump: false });
        expect([...r.exits]).not.toContain('to_next');
      });
    }
  });
}

/** Ca F30-TC-02, F32-TC-03 cho các phòng Khu 2 `ids`; mỗi phòng một file để chạy song song. */
export function describeMossRooms(ids: readonly string[]): void {
  vi.setConfig({ testTimeout: SLOW_MS });
  describe('Đường Rừng Đèn Lồng Rêu đi được thật (F30 AC2, F32 AC3)', () => {
    for (const room of MOSS.filter((r) => ids.includes(r.id))) {
      const names = (list: readonly { id: string }[]): string[] => list.map((s) => s.id).sort();
      const plain = names(room.trail.seeds.filter((s) => !s.vine));

      it(`F30-TC-02 ${room.id}: chưa có dây vẫn qua được, không kẹt; thiếu đúng thứ cần dây`, () => {
        for (const en of room.entries) {
          const r = explore(room, en, [WINGS]);
          expect([...r.exits].sort(), en.id).toEqual(names(room.exits));
          expect([...r.seeds].sort(), en.id).toEqual(plain);
          expect([...r.lanterns].sort(), en.id).toEqual(names(room.trail.lanterns));
          expect([...r.charms].sort(), en.id).toEqual(names(room.trail.charms));
          expect([...r.letters].sort(), en.id).toEqual(
            room.letters.filter((l) => !l.vine).map((l) => l.pickupId),
          );
          expect(r.stuck, `${en.id}: chỗ kẹt`).toEqual([]);
        }
      });

      it(`F32-TC-03 ${room.id}: có dây thì lấy được mọi hạt và trang`, () => {
        const r = explore(room, room.entries[0]!, [WINGS, MIST, VINE]);
        expect([...r.seeds].sort()).toEqual(names(room.trail.seeds));
        expect([...r.letters].sort()).toEqual(room.letters.map((l) => l.pickupId).sort());
        expect(r.stuck, 'chỗ kẹt').toEqual([]);
      });
    }
  });
}

/** Ca F33-TC-02, F35-TC-03 cho một phòng Khu 3; mỗi phòng một file để chạy song song. */
export function describeDuskRoom(id: string): void {
  vi.setConfig({ testTimeout: SLOW_MS });
  const room = DUSK.find((r) => r.id === id)!;
  const names = (list: readonly { id: string }[]): string[] => list.map((s) => s.id).sort();
  /** Kỹ năng của người vừa xong Khu 2. */
  const able = [WINGS, MIST, VINE];

  describe('Đường Chợ Nổi đi được thật (F33 AC2, F35 AC3)', () => {
    it(`F33-TC-02 F35-TC-03 ${id}: chưa có ghe vẫn qua được, không kẹt; thiếu đúng thứ cần ghe`, () => {
      for (const en of room.entries) {
        const r = explore(room, en, able);
        expect([...r.exits].sort(), en.id).toEqual(names(room.exits));
        expect([...r.seeds].sort(), en.id).toEqual(names(room.trail.seeds.filter((s) => !s.boat)));
        expect([...r.lanterns].sort(), en.id).toEqual(names(room.trail.lanterns));
        expect([...r.charms].sort(), en.id).toEqual(names(room.trail.charms));
        expect([...r.letters].sort(), en.id).toEqual(
          room.letters.filter((l) => !l.boat).map((l) => l.pickupId),
        );
        expect(r.stuck, `${en.id}: chỗ kẹt`).toEqual([]);
        room.solids.forEach((s, i) => {
          if (s.oneWay) expect(r.solids.has(i), `bệ (${s.x},${s.y})`).toBe(true);
        });
      }
    });

    it(`F35-TC-03 ${id}: có Ghe Giấy thì lấy được mọi hạt và trang`, () => {
      const r = explore(room, room.entries[0]!, [...able, BOAT]);
      expect([...r.seeds].sort()).toEqual(names(room.trail.seeds));
      expect([...r.letters].sort()).toEqual(room.letters.map((l) => l.pickupId).sort());
      expect(r.stuck, 'chỗ kẹt').toEqual([]);
    });
  });
}
