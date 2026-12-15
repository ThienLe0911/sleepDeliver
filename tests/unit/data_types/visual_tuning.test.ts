import { describe, expect, it } from 'vitest';
import lightJson from '../../../data/visuals/light_tuning.json';
import parallaxJson from '../../../data/visuals/parallax_rain_station.json';
import rainJson from '../../../data/visuals/rain_tuning.json';
import manifestJson from '../../../data/visuals/sprite_manifest.json';
import {
  loadLightTuning,
  validateLightTuning,
  type LightTuning,
} from '../../../src/data_types/light_tuning';
import {
  loadParallaxTuning,
  validateParallaxTuning,
  type ParallaxTuning,
} from '../../../src/data_types/parallax_tuning';
import {
  loadRainTuning,
  validateRainTuning,
  type RainTuning,
} from '../../../src/data_types/rain_tuning';
import { loadSpriteManifest } from '../../../src/data_types/sprite_manifest';

const manifest = loadSpriteManifest(manifestJson);
const textures = Object.keys(manifest.sprites);
const parallax = loadParallaxTuning(parallaxJson, textures);
const light = loadLightTuning(lightJson);
const rain = loadRainTuning(rainJson);

const clone = <T>(v: T): T => structuredClone(v);
const hasField = (errors: string[], name: string): boolean => errors.some((e) => e.includes(name));

describe('F2A-TC-04 dữ liệu thật hợp lệ', () => {
  it('parallax, đèn, mưa', () => {
    expect(validateParallaxTuning(parallax, textures)).toEqual([]);
    expect(validateLightTuning(light)).toEqual([]);
    expect(validateRainTuning(rain)).toEqual([]);
  });
  it('bảy lớp, depth -5..+1 không trùng', () => {
    const depths = parallax.layers.map((l) => l.depth).sort((a, b) => a - b);
    expect(depths).toEqual([-5, -4, -3, -2, -1, 0, 1]);
  });
});

describe('F2A-TC-05 parallax sai báo lỗi nêu tên trường', () => {
  const cases: [string, (p: ParallaxTuning) => void][] = [
    ['depth', (p) => void (p.layers[1]!.depth = p.layers[0]!.depth)],
    ['scrollScaleX', (p) => void (p.layers[0]!.scrollScaleX = -0.1)],
    ['scrollScaleY', (p) => void (p.layers[0]!.scrollScaleY = -0.1)],
    ['blurLevel', (p) => void (p.layers[0]!.blurLevel = 99)],
    ['texture', (p) => void (p.layers[0]!.texture = 'khong_co')],
  ];
  for (const [name, mutate] of cases) {
    it(name, () => {
      const p = clone(parallax);
      mutate(p);
      expect(hasField(validateParallaxTuning(p, textures), name)).toBe(true);
    });
  }
});

describe('F2A-TC-06 đèn và mưa sai báo lỗi nêu tên trường', () => {
  const lightCases: [string, Partial<LightTuning>][] = [
    ['maxLights', { maxLights: 0 }],
    ['lanternRadiusPx', { lanternRadiusPx: 0 }],
    ['lanternIntensity', { lanternIntensity: 0 }],
    ['gasLampRadiusPx', { gasLampRadiusPx: 0 }],
    ['flickerAmplitude', { flickerAmplitude: 1 }],
    ['flickerPeriodS', { flickerPeriodS: 0 }],
    ['ambientColor', { ambientColor: 'xanh' }],
    ['lanternColor', { lanternColor: '#12' }],
  ];
  for (const [name, patch] of lightCases) {
    it(`đèn: ${name}`, () => {
      expect(hasField(validateLightTuning({ ...light, ...patch }), name)).toBe(true);
    });
  }
  const rainCases: [string, (r: RainTuning) => void][] = [
    ['dropCount', (r) => void (r.far.dropCount = -1)],
    ['speedPxPerS', (r) => void (r.near.speedPxPerS = 0)],
    ['lengthPx', (r) => void (r.near.lengthPx = 0)],
    ['alpha', (r) => void (r.far.alpha = 1.5)],
  ];
  for (const [name, mutate] of rainCases) {
    it(`mưa: ${name}`, () => {
      const r = clone(rain);
      mutate(r);
      expect(hasField(validateRainTuning(r), name)).toBe(true);
    });
  }
});

describe('F2A-TC-05c mức mờ sai báo lỗi nêu tên trường', () => {
  it('radiusPx và passes < 1', () => {
    const p = clone(parallax);
    p.blurLevels[0]!.radiusPx = 0;
    expect(hasField(validateParallaxTuning(p, textures), 'radiusPx')).toBe(true);
    const q = clone(parallax);
    q.blurLevels[0]!.passes = 0;
    expect(hasField(validateParallaxTuning(q, textures), 'passes')).toBe(true);
  });
});

describe('F2A-TC-05b trường hiển thị của lớp nền', () => {
  it('displayScale ≤ 0 và anchor lạ báo lỗi nêu tên trường', () => {
    const p = clone(parallax);
    p.layers[1]!.displayScale = 0;
    expect(hasField(validateParallaxTuning(p, textures), 'displayScale')).toBe(true);
    const q = clone(parallax);
    (q.layers[1] as { anchor: string }).anchor = 'giua';
    expect(hasField(validateParallaxTuning(q, textures), 'anchor')).toBe(true);
  });
});
