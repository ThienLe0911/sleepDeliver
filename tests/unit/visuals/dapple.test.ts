import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import atmosphere from '../../../data/visuals/atmosphere.json';
import type { Solid } from '../../../src/core/physics/solid_world';
import { loadAtmosphere, validateMood } from '../../../src/data_types/atmosphere_data';
import { shaftSpots, shimmer } from '../../../src/visuals/dapple';

const set = loadAtmosphere(atmosphere);
const DIR = 'data/rooms';
const rooms = readdirSync(DIR)
  .filter((f) => /^r\d/.test(f))
  .map((f) => ({
    id: f,
    ...(JSON.parse(readFileSync(`${DIR}/${f}`, 'utf8')) as { widthPx: number; solids: Solid[] }),
  }));

describe('Nắng loang (F28)', () => {
  it('F28-TC-01 trường sai bị báo tên', () => {
    const bad = {
      ...set.fallback,
      shadeColor: 'xanh',
      shadeBack: 2,
      shadeFront: -1,
      shaftAlpha: 3,
    };
    const errors = validateMood(bad, 'x').join(' ');
    for (const k of ['shadeColor', 'shadeBack', 'shadeFront', 'shaftAlpha'])
      expect(errors).toContain(`x.${k}`);
  });

  it.each(Object.entries(set.rooms))(
    'F28-TC-01 %s: chỗ tối nhất trên nhân vật còn ít nhất 60%% độ sáng',
    (_, m) => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(m.shadeColor.slice(i, i + 2), 16) / 255);
      const luma = 0.299 * r! + 0.587 * g! + 0.114 * b!;
      expect(1 - m.shadeFront * (1 - luma)).toBeGreaterThanOrEqual(0.6);
      expect(m.shadeBack).toBeGreaterThan(m.shadeFront);
    },
  );

  it.each(rooms)('F28-TC-02 $id: cột nắng đứng trên mặt đi, không xuyên khối đặc', (room) => {
    const spots = shaftSpots(room.solids, room.widthPx);
    expect(spots.length).toBeGreaterThan(2);
    expect(shaftSpots(room.solids, room.widthPx)).toEqual(spots);
    for (const s of spots) {
      expect(room.solids.some((o) => o.y === s.y && s.x >= o.x && s.x <= o.x + o.w)).toBe(true);
      for (const o of room.solids) {
        if (o.oneWay && !o.bough) continue;
        const hit =
          s.x > o.x && s.x < o.x + o.w && o.y < s.y - 1 && o.y + o.h > s.y - s.heightPx + 1;
        expect(hit, `cột ${s.x},${s.y} chạm khối ${o.x},${o.y}`).toBe(false);
      }
    }
  });

  it('F28-TC-03 lung linh trong [0, 1], lệch pha, có biên độ', () => {
    const at = (phase: number): number[] =>
      Array.from({ length: 600 }, (_, i) => shimmer(i / 10, phase));
    const [a, b] = [at(0.1), at(0.6)];
    expect(Math.min(...a, ...b)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...a, ...b)).toBeLessThanOrEqual(1);
    expect(Math.max(...a) - Math.min(...a)).toBeGreaterThan(0.5);
    expect(a.filter((v, i) => Math.abs(v - b[i]!) > 0.2).length).toBeGreaterThan(200);
  });
});
