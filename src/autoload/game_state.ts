import { FORGE_BRANCHES, type ForgeLevels } from '../data_types/growth_data';
import { SAVE_VERSION, type SaveData } from '../data_types/save_data';

/** Trạng thái tiến trình (F5a FR2): nguồn của `SaveData`; F6–F8 điền `zones`, thư, kỹ năng. */
export class GameState {
  readonly lettersCollected = new Set<string>();
  readonly abilities = new Set<string>();
  /** Id hạt mơ đã nhặt (F23 FR7). */
  readonly dreamSeeds = new Set<string>();
  /** Id đèn lồng đã thắp (F30 FR3). */
  readonly lanternsLit = new Set<string>();
  /** Bùa đã có và đang gắn, bụi mơ, cấp rèn (F26); chỉ `Growth` ghi. */
  readonly charms = new Set<string>();
  readonly equipped = new Set<string>();
  dreamDust = 0;
  readonly forge: ForgeLevels = { blade: 0, lamp: 0, cloak: 0 };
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
      lanternsLit: [...this.lanternsLit],
      dreamDust: this.dreamDust,
      charms: [...this.charms],
      equipped: [...this.equipped],
      forge: { ...this.forge },
      player: this.player ? { ...this.player } : null,
    };
  }

  /** Nạp lại; xóa dữ liệu cũ, trường thiếu hoặc sai kiểu dùng mặc định. */
  import(data: Partial<SaveData>): void {
    this.lettersCollected.clear();
    this.abilities.clear();
    this.dreamSeeds.clear();
    this.lanternsLit.clear();
    this.charms.clear();
    this.equipped.clear();
    for (const id of data.lettersCollected ?? []) this.lettersCollected.add(String(id));
    for (const id of data.abilities ?? []) this.abilities.add(String(id));
    for (const id of data.dreamSeeds ?? []) this.dreamSeeds.add(String(id));
    for (const id of data.lanternsLit ?? []) this.lanternsLit.add(String(id));
    for (const id of data.charms ?? []) this.charms.add(String(id));
    for (const id of data.equipped ?? []) this.equipped.add(String(id));
    this.dreamDust = typeof data.dreamDust === 'number' ? data.dreamDust : 0;
    for (const b of FORGE_BRANCHES) this.forge[b] = data.forge?.[b] ?? 0;
    this.zones = { ...(data.zones ?? {}) };
    this.lastBenchId = typeof data.lastBenchId === 'string' ? data.lastBenchId : null;
    this.player = data.player ? { ...data.player } : null;
  }
}
