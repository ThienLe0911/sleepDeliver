import { describe, expect, it } from 'vitest';
import {
  loadMistStepTuning,
  validateMistStepTuning,
} from '../../../src/data_types/mist_step_tuning';
import mistJson from '../../../data/player/mist_step_tuning.json';
import { DT, FLOOR_Y, MIST, rig, settle } from './fixtures';

const ABILITY = ['ability_mist_step'];

function press(r: ReturnType<typeof rig>, key: string): void {
  r.hold(key);
  r.step(1);
  r.release(key);
}

describe('MistStepTuning (F7C T2)', () => {
  it('F7C-TC-03 dữ liệu thật hợp lệ; trường sai báo đúng tên', () => {
    const t = loadMistStepTuning(mistJson);
    expect(validateMistStepTuning(t)).toEqual([]);
    expect(validateMistStepTuning({ ...t, distancePx: 0 }).join(' ')).toContain('distancePx');
    expect(validateMistStepTuning({ ...t, airUsesPerJump: 1.5 }).join(' ')).toContain(
      'airUsesPerJump',
    );
    const { cooldownS: _c, ...rest } = mistJson;
    expect(() => loadMistStepTuning(rest)).toThrow(/cooldownS/);
  });
});

describe('Bước Sương (F7C T2)', () => {
  it('F7C-TC-03 lướt đúng quãng đường trong đúng thời gian, giữ độ cao', () => {
    const r = rig({ mist: true, abilities: ABILITY, x: 500 });
    settle(r);
    const x0 = r.p.body.x;
    press(r, 'KeyU');
    expect(r.p.stateName).toBe('mist_step');
    r.step(Math.ceil(MIST.durationS / DT) + 2);
    expect(r.p.stateName).toBe('idle');
    expect(r.p.body.x - x0).toBeCloseTo(MIST.distancePx, -1);
    expect(r.p.body.y).toBe(FLOOR_Y);
  });

  it('F7C-TC-03 theo hướng bấm, không bấm thì theo hướng mặt', () => {
    const r = rig({ mist: true, abilities: ABILITY, x: 800 });
    settle(r);
    r.hold('KeyA');
    r.hold('KeyU');
    r.step(1);
    r.release('KeyU');
    r.release('KeyA');
    r.step(20);
    expect(r.p.body.x).toBeLessThan(800 - 300);
    expect(r.p.facing).toBe(-1);
  });

  it('F7C-TC-03 trên không không rơi trong lúc lướt', () => {
    const r = rig({ mist: true, abilities: ABILITY, x: 500 });
    settle(r);
    press(r, 'Space');
    r.step(20);
    expect(r.p.onFloor).toBe(false);
    const y0 = r.p.body.y;
    press(r, 'KeyU');
    expect(r.p.stateName).toBe('mist_step');
    r.step(Math.floor(MIST.durationS / DT) - 2);
    expect(r.p.body.y).toBe(y0);
    r.step(5);
    expect(r.p.stateName).toBe('fall');
  });

  it('F7C-TC-04 lướt vào tường thì dừng ở tường', () => {
    const wall = { x: 700, y: FLOOR_Y - 400, w: 100, h: 400 };
    const r = rig({
      mist: true,
      abilities: ABILITY,
      x: 500,
      solids: [{ x: -100000, y: FLOOR_Y, w: 200000, h: 500 }, wall],
    });
    settle(r);
    press(r, 'KeyU');
    r.step(20);
    expect(r.p.body.x + r.p.body.w / 2).toBeCloseTo(wall.x, 0);
    expect(r.p.stateName).not.toBe('mist_step');
  });

  it('F7C-TC-05 hồi chiêu: chưa hết thì bấm không có tác dụng', () => {
    const r = rig({ mist: true, abilities: ABILITY, x: 500 });
    settle(r);
    press(r, 'KeyU');
    r.step(Math.ceil(MIST.durationS / DT) + 2);
    expect(r.p.stateName).toBe('idle');
    press(r, 'KeyU');
    expect(r.p.stateName).not.toBe('mist_step');
    r.step(Math.ceil(MIST.cooldownS / DT));
    press(r, 'KeyU');
    expect(r.p.stateName).toBe('mist_step');
  });

  it('F7C-TC-05 trên không chỉ lướt 1 lần; chạm đất thì có lại', () => {
    const r = rig({
      mist: true,
      abilities: ABILITY,
      x: 500,
      tuning: { jumpApexHeightPx: 4000, jumpTimeToApexS: 1.5 },
    });
    settle(r);
    press(r, 'Space');
    r.step(15);
    press(r, 'KeyU');
    expect(r.p.stateName).toBe('mist_step');
    r.step(Math.ceil(MIST.cooldownS / DT) + 5);
    expect(r.p.onFloor).toBe(false);
    press(r, 'KeyU');
    expect(r.p.stateName).not.toBe('mist_step');
    for (let i = 0; i < 300 && !r.p.onFloor; i++) r.step(1);
    expect(r.p.onFloor).toBe(true);
    r.step(Math.ceil(MIST.cooldownS / DT));
    press(r, 'KeyU');
    expect(r.p.stateName).toBe('mist_step');
  });

  it('F7C-TC-06 chưa có kỹ năng thì bấm dash vô tác dụng', () => {
    const r = rig({ mist: true, x: 500 });
    settle(r);
    press(r, 'KeyU');
    expect(r.p.stateName).toBe('idle');
    r.p.abilityProvider = (id) => id === 'ability_mist_step';
    r.step(3);
    press(r, 'KeyU');
    expect(r.p.stateName).toBe('mist_step');
  });
});
