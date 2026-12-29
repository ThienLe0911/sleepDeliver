import { asArray, asNumber, asObject, asString, field } from '../core/data/validate';

export const FORGE_BRANCHES = ['blade', 'lamp', 'cloak'] as const;
export type ForgeBranch = (typeof FORGE_BRANCHES)[number];
export type ForgeLevels = Record<ForgeBranch, number>;

/** Bùa có hành vi riêng trong `CharmEffects`; các bùa còn lại chỉ đổi chỉ số. */
export const CHARM = {
  nap: 'charm_nap',
  mirror: 'charm_mirror',
  bark: 'charm_bark',
  moon: 'charm_moon',
  spore: 'charm_spore',
  scale: 'charm_scale',
  crane: 'charm_crane',
} as const;

/** Bùa rừng (F26 FR1); hệ số 1 nghĩa là không đổi. */
export interface CharmData {
  id: string;
  reachFactor: number;
  oilGainFactor: number;
  runFactor: number;
  seedRangeFactor: number;
  /** Dầu tốn cho chiêu đèn. */
  castCostFactor: number;
  /** Độ dài khoảng đỡ đúng nhịp. */
  parryFactor: number;
  /** Bụi mơ nhận được (F33 FR7). */
  dustFactor: number;
}

/** Một cấp rèn (F26 FR4): giá trị cộng thẳng vào chỉ số gốc, không cộng dồn với cấp dưới. */
export interface ForgeLevel {
  cost: number;
  comboDamage: [number, number, number];
  castCost: number;
  lanternDamage: number;
  lanternReachPx: number;
  hearts: number;
  invulnerableS: number;
}

const SLOT_KEYS = ['base', 'pagesPerSlot', 'max'] as const;
const DUST_KEYS = ['perEnemyHealth', 'perSeed', 'perPage', 'boss'] as const;
const EFFECT_KEYS = [
  'napStillS',
  'napHeal',
  'napCooldownS',
  'barkCooldownS',
  'mirrorDamage',
  'mirrorOil',
  'moonDamage',
  'moonSpeedPxS',
  'moonRangePx',
  'moonWidthPx',
  'moonHeightPx',
  'moonLiftPx',
  'craneOil',
] as const;
const FACTOR_KEYS = [
  'reachFactor',
  'oilGainFactor',
  'runFactor',
  'seedRangeFactor',
  'castCostFactor',
  'parryFactor',
  'dustFactor',
] as const;
const LEVEL_KEYS = [
  'castCost',
  'lanternDamage',
  'lanternReachPx',
  'hearts',
  'invulnerableS',
] as const;
const COMBO = [0, 0, 0] as const;

export type CharmEffectTuning = Record<(typeof EFFECT_KEYS)[number], number>;

export interface GrowthData {
  slots: Record<(typeof SLOT_KEYS)[number], number>;
  dust: Record<(typeof DUST_KEYS)[number], number>;
  /** Trại của Bà Rêu; lần đầu ngồi ở đây được tặng `giftCharm`. */
  giftBench: string;
  giftCharm: string;
  charms: CharmData[];
  effects: CharmEffectTuning;
  forge: Record<ForgeBranch, ForgeLevel[]>;
}

export function validateGrowth(g: GrowthData): string[] {
  const e: string[] = [];
  const ids = g.charms.map((c) => c.id);
  if (new Set(ids).size !== ids.length) e.push('charms có id trùng');
  for (const id of [g.giftCharm, ...Object.values(CHARM)])
    if (!ids.includes(id)) e.push(`charms thiếu "${id}"`);
  for (const k of SLOT_KEYS)
    if (!(Number.isInteger(g.slots[k]) && g.slots[k] > 0))
      e.push(`slots.${k} phải là số nguyên > 0`);
  if (g.slots.max < g.slots.base) e.push('slots.max phải >= slots.base');
  for (const k of DUST_KEYS) if (!(g.dust[k] >= 0)) e.push(`dust.${k} phải >= 0`);
  for (const k of EFFECT_KEYS) if (!(g.effects[k] > 0)) e.push(`effects.${k} phải > 0`);
  for (const c of g.charms)
    for (const k of FACTOR_KEYS) if (!(c[k] > 0)) e.push(`${c.id}.${k} phải > 0`);
  for (const b of FORGE_BRANCHES) {
    if (g.forge[b].length === 0) e.push(`forge.${b} phải có ít nhất một cấp`);
    g.forge[b].forEach((l, i) => {
      if (!(l.cost > 0)) e.push(`forge.${b}[${i}].cost phải > 0`);
      if (!Number.isInteger(l.hearts)) e.push(`forge.${b}[${i}].hearts phải là số nguyên`);
    });
  }
  return e;
}

export function loadGrowth(raw: unknown, file = 'growth.json'): GrowthData {
  const root = asObject(raw, file, '$');
  const nums = <K extends string>(key: string, keys: readonly K[]): Record<K, number> => {
    const o = asObject(field(root, key, file, '$'), file, `$.${key}`);
    return Object.fromEntries(
      keys.map((k) => [k, asNumber(field(o, k, file, `$.${key}`), file, `$.${key}.${k}`)]),
    ) as Record<K, number>;
  };
  const opt = (o: Record<string, unknown>, k: string, fallback: number, path: string): number =>
    k in o ? asNumber(o[k], file, `${path}.${k}`) : fallback;
  const text = (k: string): string => asString(field(root, k, file, '$'), file, `$.${k}`);
  const charms = asArray(field(root, 'charms', file, '$'), file, '$.charms').map((c, i) => {
    const p = `$.charms[${i}]`;
    const o = asObject(c, file, p);
    return {
      id: asString(field(o, 'id', file, p), file, `${p}.id`),
      ...(Object.fromEntries(FACTOR_KEYS.map((k) => [k, opt(o, k, 1, p)])) as Omit<
        CharmData,
        'id'
      >),
    };
  });
  const forgeRaw = asObject(field(root, 'forge', file, '$'), file, '$.forge');
  const branch = (b: ForgeBranch): ForgeLevel[] =>
    asArray(field(forgeRaw, b, file, '$.forge'), file, `$.forge.${b}`).map((l, i) => {
      const p = `$.forge.${b}[${i}]`;
      const o = asObject(l, file, p);
      const combo =
        'comboDamage' in o ? asArray(o['comboDamage'], file, `${p}.comboDamage`) : COMBO;
      return {
        cost: asNumber(field(o, 'cost', file, p), file, `${p}.cost`),
        comboDamage: COMBO.map((_, k) =>
          asNumber(combo[k], file, `${p}.comboDamage[${k}]`),
        ) as ForgeLevel['comboDamage'],
        ...(Object.fromEntries(LEVEL_KEYS.map((k) => [k, opt(o, k, 0, p)])) as Omit<
          ForgeLevel,
          'cost' | 'comboDamage'
        >),
      };
    });
  const g: GrowthData = {
    slots: nums('slots', SLOT_KEYS),
    dust: nums('dust', DUST_KEYS),
    giftBench: text('giftBench'),
    giftCharm: text('giftCharm'),
    charms,
    effects: nums('effects', EFFECT_KEYS),
    forge: { blade: branch('blade'), lamp: branch('lamp'), cloak: branch('cloak') },
  };
  const errors = validateGrowth(g);
  if (errors.length > 0) throw new Error(`${file}: ${errors.join('; ')}`);
  return g;
}
