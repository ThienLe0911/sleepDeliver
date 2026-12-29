import type { CombatTuning } from '../data_types/combat_tuning';
import type { ForgeLevel, ForgeLevels, GrowthData } from '../data_types/growth_data';
import type { PlayerTuning } from '../data_types/player_tuning';
import type { TrailTuning } from '../data_types/trail_tuning';

/** Ba bộ thông số mà bùa và cấp rèn được đổi (ADR 014). */
export interface Tunings {
  combat: CombatTuning;
  player: PlayerTuning;
  trail: TrailTuning;
}

export interface Loadout {
  equipped: ReadonlySet<string>;
  forge: ForgeLevels;
}

export const cloneTunings = (t: Tunings): Tunings => structuredClone(t);

/** Số ô bùa theo số trang nhật ký đã có (F26 AC1). */
export function slotCount(g: GrowthData, pages: number): number {
  return Math.min(g.slots.max, g.slots.base + Math.floor(pages / g.slots.pagesPerSlot));
}

/**
 * Ghi đè `live` bằng gốc + bùa + cấp rèn (F26 BR2). Luôn tính lại từ `base` nên không cộng dồn.
 * Trả số tim thêm của áo.
 */
export function applyGrowth(base: Tunings, live: Tunings, g: GrowthData, l: Loadout): number {
  const level = (b: keyof ForgeLevels): ForgeLevel | undefined => g.forge[b][l.forge[b] - 1];
  const worn = g.charms.filter((c) => l.equipped.has(c.id));
  const factor = (pick: (c: (typeof worn)[number]) => number): number =>
    worn.reduce((n, c) => n * pick(c), 1);
  const reach = factor((c) => c.reachFactor);
  const blade = level('blade');
  live.combat.attacks.forEach((a, i) => {
    const from = base.combat.attacks[i]!;
    a.damage = from.damage + (blade?.comboDamage[i] ?? 0);
    a.reachPx = Math.round(from.reachPx * reach);
  });
  const lamp = level('lamp');
  const lantern = base.combat.lantern;
  live.combat.lantern.castCost = Math.round(
    (lantern.castCost + (lamp?.castCost ?? 0)) * factor((c) => c.castCostFactor),
  );
  live.combat.guard.parryWindowS = base.combat.guard.parryWindowS * factor((c) => c.parryFactor);
  live.combat.lantern.damage = lantern.damage + (lamp?.lanternDamage ?? 0);
  live.combat.lantern.reachPx = lantern.reachPx + (lamp?.lanternReachPx ?? 0);
  live.combat.lantern.oilGainPerHit = Math.round(
    lantern.oilGainPerHit * factor((c) => c.oilGainFactor),
  );
  const cloak = level('cloak');
  live.combat.invulnerableAfterHitS =
    base.combat.invulnerableAfterHitS + (cloak?.invulnerableS ?? 0);
  live.player.runSpeedPxS = base.player.runSpeedPxS * factor((c) => c.runFactor);
  live.trail.seedRangePx = base.trail.seedRangePx * factor((c) => c.seedRangeFactor);
  return cloak?.hearts ?? 0;
}
