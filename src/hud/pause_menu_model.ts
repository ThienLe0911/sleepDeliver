import type { SettingsData } from '../autoload/settings';
import { EFFECT_NAMES, type EffectName } from '../data_types/effect_names';

export interface SliderRow {
  id: 'musicVolume' | 'sfxVolume';
  labelKey: string;
  value: number;
  step: number;
}
export interface CheckRow {
  id: string;
  labelKey: string;
  checked: boolean;
}
export interface PauseMenuModel {
  titleKey: string;
  resumeKey: string;
  sliders: SliderRow[];
  gentle: CheckRow & { hintKey: string };
  effectsTitleKey: string;
  effectsNoteKey: string;
  effects: (CheckRow & { id: EffectName })[];
}

/** Mọi key văn bản của menu tạm dừng (test kiểm đủ trong `text.csv`). */
export const PAUSE_MENU_KEYS: string[] = [
  'ui.touch.pause',
  'ui.pause.title',
  'ui.pause.resume',
  'ui.pause.music',
  'ui.pause.sfx',
  'ui.pause.gentle',
  'ui.pause.gentle_hint',
  'ui.pause.effects',
  'ui.pause.effects_note',
  ...EFFECT_NAMES.map((n) => `ui.pause.effect.${n}`),
];

/**
 * Dựng mô hình menu từ `Settings` (F9 FR3). `gentleOn` là giá trị đang dùng thật
 * (`?gentle=` có thể thắng Settings).
 */
export function pauseMenuModel(
  data: SettingsData,
  gentleOn: boolean,
  volumeStep: number,
): PauseMenuModel {
  return {
    titleKey: 'ui.pause.title',
    resumeKey: 'ui.pause.resume',
    sliders: [
      { id: 'musicVolume', labelKey: 'ui.pause.music', value: data.musicVolume, step: volumeStep },
      { id: 'sfxVolume', labelKey: 'ui.pause.sfx', value: data.sfxVolume, step: volumeStep },
    ],
    gentle: {
      id: 'gentle',
      labelKey: 'ui.pause.gentle',
      hintKey: 'ui.pause.gentle_hint',
      checked: gentleOn,
    },
    effectsTitleKey: 'ui.pause.effects',
    effectsNoteKey: 'ui.pause.effects_note',
    effects: EFFECT_NAMES.map((name) => ({
      id: name,
      labelKey: `ui.pause.effect.${name}`,
      checked: data.effects[name] !== false,
    })),
  };
}
