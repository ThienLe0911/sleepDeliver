import { describe, expect, it } from 'vitest';
import musicJson from '../../../data/audio/music_dusk_market.json';
import trailJson from '../../../data/world/trail_tuning.json';
import worldJson from '../../../data/world/world_map.json';
import type { Solid } from '../../../src/core/physics/solid_world';
import { emptyTrail } from '../../../src/data_types/room_trail';
import { loadTrailTuning } from '../../../src/data_types/trail_tuning';
import { loadWorldMap } from '../../../src/data_types/world_map';
import { roomHint, roomHintText } from '../../../src/world/room_hint';
import { PAPER_BOAT_ABILITY, TrailWorld } from '../../../src/world/trail_world';
import { zoneSkin } from '../../../src/visuals/zone_skin';
import { ALL_ZONES, zoneBundle } from '../../../src/zones/zone_catalog';
import { t } from '../../../src/core/i18n/text';
import { DT, FLOOR_Y, rig } from '../player/fixtures';
import { DUSK, reg } from './trail_rooms_spec';

const T = loadTrailTuning(trailJson);
const BANK: Solid = { x: -1000, y: FLOOR_Y, w: 1000, h: 1000 };
const FAR: Solid = { x: 900, y: FLOOR_Y, w: 3000, h: 1000 };
const POOL = { id: 'w', x: 0, y: FLOOR_Y + 60, w: 900 };

/** Bờ trái, vũng nước 900 px, bờ phải. */
function river(opts: { boat?: boolean; ward?: boolean; x?: number; y?: number } = {}) {
  const r = rig({
    combat: true,
    solids: [BANK, FAR],
    x: opts.x ?? -200,
    y: opts.y ?? FLOOR_Y,
    ...(opts.boat ? { abilities: [PAPER_BOAT_ABILITY] } : {}),
  });
  const trail = new TrailWorld({ ...emptyTrail(), waters: [POOL] }, r.p.world, T, 2000, r.p);
  const falls: string[] = [];
  trail.onHazard = (kind) => falls.push(kind);
  if (opts.ward) trail.ward = (kind) => kind === 'water';
  const step = (n = 1): void => {
    for (let i = 0; i < n; i++) {
      trail.before(DT);
      r.p.step(DT);
      trail.after();
    }
  };
  return { r, trail, falls, step };
}

describe('Chợ Nổi Hoàng Hôn: bản đồ (F33 AC1)', () => {
  it('F33-TC-01 năm phòng, hai trại, bốn trang, một trùm; lối vào chỉ mở khi Khu 2 đã ngủ', () => {
    expect(DUSK).toHaveLength(5);
    expect(DUSK.flatMap((r) => r.benches)).toHaveLength(2);
    expect(DUSK.flatMap((r) => r.letters)).toHaveLength(4);
    expect(DUSK.filter((r) => r.boss)).toHaveLength(1);
    expect(loadWorldMap(worldJson).rooms).toHaveLength(17);
    const door = reg.get('l5_root_heart').exits.find((e) => e.toRoom === 'k1_river_mouth');
    expect(door?.whenAsleep).toBe(true);
    for (const r of DUSK) {
      expect(r.visual, r.id).toBe('parallax_dusk_market');
      expect(r.trail.waters.length, r.id).toBeGreaterThan(0);
    }
  });

  it('F33-TC-01 mỗi loại quái mới ít nhất hai con; cá và ghe đặt đúng mặt nước', () => {
    for (const kind of ['haggle_fish', 'leaf_hat', 'ghost_boat'])
      expect(
        DUSK.flatMap((r) => r.enemies).filter((e) => e.kind === kind).length,
        kind,
      ).toBeGreaterThanOrEqual(2);
    for (const r of DUSK)
      for (const e of r.enemies.filter((o) => o.kind !== 'leaf_hat'))
        expect(
          r.trail.waters.some((w) => e.x > w.x && e.x < w.x + w.w && e.y === w.y),
          `${r.id} ${e.id}`,
        ).toBe(true);
  });

  it('F33-TC-01 khu có nhạc, trùm, kỹ năng, bùa và dáng vật riêng', () => {
    expect(ALL_ZONES.map((z) => z.zoneId)).toContain('zone_dusk_market');
    const { zone } = zoneBundle('zone_dusk_market');
    expect([zone.boss, zone.ability, zone.charm, zone.lanternCharm]).toEqual([
      'debt_whale',
      PAPER_BOAT_ABILITY,
      'charm_crane',
      'charm_purse',
    ]);
    const forest = zoneSkin('zone_rain_station');
    expect(zoneSkin('zone_lantern_moss')).toEqual(forest);
    expect(zoneSkin('zone_dusk_market').lift).not.toBe(forest.lift);
  });

  it('F33-TC-06 nhạc hai trạng thái, không có hai nốt nào cách nhau nửa cung', () => {
    const tones = new Set<number>();
    for (const set of Object.values(musicJson.sets))
      for (const layer of Object.values(set))
        for (const part of (layer as { parts: { notes: (number | number[])[] }[] }).parts)
          for (const n of part.notes.flat()) if (n >= 0) tones.add(n % 12);
    expect(Object.keys(musicJson.sets)).toEqual(['restless', 'asleep']);
    for (const a of tones) expect(tones.has((a + 1) % 12), String(a)).toBe(false);
  });
});

describe('Mặt nước và Ghe Giấy (F33 AC3, F35)', () => {
  it('F33-TC-03 ngã nước mất đúng 1 tim rồi đứng lại ở bờ', () => {
    const s = river();
    s.step(5);
    s.r.hold('KeyD');
    for (let i = 0; i < 300 && s.falls.length === 0; i++) s.step();
    s.r.release('KeyD');
    expect(s.falls).toEqual(['water']);
    s.step(30);
    expect(s.r.p.health!.current).toBe(4);
    expect(s.r.p.body.x).toBeLessThanOrEqual(0);
    expect(s.r.p.onFloor).toBe(true);
  });

  it('F33-TC-03 mang Vảy Mặc Cả thì về bờ mà không mất tim', () => {
    const s = river({ ward: true, x: 300, y: FLOOR_Y - 50 });
    s.trail.safe.x = -200;
    s.trail.safe.y = FLOOR_Y;
    for (let i = 0; i < 300 && s.falls.length === 0; i++) s.step();
    expect(s.falls).toEqual(['water']);
    expect(s.r.p.health!.current).toBe(5);
    expect(s.r.p.body.x).toBeLessThan(0);
  });

  it('F35-TC-01 có Ghe Giấy thì đứng được trên nước, và nước không thành chỗ an toàn', () => {
    const s = river({ boat: true, x: 400, y: FLOOR_Y - 50 });
    s.step(90);
    expect(s.falls).toEqual([]);
    expect(s.r.p.onFloor).toBe(true);
    expect(s.r.p.body.y).toBe(POOL.y);
    expect(s.trail.surfing?.id).toBe('w');
    expect(s.trail.safe.y).not.toBe(POOL.y);
  });

  it('F35-TC-01 nhận kỹ năng lúc đang chìm thì được đẩy lên mặt nước', () => {
    const s = river({ x: 400, y: POOL.y - 10 });
    let owned = false;
    s.r.p.abilityProvider = (id) => owned && id === PAPER_BOAT_ABILITY;
    for (let i = 0; i < 60 && s.r.p.body.y <= POOL.y + 10; i++) s.step();
    owned = true;
    s.step(10);
    expect(s.falls).toEqual([]);
    expect(s.r.p.body.y).toBe(POOL.y);
  });

  it('F35-TC-02 trên nước chạy nhanh đúng dữ liệu; nhảy giữ đà; chạm đất về tốc độ thường', () => {
    const s = river({ boat: true, x: 60, y: POOL.y });
    const run = s.r.p.tuning.runSpeedPxS;
    s.step(5);
    s.r.hold('KeyD');
    s.step(40);
    expect(s.r.p.vx).toBeCloseTo(run * T.surfPace, 0);
    s.r.press('Space');
    s.step(8);
    expect(s.r.p.onFloor).toBe(false);
    expect(s.r.p.vx).toBeCloseTo(run * T.surfPace, 0);
    s.r.release('Space');
    for (let i = 0; i < 300 && !(s.r.p.onFloor && s.r.p.body.x > 560); i++) s.step();
    s.r.press('Space');
    for (let i = 0; i < 200 && !(s.r.p.onFloor && s.r.p.body.x > 1000); i++) s.step();
    s.step(30);
    expect(s.trail.surfing).toBeNull();
    expect(s.r.p.vx).toBeCloseTo(run, 0);
  });

  it('F35-TC-03 biển tên phòng nhắc chỗ cần Ghe Giấy tới khi nhặt hết', () => {
    const none = new Set<string>();
    const marked = DUSK.filter((r) => r.trail.seeds.some((x) => x.boat));
    expect(marked.length).toBeGreaterThanOrEqual(4);
    for (const room of marked) {
      const some = roomHint(room, none, () => false, none);
      expect(some.boat, room.id).toBe(true);
      expect(roomHintText(some, t)).toContain(t('ui.hint.boat'));
      const all = roomHint(room, new Set(room.trail.seeds.map((x) => x.id)), () => true, none);
      expect(all.boat, room.id).toBe(false);
    }
  });
});
