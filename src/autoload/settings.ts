import { EFFECT_NAMES } from '../data_types/effect_names';
import type { SettingsTuning } from '../data_types/settings_tuning';

export interface SettingsData {
  musicVolume: number;
  sfxVolume: number;
  difficultyGentleNight: boolean;
  effects: Record<string, boolean>;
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
  ) {
    this.data = this.fresh();
  }

  private fresh(): SettingsData {
    return {
      musicVolume: this.defaults?.defaultMusicVolume ?? 1,
      sfxVolume: this.defaults?.defaultSfxVolume ?? 1,
      difficultyGentleNight: false,
      effects: {},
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
