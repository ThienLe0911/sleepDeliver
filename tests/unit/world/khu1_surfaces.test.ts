import { describe, expect, it } from 'vitest';
import worldJson from '../../../data/world/world_map.json';
import { loadWorldMap } from '../../../src/data_types/world_map';
import { RoomRegistry } from '../../../src/world/room_registry';

const files = import.meta.glob('../../../data/rooms/*.json', {
  eager: true,
  import: 'default',
}) as Record<string, unknown>;
const byFile: Record<string, unknown> = {};
for (const [path, raw] of Object.entries(files)) byFile[path.split('/').pop()!] = raw;
const reg = new RoomRegistry(loadWorldMap(worldJson), byFile);

describe('Mặt đất Khu 1 (F15 FR7)', () => {
  it('F15-TC-06 R4 toàn bộ sàn là vũng nước; R2 có vài vũng nhỏ', () => {
    const r4 = reg.get('r4_ham_nuoc');
    const floor = r4.solids[0]!;
    const covered = r4.surfaces.filter((s) => s.kind === 'puddle');
    expect(
      covered.some((s) => s.rect.x <= floor.x && s.rect.x + s.rect.w >= floor.x + floor.w),
    ).toBe(true);
    const r2 = reg.get('r2_san_ga_mot');
    expect(r2.surfaces.length).toBeGreaterThanOrEqual(2);
    expect(r2.surfaces.every((s) => s.kind === 'puddle')).toBe(true);
  });

  it('F15-TC-06 mọi vùng nằm trong phòng và trên một sàn thật (không lơ lửng), id duy nhất toàn bản đồ', () => {
    const ids = new Set<string>();
    for (const room of reg.all.values()) {
      for (const s of room.surfaces) {
        expect(ids.has(s.id), s.id).toBe(false);
        ids.add(s.id);
        expect(s.rect.x, s.id).toBeGreaterThanOrEqual(0);
        expect(s.rect.x + s.rect.w, s.id).toBeLessThanOrEqual(room.widthPx);
        const onSolid = room.solids.some(
          (o) =>
            Math.abs(o.y - s.rect.y) <= 1 && s.rect.x >= o.x && s.rect.x + s.rect.w <= o.x + o.w,
        );
        expect(onSolid, `${room.id}/${s.id} phải nằm trên mặt trên của một khối đặc`).toBe(true);
      }
    }
    expect(ids.size).toBeGreaterThan(0);
  });
});
