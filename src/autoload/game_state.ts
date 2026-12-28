import { SAVE_VERSION, type SaveData } from '../data_types/save_data';

/** Trạng thái tiến trình (F5a FR2): nguồn của `SaveData`; F6–F8 điền `zones`, thư, kỹ năng. */
export class GameState {
  readonly lettersCollected = new Set<string>();
  readonly abilities = new Set<string>();
  /** Id hạt mơ đã nhặt (F23 FR7). */
  readonly dreamSeeds = new Set<string>();
  zones: Record<string, string> = {};
  lastBenchId: string | null = null;
  player: { health: number; lampOil: number } | null = null;

  export(): SaveData {
    return {
      version: SAVE_VERSION,
      lastBenchId: this.lastBenchId,
      zones: { ...this.zones },
      lettersCollected: [...this.lettersCollected],
      abilities: [...this.abilities],
      dreamSeeds: [...this.dreamSeeds],
      player: this.player ? { ...this.player } : null,
    };
  }

  /** Nạp lại; xóa dữ liệu cũ, trường thiếu hoặc sai kiểu dùng mặc định. */
  import(data: Partial<SaveData>): void {
    this.lettersCollected.clear();
    this.abilities.clear();
    this.dreamSeeds.clear();
    for (const id of data.lettersCollected ?? []) this.lettersCollected.add(String(id));
    for (const id of data.abilities ?? []) this.abilities.add(String(id));
    for (const id of data.dreamSeeds ?? []) this.dreamSeeds.add(String(id));
    this.zones = { ...(data.zones ?? {}) };
    this.lastBenchId = typeof data.lastBenchId === 'string' ? data.lastBenchId : null;
    this.player = data.player ? { ...data.player } : null;
  }
}
