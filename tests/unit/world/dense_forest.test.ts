import { describe, expect, it } from 'vitest';
import { exposedEdges, scatter } from '../../../src/visuals/thicket';
import { groundAt } from '../../../src/world/ground';
import { FOREST, MOSS } from './trail_rooms_spec';

const ROOM = { widthPx: 2000, heightPx: 2000 };
/** Trần thấp hơn mức này thì khung nhìn không còn khoảng trống lớn (F25 AC2). */
const LOW_CEILING_PX = 1000;
const STEP_PX = 40;
const VERTICAL_ROOMS = ['r5_cau_vuot', 'l3_thousand_lamps'];

describe('Rừng Rậm (F25)', () => {
  it('F25-TC-01 khối rậm đặc nhưng không tính là mặt đất', () => {
    const earth = { x: 0, y: 1000, w: 900, h: 300 };
    const leaves = { x: 0, y: 700, w: 900, h: 200, thicket: true };
    expect(groundAt([earth, leaves], 300, 720)).toBe(earth);
  });

  it('F25-TC-02 đường dưới đất: quá nửa chiều dài có trần thấp', () => {
    for (const room of [...FOREST, ...MOSS].filter(
      (r) => r.boss === undefined && !VERTICAL_ROOMS.includes(r.id),
    )) {
      let low = 0;
      let all = 0;
      for (let x = STEP_PX; x < room.widthPx - STEP_PX; x += STEP_PX) {
        const g = groundAt(room.solids, x, room.spawn.y);
        if (!g || g.bough) continue;
        all += 1;
        const under = room.solids
          .filter((s) => s.thicket && x >= s.x && x <= s.x + s.w && s.y + s.h < g.y)
          .map((s) => g.y - s.y - s.h);
        if (Math.min(...under, Infinity) < LOW_CEILING_PX) low += 1;
      }
      expect(low / all, room.id).toBeGreaterThan(0.5);
    }
  });

  it('F25-TC-05 chỉ mép hở có lá: chỗ hai khối chạm nhau thì không', () => {
    const a = { x: 200, y: 200, w: 300, h: 200 };
    const b = { x: 300, y: 400, w: 100, h: 100 };
    const edges = exposedEdges([a, b], ROOM);
    const bottoms = edges.filter((e) => e.side === 'bottom').sort((p, q) => p.x - q.x);
    expect(bottoms).toEqual([
      { side: 'bottom', x: 200, y: 400, length: 100 },
      { side: 'bottom', x: 300, y: 500, length: 100 },
      { side: 'bottom', x: 400, y: 400, length: 100 },
    ]);
    expect(edges.filter((e) => e.side === 'top')).toEqual([
      { side: 'top', x: 200, y: 200, length: 300 },
    ]);
    expect(edges.filter((e) => e.side === 'left')).toHaveLength(2);
  });

  it('F25-TC-05 mép trùng tường và trần phòng không có lá; rải lá tất định', () => {
    const roof = { x: 40, y: 40, w: 1920, h: 300 };
    expect(exposedEdges([roof], ROOM).map((e) => e.side)).toEqual(['bottom']);
    expect(scatter(120, 80)).toBe(scatter(120, 80));
    expect(scatter(120, 80)).not.toBe(scatter(121, 80));
  });
});
