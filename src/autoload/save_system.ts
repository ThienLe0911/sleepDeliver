import { migrate, type SaveData } from '../data_types/save_data';

/** Khóa lưu một ô duy nhất (F5a Q2). */
export const SAVE_KEY = 'sleepdeliver.save.0';

/** Giao diện nhỏ của nơi lưu để test bằng bộ nhớ; thật dùng `localStorage`. */
export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export class MemoryStore implements KeyValueStore {
  private readonly map = new Map<string, string>();
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
  removeItem(key: string): void {
    this.map.delete(key);
  }
}

/** Ghi và đọc `save.0` (F5a FR3). Mọi lỗi lưu trữ chỉ ghi cảnh báo, không làm sập game. */
export class SaveSystem {
  constructor(
    private readonly store: KeyValueStore,
    private readonly warn: (message: string) => void = (m) => console.warn(m),
  ) {}

  save(data: SaveData): void {
    try {
      this.store.setItem(SAVE_KEY, JSON.stringify(data));
    } catch (e) {
      this.warn(`Không ghi được save: ${String(e)}`);
    }
  }

  load(): SaveData | null {
    let text: string | null;
    try {
      text = this.store.getItem(SAVE_KEY);
    } catch (e) {
      this.warn(`Không đọc được save: ${String(e)}`);
      return null;
    }
    if (text === null) return null;
    try {
      const data = migrate(JSON.parse(text));
      if (!data) this.warn('Save không hợp lệ, bỏ qua');
      return data;
    } catch (e) {
      this.warn(`Save hỏng, bỏ qua: ${String(e)}`);
      return null;
    }
  }

  clear(): void {
    try {
      this.store.removeItem(SAVE_KEY);
    } catch (e) {
      this.warn(`Không xóa được save: ${String(e)}`);
    }
  }
}
