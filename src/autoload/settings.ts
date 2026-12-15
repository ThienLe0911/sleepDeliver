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

/** Khung rỗng: chỉ lưu và nạp. Giá trị mặc định thật được chốt ở F9. */
export class Settings {
  data: SettingsData = {
    musicVolume: 1,
    sfxVolume: 1,
    difficultyGentleNight: false,
    effects: {},
  };

  constructor(private readonly storage: KeyValueStorage) {}

  load(): void {
    const raw = this.storage.getItem(SETTINGS_KEY);
    if (raw !== null)
      this.data = {
        ...this.data,
        ...(JSON.parse(raw) as Partial<SettingsData>),
      };
  }

  save(): void {
    this.storage.setItem(SETTINGS_KEY, JSON.stringify(this.data));
  }
}
