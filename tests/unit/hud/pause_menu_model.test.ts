import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { hasKey } from '../../../src/core/i18n/text';
import { EFFECT_NAMES } from '../../../src/data_types/effect_names';
import { PAUSE_MENU_KEYS, pauseMenuModel } from '../../../src/hud/pause_menu_model';

const data = {
  musicVolume: 0.4,
  sfxVolume: 0.7,
  difficultyGentleNight: false,
  autoEffects: true,
  autoOff: [],
  effects: { rain: false } as Record<string, boolean>,
  keyBindings: {},
};

describe('pauseMenuModel (F9 T4)', () => {
  it('F9-TC-06 đủ 2 thanh trượt, Đêm Nhẹ, 8 hiệu ứng; giá trị khớp Settings', () => {
    const m = pauseMenuModel(data, true, 0.1);
    expect(m.sliders.map((s) => [s.id, s.value, s.step])).toEqual([
      ['musicVolume', 0.4, 0.1],
      ['sfxVolume', 0.7, 0.1],
    ]);
    expect(m.gentle.checked).toBe(true);
    expect(m.effects.map((e) => e.id)).toEqual([...EFFECT_NAMES]);
    expect(m.effects).toHaveLength(8);
    expect(m.effects.find((e) => e.id === 'rain')!.checked).toBe(false);
    expect(m.effects.filter((e) => e.checked)).toHaveLength(7);
  });

  it('F9-TC-07 mọi key menu có trong text.csv và không rỗng', () => {
    const csv = readFileSync('localization/text.csv', 'utf8');
    for (const k of PAUSE_MENU_KEYS) {
      expect(hasKey(k), k).toBe(true);
      expect(csv).toMatch(new RegExp(`^${k.replace(/\./g, '\\.')},.+$`, 'm'));
    }
  });
});
