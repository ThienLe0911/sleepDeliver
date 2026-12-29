import { FORGE_BRANCHES, type ForgeLevels } from './growth_data';
import { MIST_STEP_ABILITY } from './mist_step_tuning';
import { FIREFLY_WINGS_ABILITY } from './double_jump_tuning';

export const SAVE_VERSION = 3;

export interface SaveData {
  version: number;
  /** Ghế đá cuối cùng đã ngồi; `null` khi chưa ngồi ghế nào. */
  lastBenchId: string | null;
  /** Trạng thái từng khu (F6 điền): `{ zoneId: 'RESTLESS' | 'TRANSITIONING' | 'ASLEEP' }`. */
  zones: Record<string, string>;
  lettersCollected: string[];
  abilities: string[];
  /** Hạt mơ đã nhặt (F23). */
  dreamSeeds: string[];
  /** Đèn lồng đã thắp (F30); bản lưu cũ không có trường này. */
  lanternsLit?: string[];
  /** Bụi mơ, bùa và cấp rèn (F26). */
  dreamDust: number;
  charms: string[];
  equipped: string[];
  forge: ForgeLevels;
  /** Máu và dầu lúc ngồi ghế; `null` khi chưa lưu lần nào. */
  player: { health: number; lampOil: number } | null;
}

/** Bù cho người đã chơi trước F26 (FR7); khớp `data/player/growth.json` lúc phát hành. */
const V3_BACKPAY = { perSeed: 5, perPage: 20, bossCharm: 'charm_firefly' };

const listOf = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

/** Chuyển bản lưu `version` cũ lên bản kế (F5a FR3). Khóa là version nguồn. */
export type Migration = (raw: Record<string, unknown>) => Record<string, unknown>;
export const MIGRATIONS: Record<number, Migration> = {
  // F23: thêm hạt mơ. Ai từng ngồi trại đều đã qua miếu đom đóm trên bản đồ mới, nên cấp sẵn Cánh
  // Đom Đóm để không kẹt giữa đường.
  1: (raw) => {
    const had = Array.isArray(raw['abilities']) ? (raw['abilities'] as unknown[]) : null;
    const rested = typeof raw['lastBenchId'] === 'string';
    return {
      ...raw,
      version: 2,
      dreamSeeds: [],
      abilities: had && rested ? [...had, FIREFLY_WINGS_ABILITY] : raw['abilities'],
    };
  },
  2: (raw) => {
    const won = listOf(raw['abilities']).includes(MIST_STEP_ABILITY);
    const charms = won ? [V3_BACKPAY.bossCharm] : [];
    return {
      ...raw,
      version: 3,
      dreamDust:
        listOf(raw['dreamSeeds']).length * V3_BACKPAY.perSeed +
        listOf(raw['lettersCollected']).length * V3_BACKPAY.perPage,
      charms,
      equipped: [...charms],
      forge: { blade: 0, lamp: 0, cloak: 0 },
    };
  },
};

const isStringArray = (v: unknown): boolean =>
  Array.isArray(v) && v.every((x) => typeof x === 'string');

/** Trả danh sách lỗi, mỗi lỗi nêu tên trường. Rỗng nghĩa là hợp lệ. */
export function validateSave(d: SaveData): string[] {
  const errors: string[] = [];
  if (!Number.isInteger(d.version)) errors.push('version phải là số nguyên');
  if (d.lastBenchId !== null && typeof d.lastBenchId !== 'string') {
    errors.push('lastBenchId phải là chuỗi hoặc null');
  }
  const z = d.zones as unknown;
  if (typeof z !== 'object' || z === null || Array.isArray(z)) {
    errors.push('zones phải là object');
  } else if (!Object.values(z).every((v) => typeof v === 'string')) {
    errors.push('zones phải có giá trị chuỗi');
  }
  if (!isStringArray(d.lettersCollected)) errors.push('lettersCollected phải là mảng chuỗi');
  if (!isStringArray(d.abilities)) errors.push('abilities phải là mảng chuỗi');
  if (!isStringArray(d.dreamSeeds)) errors.push('dreamSeeds phải là mảng chuỗi');
  if (d.lanternsLit !== undefined && !isStringArray(d.lanternsLit))
    errors.push('lanternsLit phải là mảng chuỗi');
  if (!isStringArray(d.charms)) errors.push('charms phải là mảng chuỗi');
  if (!isStringArray(d.equipped)) errors.push('equipped phải là mảng chuỗi');
  if (!(Number.isInteger(d.dreamDust) && d.dreamDust >= 0))
    errors.push('dreamDust phải là số nguyên >= 0');
  for (const b of FORGE_BRANCHES) {
    const level = (d.forge as Partial<ForgeLevels> | undefined)?.[b];
    if (!(Number.isInteger(level) && level! >= 0)) errors.push(`forge.${b} phải là số nguyên >= 0`);
  }
  if (d.player !== null) {
    if (!(typeof d.player?.health === 'number' && d.player.health >= 0)) {
      errors.push('player.health phải là số >= 0');
    }
    if (!(typeof d.player?.lampOil === 'number' && d.player.lampOil >= 0)) {
      errors.push('player.lampOil phải là số >= 0');
    }
  }
  return errors;
}

/**
 * Nâng dữ liệu thô lên `SAVE_VERSION` và kiểm tra (F5a FR3). Trả `null` khi thiếu/sai `version`,
 * `version` lớn hơn hiện tại, thiếu migration, hoặc dữ liệu cuối không hợp lệ.
 */
export function migrate(
  raw: unknown,
  migrations: Record<number, Migration> = MIGRATIONS,
): SaveData | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null;
  let cur = raw as Record<string, unknown>;
  while (typeof cur['version'] === 'number' && cur['version'] < SAVE_VERSION) {
    const step = migrations[cur['version']];
    if (!step) return null;
    cur = step(cur);
  }
  if (cur['version'] !== SAVE_VERSION) return null;
  const data = cur as unknown as SaveData;
  return validateSave(data).length === 0 ? data : null;
}
