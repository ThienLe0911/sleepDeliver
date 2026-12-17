import { describe, expect, it } from 'vitest';
import shotsJson from '../../../data/camera/cinematic_shots.json';
import { CinematicDirector } from '../../../src/camera/cinematic_director';
import { loadShots, shotDurationS } from '../../../src/data_types/cinematic_shots';
import { ActionInput } from '../../../src/core/input/actions';
import { validateInputMap } from '../../../src/data_types/input_map';
import inputMap from '../../../data/input_map.json';

const DT = 1 / 60;
const shots = loadShots(shotsJson);
const intro = shots['ticket_inspector_intro']!;

describe('CinematicDirector (F7A T5)', () => {
  it('F7A-TC-08 shot thật dài 4–6 s', () => {
    expect(shotDurationS(intro)).toBeGreaterThanOrEqual(4);
    expect(shotDurationS(intro)).toBeLessThanOrEqual(6);
  });

  it('F7A-TC-08 shot ngoài 4–6 s bị từ chối', () => {
    const raw = structuredClone(shotsJson) as typeof shotsJson;
    raw.shots.ticket_inspector_intro.keyframes[3]!.atS = 9;
    expect(() => loadShots(raw)).toThrow(/phải trong/);
    const short = structuredClone(shotsJson) as typeof shotsJson;
    short.shots.ticket_inspector_intro.keyframes[3]!.atS = 3.5;
    short.shots.ticket_inspector_intro.keyframes[2]!.atS = 3;
    expect(() => loadShots(short)).toThrow(/phải trong/);
  });

  it('F7A-TC-08 nội suy: đúng khung đầu và cuối, zoom giảm dần, tâm quanh mốc', () => {
    const d = new CinematicDirector();
    expect(d.pose()).toBeNull();
    d.start(intro, { x: 1000, y: 500 });
    const first = d.pose()!;
    expect(first).toEqual({ x: 1000, y: 330, zoom: 2.4 });
    let prev = first.zoom;
    while (!d.finished) {
      d.step(DT);
      const z = d.pose()!.zoom;
      expect(z).toBeLessThanOrEqual(prev + 1e-9);
      prev = z;
    }
    expect(d.pose()).toEqual({ x: 500, y: 370, zoom: 1 });
    d.stop();
    expect(d.active).toBe(false);
  });
});

describe('ActionInput.setLocked (F7A T5)', () => {
  it('F7A-TC-09 khóa thì mọi action false và trục 0; nhả thì bình thường', () => {
    const map = validateInputMap(inputMap, 'input_map.json');
    const input = new ActionInput(map);
    input.setKey('KeyD', true);
    input.setKey('KeyJ', true);
    input.tick();
    expect(input.isDown('attack')).toBe(true);
    expect(input.axis('move_left', 'move_right')).toBe(1);
    input.setLocked(true);
    input.tick();
    expect(input.isDown('attack')).toBe(false);
    expect(input.axis('move_left', 'move_right')).toBe(0);
    input.setLocked(false);
    input.tick();
    expect(input.isDown('attack')).toBe(true);
    expect(input.justPressed('attack')).toBe(true);
  });
});
