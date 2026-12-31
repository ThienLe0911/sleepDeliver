import { describe, expect, it } from 'vitest';
import lettersJson from '../../../data/letters/letters.json';
import tuningJson from '../../../data/letters/letter_tuning.json';
import worldJson from '../../../data/world/world_map.json';
import plainRoom from '../../../data/rooms/f01b_test_room.json';
import { EventBus } from '../../../src/autoload/event_bus';
import { GameState } from '../../../src/autoload/game_state';
import { MemoryStore, SaveSystem } from '../../../src/autoload/save_system';
import { hasKey, t } from '../../../src/core/i18n/text';
import { loadLetters, validateLetters } from '../../../src/data_types/letter_data';
import { loadLetterTuning } from '../../../src/data_types/letter_tuning';
import { loadRoom } from '../../../src/data_types/room';
import { loadWorldMap } from '../../../src/data_types/world_map';
import { RoomRegistry } from '../../../src/world/room_registry';
import { LetterSystem } from '../../../src/world/letter_system';

const letters = loadLetters(lettersJson, hasKey);
const tuning = loadLetterTuning(tuningJson);
const DT = 1 / 60;

describe('LetterData (F8 T1)', () => {
  it('F8-TC-01 dữ liệu thật hợp lệ: 13 lá, Khu 1 có 5', () => {
    expect(letters).toHaveLength(13);
    expect(letters.filter((l) => l.zoneId === 'zone_rain_station')).toHaveLength(5);
    expect(validateLetters(letters, hasKey)).toEqual([]);
  });

  it('F8-TC-01 id trùng, pickupId trùng, key thiếu, zoneId rỗng bị báo đúng tên', () => {
    const l = structuredClone(letters);
    l[1]!.id = l[0]!.id;
    l[2]!.pickupId = l[0]!.pickupId;
    l[3]!.titleKey = 'letter.khong_co.title';
    l[4]!.zoneId = '';
    const e = validateLetters(l, hasKey).join(' | ');
    expect(e).toContain('letters[1].id trùng');
    expect(e).toContain('letters[2].pickupId trùng');
    expect(e).toContain('letters[3].titleKey');
    expect(e).toContain('letters[4].zoneId');
  });

  it('F8-TC-01 thiếu trường bị từ chối kèm tên; tuning sai báo tên', () => {
    const raw = structuredClone(lettersJson) as unknown as { letters: Record<string, unknown>[] };
    delete raw.letters[0]!['bodyKey'];
    expect(() => loadLetters(raw, hasKey)).toThrow(/bodyKey/);
    expect(() => loadLetterTuning({ pickupRangePx: 0, minReadS: 5, leavePx: 5 })).toThrow(
      /pickupRangePx/,
    );
  });

  it('F8-TC-02 văn bản: mỗi lá 3–5 câu, không còn chữ giữ chỗ (F22), không rỗng', () => {
    for (const l of letters) {
      const title = t(l.titleKey);
      const body = t(l.bodyKey);
      expect(title).not.toBe(l.titleKey);
      expect(body).not.toBe(l.bodyKey);
      expect(body).not.toContain('[PLACEHOLDER]');
      const sentences = body.split(/[.?!]+\s*/).filter((s) => s.trim() !== '');
      expect(sentences.length).toBeGreaterThanOrEqual(3);
      expect(sentences.length).toBeLessThanOrEqual(5);
    }
  });
});

describe('Đặt thư trong phòng (F8 T2)', () => {
  const files = import.meta.glob('../../../data/rooms/*.json', {
    eager: true,
    import: 'default',
  }) as Record<string, unknown>;
  const byFile: Record<string, unknown> = {};
  for (const [path, raw] of Object.entries(files)) byFile[path.split('/').pop()!] = raw;
  const rooms = [...new RoomRegistry(loadWorldMap(worldJson), byFile).all.values()];
  it('F8-TC-03 mỗi lá đặt đúng một lần trong bản đồ Khu 1; không pickupId lạ', () => {
    const placed = rooms.flatMap((r) => r.letters.map((p) => p.pickupId));
    for (const p of placed) expect(letters.map((l) => l.pickupId)).toContain(p);
    for (const l of letters) expect(placed.filter((p) => p === l.pickupId)).toHaveLength(1);
  });
});

function make(placements = loadRoom(plainRoom, 'f01b').letters) {
  const bus = new EventBus();
  const state = new GameState();
  const collected: string[] = [];
  bus.on('letterCollected', (id) => collected.push(id));
  const sys = new LetterSystem(placements, letters, tuning, state, bus);
  return { sys, state, collected, bus };
}

describe('LetterSystem (F8 T3)', () => {
  const FAR = { x: 0, y: 1270 };

  it('F8-TC-04 vào tầm thì nhặt đúng một lần, phát sự kiện, ghi GameState, mở đọc', () => {
    const s = make();
    const p = s.sys.pickups[0]!;
    s.sys.step(DT, FAR, false);
    expect(s.collected).toEqual([]);
    expect(s.sys.reading).toBeNull();
    s.sys.step(DT, { x: p.x + tuning.pickupRangePx - 1, y: p.y }, false);
    expect(s.collected).toEqual([p.letter.id]);
    expect(s.state.lettersCollected.has(p.letter.id)).toBe(true);
    expect(s.sys.reading).toMatchObject({ letterId: p.letter.id, bodyKey: p.letter.bodyKey });
    for (let i = 0; i < 30; i++) s.sys.step(DT, { x: p.x, y: p.y }, false);
    expect(s.collected).toHaveLength(1);
  });

  it('F8-TC-05 thư đã nhặt trong save không nhặt lại', () => {
    const bus = new EventBus();
    const state = new GameState();
    const first = make();
    const p = first.sys.pickups[0]!;
    first.sys.step(DT, { x: p.x, y: p.y }, false);
    const saves = new SaveSystem(new MemoryStore());
    saves.save(first.state.export());
    state.import(saves.load()!);
    const got: string[] = [];
    bus.on('letterCollected', (id) => got.push(id));
    const sys = new LetterSystem(loadRoom(plainRoom, 'f01b').letters, letters, tuning, state, bus);
    expect(sys.pickups[0]!.collected).toBe(true);
    sys.step(DT, { x: p.x, y: p.y }, false);
    expect(got).toEqual([]);
    expect(sys.reading).toBeNull();
    expect(sys.nearestUncollected({ x: p.x, y: p.y }, 500)).toBeNull();
  });

  it('F8-TC-06 F39-TC-04 interact đóng; đứng gần thì còn mãi, đi xa mới đóng', () => {
    const s = make();
    const [a, b] = s.sys.pickups as [(typeof s.sys.pickups)[0], (typeof s.sys.pickups)[0]];
    s.sys.step(DT, { x: a.x, y: a.y }, false);
    expect(s.sys.reading).not.toBeNull();
    s.sys.step(DT, FAR, false);
    expect(s.sys.reading).not.toBeNull();
    s.sys.step(DT, FAR, true);
    expect(s.sys.reading).toBeNull();
    s.sys.step(DT, { x: b.x, y: b.y }, false);
    expect(s.sys.reading?.letterId).toBe(b.letter.id);
    const ticks = Math.ceil(tuning.minReadS / DT) + 2;
    for (let i = 0; i < ticks * 4; i++) s.sys.step(DT, { x: b.x, y: b.y }, false);
    expect(s.sys.reading?.letterId).toBe(b.letter.id);
    s.sys.step(DT, FAR, false);
    expect(s.sys.reading).toBeNull();
    // Đi xa ngay thì trang vẫn mở đủ thời gian đọc như trước.
    const again = make();
    again.sys.step(DT, { x: a.x, y: a.y }, false);
    for (let i = 0; i < ticks - 10; i++) again.sys.step(DT, FAR, false);
    expect(again.sys.reading).not.toBeNull();
    for (let i = 0; i < 20; i++) again.sys.step(DT, FAR, false);
    expect(again.sys.reading).toBeNull();
  });

  it('F8-TC-06 nhặt khi đang đọc thư khác thì thay nội dung', () => {
    const s = make();
    const [a, b] = s.sys.pickups as [(typeof s.sys.pickups)[0], (typeof s.sys.pickups)[0]];
    s.sys.step(DT, { x: a.x, y: a.y }, false);
    s.sys.step(DT, { x: b.x, y: b.y }, false);
    expect(s.sys.reading?.letterId).toBe(b.letter.id);
  });

  it('F8-TC-04 pickupId lạ trong phòng bị từ chối', () => {
    expect(() => make([{ pickupId: 'khong_co', x: 0, y: 0 }])).toThrow(/pickupId lạ/);
  });
});
