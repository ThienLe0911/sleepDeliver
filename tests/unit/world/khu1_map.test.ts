import { describe, expect, it } from 'vitest';
import lettersJson from '../../../data/letters/letters.json';
import mistJson from '../../../data/player/mist_step_tuning.json';
import playerJson from '../../../data/player/player_tuning.json';
import travelJson from '../../../data/world/room_travel_tuning.json';
import worldJson from '../../../data/world/world_map.json';
import { hasKey } from '../../../src/core/i18n/text';
import { loadLetters } from '../../../src/data_types/letter_data';
import { loadMistStepTuning } from '../../../src/data_types/mist_step_tuning';
import { loadPlayerTuning } from '../../../src/data_types/player_tuning';
import { loadRoomTravelTuning } from '../../../src/data_types/room_travel_tuning';
import { loadWorldMap, validateWorldMap } from '../../../src/data_types/world_map';
import { canReach, deriveReach, reachableSurfaces } from '../../../src/world/path_reachability';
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
const travel = loadRoomTravelTuning(travelJson);
const reach = deriveReach(loadPlayerTuning(playerJson), loadMistStepTuning(mistJson));
const rooms = [...reg.all.values()];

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

describe('Tính khả thi (F10b T1, T3)', () => {
  it('F10B-TC-01 tầm nhảy suy từ tuning thật', () => {
    expect(reach.jumpDistancePx).toBeGreaterThan(200);
    expect(reach.jumpDistancePx).toBeLessThan(400);
    expect(reach.jumpHeightPx).toBe(260);
    expect(reach.dashDistancePx).toBe(380);
  });

  const room = (solids: { x: number; y: number; w: number; h: number }[]) =>
    ({ solids }) as unknown as Parameters<typeof reachableSurfaces>[0];
  const ground = { x: 0, y: 1000, w: 500, h: 50 };
  const margin = travel.reachMargin;

  it('F10B-TC-01 khe nhỏ nhảy được; khe lớn hơn nhảy nhưng trong Bước Sương chỉ khi có Bước Sương', () => {
    const near = { x: 500 + 150, y: 1000, w: 300, h: 20 };
    const mid = { x: 500 + 420, y: 1000, w: 300, h: 20 };
    const far = { x: 500 + 900, y: 1000, w: 300, h: 20 };
    const r = room([ground, near, mid, far]);
    const from = { x: 100, y: 1000 };
    expect(canReach(r, from, { x: 700, y: 1000 }, reach, margin, false)).toBe(true);
    expect(canReach(r, from, { x: 950, y: 1000 }, reach, margin, false)).toBe(true); // qua near
    const onlyMid = room([ground, mid]);
    expect(canReach(onlyMid, from, { x: 1100, y: 1000 }, reach, margin, false)).toBe(false);
    expect(canReach(onlyMid, from, { x: 1100, y: 1000 }, reach, margin, true)).toBe(true);
    const onlyFar = room([ground, far]);
    expect(canReach(onlyFar, from, { x: 1600, y: 1000 }, reach, margin, true)).toBe(false);
  });

  it('F10B-TC-01 bệ quá cao không lên được; điểm không đứng trên bề mặt nào thì false', () => {
    const high = { x: 100, y: 1000 - 400, w: 300, h: 20 };
    const r = room([ground, high]);
    expect(canReach(r, { x: 100, y: 1000 }, { x: 200, y: 600 }, reach, margin, true)).toBe(false);
    expect(canReach(r, { x: 100, y: 1000 }, { x: 200, y: 123 }, reach, margin, true)).toBe(false);
    expect(reachableSurfaces(r, { x: 9999, y: 1 }, reach, margin, true).size).toBe(0);
  });

  const lettersAt = (): { roomId: string; pickupId: string; x: number; y: number }[] =>
    rooms.flatMap((r) => r.letters.map((l) => ({ roomId: r.id, ...l })));

  it('F10B-TC-04 mọi thư thường tới được không cần Bước Sương; chỉ letter_umbrella cần', () => {
    const umbrella = letters.find((l) => l.id === 'letter_umbrella')!;
    for (const l of lettersAt()) {
      const r = reg.get(l.roomId);
      const start = (r.entries[0] ?? { x: r.spawn.x, y: r.spawn.y }) as { x: number; y: number };
      const plain = canReach(r, start, l, reach, travel.reachMargin, false);
      const mist = canReach(r, start, l, reach, travel.reachMargin, true);
      if (l.pickupId === umbrella.pickupId) {
        expect(plain, `${l.pickupId} không được tới được nếu thiếu Bước Sương`).toBe(false);
        expect(mist, `${l.pickupId} tới được khi có Bước Sương`).toBe(true);
      } else {
        expect(plain, `${l.pickupId} phải tới được không cần Bước Sương`).toBe(true);
      }
    }
  });

  it('F10B-TC-04 cửa thoát chạm mặt đất tới được từ điểm vào của từng phòng', () => {
    for (const r of rooms) {
      const floor = r.solids.find((s) => s.y === r.spawn.y)!;
      for (const en of r.entries) {
        for (const x of r.exits) {
          const foot = { x: x.rect.x + x.rect.w / 2, y: floor.y };
          expect(
            canReach(r, en, foot, reach, travel.reachMargin, false),
            `${r.id}: ${en.id} → ${x.id}`,
          ).toBe(true);
        }
      }
    }
  });

  it('F10B-TC-04 bệ của khu 1 không có bệ mồ côi (trừ chuỗi bí mật)', () => {
    for (const r of rooms) {
      if (r.id === 'f07_boss_arena') continue;
      const start = r.entries[0] ?? r.spawn;
      const list = reachableSurfaces(
        r,
        start as { x: number; y: number },
        reach,
        travel.reachMargin,
        false,
      );
      const platformIdx = r.solids.map((s, i) => ({ s, i })).filter(({ s }) => s.h === 20);
      for (const { s, i } of platformIdx) {
        const secret = r.letters.some(
          (l) => l.pickupId === 'pickup_4' && l.x >= s.x && l.x <= s.x + s.w,
        );
        if (secret) expect(list.has(i), `${r.id} bệ bí mật`).toBe(false);
        else expect(list.has(i), `${r.id} bệ (${s.x},${s.y})`).toBe(true);
      }
    }
  });
});
