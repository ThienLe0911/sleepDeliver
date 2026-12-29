import type { ForgeBranch, GrowthData } from '../data_types/growth_data';
import { FORGE_BRANCHES } from '../data_types/growth_data';

/** Phần của `Growth` mà sổ tay cần đọc. */
export interface JournalSource {
  readonly data: GrowthData;
  readonly slots: number;
  has(id: string): boolean;
  wears(id: string): boolean;
  canForge(b: ForgeBranch): boolean;
  nextLevel(b: ForgeBranch): { cost: number } | null;
}

export interface CharmCard {
  id: string;
  /** Chưa tìm thấy thì chỉ hiện gợi ý chỗ tìm. */
  known: boolean;
  worn: boolean;
  enabled: boolean;
  titleKey: string;
  textKey: string;
}

export interface ForgeRow {
  branch: ForgeBranch;
  level: number;
  max: number;
  titleKey: string;
  /** Tác dụng của cấp kế; đã tối đa thì là câu báo tối đa. */
  textKey: string;
  cost: number | null;
  enabled: boolean;
}

export interface JournalModel {
  /** Đang ngồi trại: lò rèn lên đầu bảng. */
  resting: boolean;
  dust: number;
  used: number;
  slots: number;
  maxSlots: number;
  charms: CharmCard[];
  forge: ForgeRow[];
  noteKey: string;
}

export const forgeTextKey = (b: ForgeBranch, level: number): string => `forge.${b}.${level}`;

/** Dựng nội dung sổ tay (F26 FR5). `resting`: đang ngồi trại nên rèn được. */
export function journalModel(
  g: JournalSource,
  state: { dreamDust: number; forge: Record<ForgeBranch, number> },
  resting: boolean,
): JournalModel {
  const used = g.data.charms.filter((c) => g.wears(c.id)).length;
  return {
    resting,
    dust: state.dreamDust,
    used,
    slots: g.slots,
    maxSlots: g.data.slots.max,
    charms: g.data.charms.map(({ id }) => {
      const known = g.has(id);
      const worn = g.wears(id);
      return {
        id,
        known,
        worn,
        enabled: known && (worn || used < g.slots),
        titleKey: known ? `${id}.name` : 'ui.journal.unknown',
        textKey: known ? `${id}.text` : `${id}.where`,
      };
    }),
    forge: FORGE_BRANCHES.map((branch) => {
      const level = state.forge[branch];
      const next = g.nextLevel(branch);
      return {
        branch,
        level,
        max: g.data.forge[branch].length,
        titleKey: `forge.${branch}.name`,
        textKey: next ? forgeTextKey(branch, level + 1) : 'ui.journal.maxed',
        cost: next?.cost ?? null,
        enabled: resting && g.canForge(branch),
      };
    }),
    noteKey: resting ? 'ui.journal.at_camp' : 'ui.journal.away',
  };
}
