import { describe, expect, it } from 'vitest';
import trailJson from '../../../data/world/trail_tuning.json';
import { emptyTrail } from '../../../src/data_types/room_trail';
import type { RoomExitData } from '../../../src/data_types/room';
import { loadTrailTuning } from '../../../src/data_types/trail_tuning';
import { groundAt } from '../../../src/world/ground';
import { roomHint, roomHintText } from '../../../src/world/room_hint';
import { RoomTravel } from '../../../src/world/room_travel';
import { StoryDirector } from '../../../src/world/story_director';
import { TrailWorld } from '../../../src/world/trail_world';
import { DT, FLOOR_Y, rig } from '../player/fixtures';

const T = loadTrailTuning(trailJson);
const BOUGH = { x: 0, y: FLOOR_Y - 1300, w: 400, h: 44, oneWay: true, bough: true };
const EARTH = { x: 0, y: FLOOR_Y, w: 1000, h: 400 };

function fall(softFall: boolean, x: number): { kinds: string[]; health: number; y: number } {
  const r = rig({ combat: true, solids: [BOUGH, EARTH], x: 200, y: BOUGH.y });
  const t = new TrailWorld({ ...emptyTrail(), softFall }, r.p.world, T, FLOOR_Y + 500, r.p);
  const kinds: string[] = [];
  t.onHazard = (k) => kinds.push(k);
  for (let i = 0; i < 300; i++) {
    if (i === 3) r.p.body.x = x;
    t.before(DT);
    r.p.step(DT);
    t.after();
  }
  return { kinds, health: r.p.health!.current, y: r.p.body.y };
}

describe('Tầng tán cây (F24)', () => {
  it('F24-TC-02 rơi khỏi cành xuống đất không mất tim; rơi trúng hố thì mất và về cành', () => {
    expect(fall(true, 700)).toEqual({ kinds: [], health: 5, y: FLOOR_Y });
    expect(fall(true, 1400)).toEqual({ kinds: ['pit'], health: 4, y: BOUGH.y });
    expect(fall(false, 700).kinds).toEqual(['pit']);
  });

  it('F24-TC-02 cành lớn tính là mặt đất khi tìm chỗ đặt cổng và đèn', () => {
    const low = { ...BOUGH, y: 200 };
    expect(groundAt([low, EARTH], 200, low.y)).toBe(low);
    expect(groundAt([low, EARTH], 200, FLOOR_Y)).toBe(EARTH);
  });

  it('F24-TC-03 Cổng Nguyệt chỉ mở khi rừng đã ngủ', () => {
    const gate: RoomExitData = {
      id: 'to_moon',
      rect: { x: 0, y: 0, w: 100, h: 100 },
      toRoom: 'r3',
      toEntry: 'from_moon',
      whenAsleep: true,
    };
    let asleep = false;
    const travel = new RoomTravel([gate], 0, () => asleep);
    expect(travel.step(DT, { x: 50, y: 50 }, false)).toBeNull();
    asleep = true;
    expect(travel.step(DT, { x: 50, y: 50 }, false)).toEqual({
      toRoom: 'r3',
      toEntry: 'from_moon',
    });
  });

  it('F24-TC-04 dòng nhắc: đếm hạt, trang còn thiếu, chỗ cần Bước Sương, và đã tìm hết', () => {
    const seed = (id: string, mist: boolean) => ({ id, x: 0, y: 0, mist });
    const room = {
      letters: [{ pickupId: 'p', x: 0, y: 0 }],
      trail: { ...emptyTrail(), seeds: [seed('a', false), seed('b', true)] },
    };
    const text = (k: string): string => (k === 'ui.hint.seeds' ? '{n}/{total}' : k);
    const line = (got: string[], letter: boolean): string =>
      roomHintText(
        roomHint(room, new Set(got), () => letter),
        text,
      );
    expect(line([], false)).toBe('0/2  ·  ui.hint.page  ·  ui.hint.mist');
    expect(line(['b'], true)).toBe('1/2');
    expect(line(['a', 'b'], true)).toBe('ui.hint.done');
    expect(
      roomHintText(
        roomHint({ letters: [], trail: emptyTrail() }, new Set(), () => true),
        text,
      ),
    ).toBe('');
  });

  it('F24-TC-05 lời dẫn chọn theo tầng, theo trạng thái ngủ và khoảng riêng', () => {
    const set = {
      showS: 1,
      gapS: 0,
      windowPx: 100,
      fadeS: 0.1,
      leavePx: 0,
      rooms: {
        r: [
          { x: 0, key: 'ground', minY: 1300 },
          { x: 1, key: 'canopy', maxY: 1300 },
          { x: 2, key: 'night', asleep: true as const, windowPx: 500 },
        ],
      },
    };
    const said = (x: number, y: number, asleep: boolean): string | undefined => {
      const d = new StoryDirector(set, 'r', new Set());
      d.step(DT, x, false, { y, asleep });
      return d.current?.key;
    };
    expect(said(50, 2000, false)).toBe('ground');
    expect(said(50, 900, false)).toBe('canopy');
    expect(said(400, 900, false)).toBeUndefined();
    expect(said(400, 900, true)).toBe('night');
  });
});
