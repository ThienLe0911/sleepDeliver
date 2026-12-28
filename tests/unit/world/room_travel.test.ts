import { describe, expect, it } from 'vitest';
import tuningJson from '../../../data/world/room_travel_tuning.json';
import { loadRoomTravelTuning } from '../../../src/data_types/room_travel_tuning';
import { RoomTravel } from '../../../src/world/room_travel';

const tuning = loadRoomTravelTuning(tuningJson);
const DT = 1 / 60;
const exits = [
  {
    id: 'x',
    rect: { x: 1000, y: 900, w: 60, h: 400 },
    toRoom: 'b',
    whenAsleep: false,
    toEntry: 'e1',
  },
];
const IN = { x: 1030, y: 1270 };
const OUT = { x: 500, y: 1270 };

const waitGrace = (t: RoomTravel): void => {
  for (let i = 0; i < Math.ceil(tuning.graceS / DT) + 2; i++) t.step(DT, OUT, false);
};

describe('RoomTravel (F10a T4)', () => {
  it('F10A-TC-03 vào cửa thì yêu cầu đúng một lần, đứng lại không yêu cầu lại', () => {
    const t = new RoomTravel(exits, tuning.graceS);
    waitGrace(t);
    expect(t.step(DT, OUT, false)).toBeNull();
    expect(t.step(DT, IN, false)).toEqual({ toRoom: 'b', toEntry: 'e1' });
    expect(t.step(DT, IN, false)).toBeNull();
    expect(t.step(DT, OUT, false)).toBeNull();
  });

  it('F10A-TC-03 không yêu cầu trong graceS đầu', () => {
    const t = new RoomTravel(exits, tuning.graceS);
    expect(t.step(DT, IN, false)).toBeNull();
    waitGrace(t);
    expect(t.step(DT, IN, false)).not.toBeNull();
  });

  it('F10A-TC-03 bị chặn (input khóa, boss, đang đổi phòng) thì không yêu cầu; hết chặn thì được', () => {
    const t = new RoomTravel(exits, tuning.graceS);
    waitGrace(t);
    expect(t.step(DT, IN, true)).toBeNull();
    expect(t.step(DT, IN, false)).not.toBeNull();
  });

  it('F10A-TC-03 phòng không có cửa không bao giờ yêu cầu', () => {
    const t = new RoomTravel([], tuning.graceS);
    waitGrace(t);
    expect(t.step(DT, IN, false)).toBeNull();
  });

  it('F10A-TC-03 room_travel_tuning.json sai bị báo tên trường', () => {
    expect(() => loadRoomTravelTuning({ ...tuningJson, restartBudgetMs: 0 })).toThrow(
      /restartBudgetMs/,
    );
    expect(() => loadRoomTravelTuning({ ...tuningJson, graceS: -1 })).toThrow(/graceS/);
  });
});
