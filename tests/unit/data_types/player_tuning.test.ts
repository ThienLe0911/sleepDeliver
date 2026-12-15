import { describe, expect, it } from 'vitest';
import tuningJson from '../../../data/player/player_tuning.json';
import {
  gravityPxS2,
  jumpSpeedPxS,
  loadPlayerTuning,
  validatePlayerTuning,
  type PlayerTuning,
} from '../../../src/data_types/player_tuning';

const real = loadPlayerTuning(tuningJson);

describe('PlayerTuning', () => {
  it('F1A-TC-20 data thật nạp được và hợp lệ', () => {
    expect(validatePlayerTuning(real)).toEqual([]);
  });
  it('g = 2h/t² và v0 = 2h/t', () => {
    const t = { ...real, jumpApexHeightPx: 200, jumpTimeToApexS: 0.5 };
    expect(gravityPxS2(t)).toBeCloseTo(1600, 6);
    expect(jumpSpeedPxS(t)).toBeCloseTo(800, 6);
  });
  const bad: [string, Partial<PlayerTuning>][] = [
    ['runSpeedPxS', { runSpeedPxS: 0 }],
    ['groundAccelTimeS', { groundAccelTimeS: -0.1 }],
    ['groundDecelTimeS', { groundDecelTimeS: -1 }],
    ['jumpCutFactor', { jumpCutFactor: 1.5 }],
    ['jumpCutFactor', { jumpCutFactor: 0 }],
    ['jumpApexHeightPx', { jumpApexHeightPx: 0 }],
    ['jumpBufferS', { jumpBufferS: -0.01 }],
    ['airControlFactor', { airControlFactor: 0 }],
    ['airControlFactor', { airControlFactor: 1.1 }],
    ['fallGravityMultiplier', { fallGravityMultiplier: 0 }],
    ['jumpMinHoldS', { jumpMinHoldS: real.jumpTimeToApexS }],
  ];
  for (const [name, patch] of bad) {
    it(`F1A-TC-21 sai ${name} (${JSON.stringify(patch)}) báo lỗi nêu tên trường`, () => {
      const errors = validatePlayerTuning({ ...real, ...patch });
      expect(errors.some((e) => e.includes(name))).toBe(true);
    });
  }
  it('loadPlayerTuning ném lỗi nêu tên file và trường thiếu', () => {
    const { runSpeedPxS: _omit, ...rest } = real;
    expect(() => loadPlayerTuning(rest, 'x.json')).toThrow(/x\.json: \$\.runSpeedPxS thiếu/);
  });
});
