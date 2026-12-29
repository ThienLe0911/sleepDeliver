import { describe, expect, it } from 'vitest';
import lettersJson from '../../../data/letters/letters.json';
import worldJson from '../../../data/world/world_map.json';
import { hasKey } from '../../../src/core/i18n/text';
import { loadLetters } from '../../../src/data_types/letter_data';
import { loadWorldMap, validateWorldMap } from '../../../src/data_types/world_map';
import { RoomRegistry } from '../../../src/world/room_registry';

const files = import.meta.glob('../../../data/rooms/*.json', {
  eager: true,
  import: 'default',
}) as Record<string, unknown>;
const byFile: Record<string, unknown> = {};
for (const [path, raw] of Object.entries(files)) byFile[path.split('/').pop()!] = raw;

const map = loadWorldMap(worldJson);
const reg = new RoomRegistry(map, byFile);
const letters = loadLetters(lettersJson, hasKey);
const rooms = reg.inZone('zone_rain_station');

describe('Bản đồ Khu 1 (F10b T1, T3)', () => {
  it('F10B-TC-02 hợp lệ theo validateWorldMap (cửa, id, tới được, thư đặt đúng một lần)', () => {
    expect(validateWorldMap(map, reg.all, letters)).toEqual([]);
  });

  it('F10B-TC-02 đủ 7 phòng, 2 ghế đá, 5 thư, đúng một boss', () => {
    expect(rooms).toHaveLength(7);
    expect(rooms.flatMap((r) => r.benches)).toHaveLength(2);
    expect(rooms.flatMap((r) => r.letters)).toHaveLength(5);
    expect(rooms.filter((r) => r.boss)).toHaveLength(1);
  });

  it('F10B-TC-02 mỗi loại quái ở ít nhất 2 phòng, không có idle_test, kind có trong data/enemies', () => {
    const where = new Map<string, Set<string>>();
    for (const r of rooms) {
      for (const e of r.enemies) {
        if (!where.has(e.kind)) where.set(e.kind, new Set());
        where.get(e.kind)!.add(r.id);
      }
    }
    for (const kind of ['crow', 'ticket_swarm', 'passenger']) {
      expect(where.get(kind)?.size ?? 0, kind).toBeGreaterThanOrEqual(2);
    }
    expect([...where.keys()].sort()).toEqual(['crow', 'passenger', 'ticket_swarm']);
  });

  it('F10B-TC-03 mỗi phòng: cùng khu, có parallax, camera zone, có đèn, id quái duy nhất', () => {
    for (const r of rooms) {
      expect(r.zoneId, r.id).toBe('zone_rain_station');
      expect(r.visual, r.id).toBeDefined();
      expect(r.cameraZones.length, r.id).toBeGreaterThan(0);
      expect(r.lights.length, r.id).toBeGreaterThan(0);
      expect(new Set(r.lights.map((l) => l.id)).size, r.id).toBe(r.lights.length);
      const ids = r.enemies.map((e) => e.id);
      expect(new Set(ids).size, r.id).toBe(ids.length);
    }
  });

  it('F10B-TC-03 điểm vào và cửa nằm trong phòng, điểm vào đứng trên mặt đất', () => {
    for (const r of rooms) {
      for (const en of r.entries) {
        expect(en.x, `${r.id}.${en.id}`).toBeGreaterThan(0);
        expect(en.x, `${r.id}.${en.id}`).toBeLessThan(r.widthPx);
        const onGround = r.solids.some((s) => en.x >= s.x && en.x <= s.x + s.w && s.y === en.y);
        expect(onGround, `${r.id}.${en.id}`).toBe(true);
      }
      for (const x of r.exits) {
        expect(x.rect.x + x.rect.w, `${r.id}.${x.id}`).toBeLessThanOrEqual(r.widthPx);
        for (const en of r.entries) {
          const inside =
            en.x >= x.rect.x &&
            en.x <= x.rect.x + x.rect.w &&
            en.y >= x.rect.y &&
            en.y <= x.rect.y + x.rect.h;
          expect(inside, `điểm vào ${en.id} nằm trong cửa ${x.id} của ${r.id}`).toBe(false);
        }
      }
    }
  });
});
