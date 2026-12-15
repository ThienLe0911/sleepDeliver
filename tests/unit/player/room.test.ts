import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';
import roomJson from '../../../data/rooms/f01a_test_room.json';
import tuningJson from '../../../data/player/player_tuning.json';
import inputJson from '../../../data/input_map.json';
import { ActionInput } from '../../../src/core/input/actions';
import { SolidWorld } from '../../../src/core/physics/solid_world';
import { validateInputMap } from '../../../src/data_types/input_map';
import { loadPlayerTuning } from '../../../src/data_types/player_tuning';
import { loadRoom } from '../../../src/data_types/room';
import { Player } from '../../../src/player/player';
import { DT } from './fixtures';

const room = loadRoom(roomJson);
const tuning = loadPlayerTuning(tuningJson);
const FLOOR_TOP = 1000;
const SECONDS = 60;

function make(): { p: Player; input: ActionInput } {
  const input = new ActionInput(validateInputMap(inputJson));
  return {
    p: new Player(tuning, input, new SolidWorld(room.solids), room.spawn),
    input,
  };
}

describe('phòng thử F1a (T6)', () => {
  it('F1A-TC-24 sau 3 giây Lam đứng trên sàn, không rơi xuyên', () => {
    const { p } = make();
    for (let i = 0; i < 3 * SECONDS; i++) p.step(DT);
    expect(p.onFloor).toBe(true);
    expect(p.body.y).toBe(FLOOR_TOP);
    expect(p.stateName).toBe('idle');
  });
  it('F1A-TC-25 chạy sang phải 6 giây rồi sang trái 12 giây vẫn trong phòng', () => {
    const { p, input } = make();
    const half = tuning.bodyWidthPx / 2;
    input.setKey('KeyD', true);
    for (let i = 0; i < 6 * SECONDS; i++) {
      p.step(DT);
      expect(p.body.x + half).toBeLessThanOrEqual(room.widthPx);
    }
    input.setKey('KeyD', false);
    input.setKey('KeyA', true);
    for (let i = 0; i < 12 * SECONDS; i++) {
      p.step(DT);
      expect(p.body.x - half).toBeGreaterThanOrEqual(0);
    }
  });
  it('Lam từ bệ thấp nhảy sang và đứng được trên bệ giữa', () => {
    const { p, input } = make();
    const low = room.solids.find((s) => s.x === 300)!;
    const mid = room.solids.find((s) => s.x === 760)!;
    p.body.x = low.x + low.w - tuning.bodyWidthPx;
    p.body.y = low.y - 1;
    for (let i = 0; i < SECONDS; i++) p.step(DT);
    expect(p.body.y).toBe(low.y);
    input.setKey('KeyD', true);
    input.setKey('Space', true);
    let landed = false;
    for (let i = 0; i < 2 * SECONDS && !landed; i++) {
      p.step(DT);
      landed = p.onFloor && p.body.y === mid.y;
    }
    expect(landed).toBe(true);
  });
});

describe('F1A-TC-22 không có hằng số gameplay trong src/player', () => {
  it('ESLint no-magic-numbers sạch', async () => {
    const results = await new ESLint().lintFiles(['src/player/**/*.ts']);
    const errors = results.flatMap((r) => r.messages.filter((m) => m.severity === 2));
    expect(errors).toEqual([]);
  });
});
