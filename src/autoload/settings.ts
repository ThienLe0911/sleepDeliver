import { EFFECT_NAMES } from '../data_types/effect_names';
import type { SettingsTuning } from '../data_types/settings_tuning';
import type { InputMapData } from '../data_types/input_map';
import type { RemapTuning } from '../data_types/remap_tuning';
import { sanitizeKeyBindings, type KeyBindings } from '../core/input/key_bindings';

export interface SettingsData {
  musicVolume: number;
  sfxVolume: number;
  difficultyGentleNight: boolean;
  effects: Record<string, boolean>;
  /** Tự giảm hiệu ứng khi máy chậm (F16). */
  autoEffects: boolean;
  /** Hiệu ứng đã bị tự tắt vì máy chậm (F16); không lẫn với lựa chọn tay trong `effects`. */
  autoOff: string[];
  /** Phím chính người chơi đã đổi (F13). */
  keyBindings: KeyBindings;
}

/** Bản đồ input mặc định và luật đổi phím, để lọc `keyBindings` khi nạp (F13 FR4). */
export interface RemapContext {
  map: InputMapData;
  tuning: RemapTuning;
}

export const SETTINGS_KEY = 'sleepdeliver.settings';

export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function clamp01(v: unknown, fallback: number): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return fallback;
  return Math.min(1, Math.max(0, v));
}

/**
 * Tùy chọn của người chơi (F9 FR1), lưu `localStorage`. Nạp chịu được JSON hỏng hoặc sai kiểu:
 * dùng mặc định, kẹp âm lượng vào 0..1, bỏ tên hiệu ứng lạ.
 */
export class Settings {
  data: SettingsData;

  constructor(
    private readonly storage: KeyValueStorage,
    private readonly defaults?: SettingsTuning,
    private readonly remap?: RemapContext,
  ) {
    this.data = this.fresh();
  }

  private fresh(): SettingsData {
    return {
      musicVolume: this.defaults?.defaultMusicVolume ?? 1,
      sfxVolume: this.defaults?.defaultSfxVolume ?? 1,
      difficultyGentleNight: false,
      effects: {},
      autoEffects: true,
      autoOff: [],
      keyBindings: {},
    };
  }

  load(): void {
    const d = this.fresh();
    this.data = d;
    const raw = this.storage.getItem(SETTINGS_KEY);
    if (raw === null) return;
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return;
    }
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return;
    const o = parsed as Record<string, unknown>;
    d.musicVolume = clamp01(o['musicVolume'], d.musicVolume);
    d.sfxVolume = clamp01(o['sfxVolume'], d.sfxVolume);
    if (typeof o['difficultyGentleNight'] === 'boolean') {
      d.difficultyGentleNight = o['difficultyGentleNight'];
    }
    if (this.remap) {
      d.keyBindings = sanitizeKeyBindings(o['keyBindings'], this.remap.map, this.remap.tuning);
    }
    if (typeof o['autoEffects'] === 'boolean') d.autoEffects = o['autoEffects'];
    const off = o['autoOff'];
    if (Array.isArray(off)) {
      d.autoOff = EFFECT_NAMES.filter((n) => off.includes(n));
    }
    const fx = o['effects'];
    if (typeof fx === 'object' && fx !== null && !Array.isArray(fx)) {
      for (const name of EFFECT_NAMES) {
        const v = (fx as Record<string, unknown>)[name];
        if (typeof v === 'boolean') d.effects[name] = v;
      }
    }
  }

  save(): void {
    this.storage.setItem(SETTINGS_KEY, JSON.stringify(this.data));
  }
}
