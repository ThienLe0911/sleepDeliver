import { describe, expect, it } from 'vitest';
import worldJson from '../../../data/world/world_map.json';
import { loadWorldMap } from '../../../src/data_types/world_map';
import { guideFly, nookOf, rootPanel } from '../../../src/visuals/nook';
import { RoomRegistry } from '../../../src/world/room_registry';

const files = import.meta.glob('../../../data/rooms/*.json', {
  eager: true,
  import: 'default',
}) as Record<string, unknown>;
const byFile: Record<string, unknown> = {};
for (const [path, raw] of Object.entries(files)) byFile[path.split('/').pop()!] = raw;
const reg = new RoomRegistry(loadWorldMap(worldJson), byFile);
const spots = ['zone_rain_station', 'zone_lantern_moss', 'zone_dusk_market']
  .flatMap((z) => reg.inZone(z))
  .flatMap((room) =>
    room.trail.charms.map((c) => ({ room, id: c.id, spot: c, nook: nookOf(room.solids, c) })),
  );

describe('Hốc bùa rõ lối vào (F37)', () => {
  it('F37-TC-01 nhận đúng phía vách và phía cửa của mọi hốc', () => {
    const wall = Object.fromEntries(spots.map((s) => [s.id, s.nook?.wallSide ?? null]));
    expect(wall).toEqual({
      charm_reach: -1,
      charm_oil: 1,
      charm_wind: 1,
      charm_mirror: -1,
      charm_bark: 1,
      charm_moon: -1,
      charm_spore: -1,
      charm_scale: null,
    });
    for (const { spot, nook, room, id } of spots) {
      if (!nook) continue;
      // Từ bùa ra tới cửa không có khối đặc nào ở tầm thân Lam.
      const a = Math.min(spot.x, nook.mouthX);
      const b = Math.max(spot.x, nook.mouthX);
      const eye = spot.y - 100;
      const blocked = room.solids.some(
        (s) => !s.oneWay && s.x < b && s.x + s.w > a && s.y < eye && s.y + s.h > eye,
      );
      expect(blocked, id).toBe(false);
    }
  });

  it('F37-TC-02 đúng năm vách mỏng có mảng rễ, phủ kín lòng hốc, không chạm cửa', () => {
    const panels = spots.flatMap((s) => {
      const r = s.nook && rootPanel(s.nook);
      return r ? [{ ...s, nook: s.nook!, r }] : [];
    });
    expect(panels.map((p) => p.id).sort()).toEqual(
      ['charm_mirror', 'charm_moon', 'charm_oil', 'charm_reach', 'charm_wind'].sort(),
    );
    for (const { nook, r, spot, id } of panels) {
      expect(r.y, id).toBeLessThan(nook.topY);
      expect(r.y + r.h, id).toBeGreaterThan(nook.floorY);
      expect(r.x, id).toBeLessThan(nook.wall.x);
      expect(r.x + r.w, id).toBeGreaterThan(nook.wall.x + nook.wall.w);
      const inner = nook.wallSide < 0 ? spot.x - (r.x + r.w) : r.x - spot.x;
      expect(inner, id).toBeGreaterThan(40);
    }
  });

  it('F37-TC-03 đom đóm đi từ ngoài cửa vào bùa, mờ ở hai đầu', () => {
    for (const { nook, spot, id } of spots) {
      if (!nook) continue;
      const start = guideFly(nook, spot, 0);
      const end = guideFly(nook, spot, 1);
      expect((start.x - nook.mouthX) * nook.wallSide, id).toBeLessThan(0);
      expect(end.x, id).toBeCloseTo(spot.x);
      expect(start.alpha, id).toBeCloseTo(0);
      expect(end.alpha, id).toBeCloseTo(0);
      // Trong lòng hốc thì không xuyên trần hay sàn.
      for (let u = 0; u <= 1; u += 0.02) {
        const p = guideFly(nook, spot, u);
        if ((p.x - nook.mouthX) * nook.wallSide < 0) continue;
        expect(p.y, id).toBeGreaterThan(nook.topY);
        expect(p.y, id).toBeLessThan(nook.floorY);
      }
    }
  });
});
