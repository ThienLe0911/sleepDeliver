import type { SettingsData } from '../autoload/settings';
import { EFFECT_NAMES, type EffectName } from '../data_types/effect_names';
import type { Action } from '../data_types/input_map';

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
/** Một hàng đổi phím (F13 FR8). */
export interface KeyRow {
  action: Action;
  labelKey: string;
  /** Tên phím hiện tại, đã qua `keyLabel`. */
  keyText: string;
  /** Đang chờ người chơi bấm phím mới. */
  capturing: boolean;
}
export interface KeysSection {
  rows: KeyRow[];
  /** Key văn bản báo lỗi ngắn (ví dụ phím không dùng được), hoặc null. */
  messageKey: string | null;
}
export interface PauseMenuModel {
  titleKey: string;
  resumeKey: string;
  journalKey: string;
  sliders: SliderRow[];
  gentle: CheckRow & { hintKey: string };
  effectsTitleKey: string;
  effectsNoteKey: string;
  effects: (CheckRow & { id: EffectName })[];
  /** Ô tự giảm hiệu ứng và danh sách đã tự tắt (F16 FR6). */
  auto: CheckRow & { offTitleKey: string; offLabelKeys: string[] };
  keysTitleKey: string;
  keysNoteKey: string;
  keysResetKey: string;
  keysCapturingKey: string;
  keys: KeysSection;
}

/** Mọi key văn bản của menu tạm dừng (test kiểm đủ trong `text.csv`). */
export const PAUSE_MENU_KEYS: string[] = [
  'ui.touch.pause',
  'ui.pause.title',
  'ui.pause.resume',
  'ui.pause.journal',
  'ui.pause.music',
  'ui.pause.sfx',
  'ui.pause.gentle',
  'ui.pause.gentle_hint',
  'ui.pause.effects',
  'ui.pause.effects_note',
  'ui.pause.auto_effects',
  'ui.pause.auto_off',
  ...EFFECT_NAMES.map((n) => `ui.pause.effect.${n}`),
  'ui.pause.keys',
  'ui.pause.keys_note',
  'ui.pause.keys_reset',
  'ui.pause.keys_capturing',
  'ui.pause.keys_rejected',
];

/** Key nhãn của một action đổi được (F13 FR8). */
export const keyActionLabelKey = (a: Action): string => `ui.pause.keys.${a}`;

/**
 * Dựng mô hình menu từ `Settings` (F9 FR3). `gentleOn` là giá trị đang dùng thật
 * (`?gentle=` có thể thắng Settings).
 */
export function pauseMenuModel(
  data: SettingsData,
  gentleOn: boolean,
  volumeStep: number,
  keys: KeysSection = { rows: [], messageKey: null },
): PauseMenuModel {
  return {
    titleKey: 'ui.pause.title',
    resumeKey: 'ui.pause.resume',
    journalKey: 'ui.pause.journal',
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
      checked: data.effects[name] !== false && !data.autoOff.includes(name),
    })),
    auto: {
      id: 'autoEffects',
      labelKey: 'ui.pause.auto_effects',
      checked: data.autoEffects,
      offTitleKey: 'ui.pause.auto_off',
      offLabelKeys: data.autoOff.map((n) => `ui.pause.effect.${n}`),
    },
    keysTitleKey: 'ui.pause.keys',
    keysNoteKey: 'ui.pause.keys_note',
    keysResetKey: 'ui.pause.keys_reset',
    keysCapturingKey: 'ui.pause.keys_capturing',
    keys,
  };
}
