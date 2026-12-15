import { describe, expect, it } from 'vitest';
import manifestJson from '../../../data/visuals/sprite_manifest.json';
import postfxJson from '../../../data/visuals/postfx_tuning.json';
import {
  loadPostFxTuning,
  validatePostFxTuning,
  type PostFxTuning,
} from '../../../src/data_types/postfx_tuning';
import { loadSpriteManifest } from '../../../src/data_types/sprite_manifest';

const manifest = loadSpriteManifest(manifestJson);
const lutIds = Object.keys(manifest.luts);
const tuning = loadPostFxTuning(postfxJson, lutIds);
const hasField = (errors: string[], name: string): boolean => errors.some((e) => e.includes(name));

describe('F2B-TC-08 dữ liệu thật hợp lệ', () => {
  it('postfx_tuning.json', () => {
    expect(validatePostFxTuning(tuning, lutIds)).toEqual([]);
  });
  it('danh mục có ba LUT placeholder', () => {
    expect(lutIds.sort()).toEqual(['lut_asleep', 'lut_identity', 'lut_restless']);
  });
});

describe('F2B-TC-09 trường sai báo lỗi nêu tên trường', () => {
  const cases: [string, Partial<PostFxTuning>][] = [
    ['lutBlend', { lutBlend: 1.2 }],
    ['grainAmplitude', { grainAmplitude: -0.1 }],
    ['grainSpeedHz', { grainSpeedHz: 0 }],
    ['vignetteStrength', { vignetteStrength: 2 }],
    ['vignetteRadius', { vignetteRadius: 0 }],
    ['chromaticAberrationPx', { chromaticAberrationPx: -1 }],
    ['bloomThreshold', { bloomThreshold: 1.5 }],
    ['bloomStrength', { bloomStrength: -1 }],
    ['bloomRadiusPx', { bloomRadiusPx: 0 }],
    ['lutA', { lutA: 'khong_co' }],
    ['lutB', { lutB: 'khong_co' }],
  ];
  for (const [name, patch] of cases) {
    it(name, () => {
      expect(hasField(validatePostFxTuning({ ...tuning, ...patch }, lutIds), name)).toBe(true);
    });
  }
});
