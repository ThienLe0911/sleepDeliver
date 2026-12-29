import { describe, expect, it } from 'vitest';
import combatJson from '../../../data/combat/combat_tuning.json';
import growthJson from '../../../data/player/growth.json';
import playerJson from '../../../data/player/player_tuning.json';
import trailJson from '../../../data/world/trail_tuning.json';
import { GameState } from '../../../src/autoload/game_state';
import { loadCombatTuning, validateCombatTuning } from '../../../src/data_types/combat_tuning';
import { FORGE_BRANCHES, loadGrowth } from '../../../src/data_types/growth_data';
import { loadPlayerTuning } from '../../../src/data_types/player_tuning';
import { loadTrailTuning } from '../../../src/data_types/trail_tuning';
import { cloneTunings, slotCount } from '../../../src/growth/apply_growth';
import { Growth } from '../../../src/growth/growth';
import { journalModel } from '../../../src/hud/journal_model';
import { ALL_ZONES } from '../../../src/zones/zone_catalog';
import { hasKey } from '../../../src/core/i18n/text';
import { reg } from '../world/trail_rooms_spec';

const DATA = loadGrowth(growthJson);
const BASE = {
  combat: loadCombatTuning(combatJson),
  player: loadPlayerTuning(playerJson),
  trail: loadTrailTuning(trailJson),
};
const RICH = 10000;

function setup(): { g: Growth; state: GameState; live: typeof BASE } {
  const state = new GameState();
  const live = cloneTunings(BASE);
  return { g: new Growth(DATA, state, BASE, live), state, live };
}

describe('Bùa rừng (F26)', () => {
  it('F26-TC-01 ô bùa theo số trang: 2, 3, 4 rồi thôi', () => {
    expect([0, 1, 2, 3, 4, 5, 9].map((n) => slotCount(DATA, n))).toEqual([2, 2, 3, 3, 4, 4, 4]);
  });

  it('F26-TC-01 nhặt thì tự gắn; hết ô thì chỉ cất; không gắn bùa chưa có', () => {
    const { g, state } = setup();
    expect(g.equip('charm_moon')).toBe(false);
    expect(g.acquire('charm_reach')).toBe(true);
    expect(g.acquire('charm_reach')).toBe(false);
    expect(g.acquire('charm_la')).toBe(false);
    g.acquire('charm_oil');
    g.acquire('charm_wind');
    expect([...state.equipped]).toEqual(['charm_reach', 'charm_oil']);
    expect(g.equip('charm_wind')).toBe(false);
    state.lettersCollected.add('a').add('b');
    expect(g.equip('charm_wind')).toBe(true);
  });

  it('F26-TC-02 từng bùa đổi đúng chỉ số; tháo hết thì về đúng gốc', () => {
    const { g, live } = setup();
    g.acquire('charm_reach');
    expect(live.combat.attacks[0].reachPx).toBeGreaterThan(BASE.combat.attacks[0].reachPx);
    g.unequip('charm_reach');
    g.acquire('charm_oil');
    expect(live.combat.lantern.oilGainPerHit).toBeGreaterThan(BASE.combat.lantern.oilGainPerHit);
    g.unequip('charm_oil');
    g.acquire('charm_wind');
    g.acquire('charm_firefly');
    expect(live.player.runSpeedPxS).toBeGreaterThan(BASE.player.runSpeedPxS);
    expect(live.trail.seedRangePx).toBeGreaterThan(BASE.trail.seedRangePx);
    g.unequip('charm_wind');
    g.unequip('charm_firefly');
    expect(live).toEqual(BASE);
  });

  it('F26-TC-02 mọi cấp rèn cho chỉ số hợp lệ và chỉ mạnh lên', () => {
    const { g, state, live } = setup();
    g.gainDust(RICH);
    const power = (): number[] => [
      live.combat.attacks.reduce((n, a) => n + a.damage, 0),
      live.combat.lantern.damage,
      -live.combat.lantern.castCost,
      live.combat.invulnerableAfterHitS,
      g.bonusHearts,
    ];
    let before = power();
    for (const b of FORGE_BRANCHES) {
      while (g.forge(b)) {
        const now = power();
        now.forEach((v, i) => expect(v).toBeGreaterThanOrEqual(before[i]!));
        expect(now).not.toEqual(before);
        expect(validateCombatTuning(live.combat)).toEqual([]);
        before = now;
      }
      expect(state.forge[b]).toBe(DATA.forge[b].length);
    }
  });

  it('F26-TC-04 thiếu bụi hoặc hết cấp thì không rèn; trừ đúng giá', () => {
    const { g, state } = setup();
    const cost = DATA.forge.blade[0]!.cost;
    g.gainDust(cost - 1);
    expect(g.forge('blade')).toBe(false);
    g.gainDust(1);
    expect(g.forge('blade')).toBe(true);
    expect(state.dreamDust).toBe(0);
    g.gainDust(RICH);
    while (g.forge('blade'));
    expect(g.nextLevel('blade')).toBeNull();
    expect(g.canForge('blade')).toBe(false);
  });

  it('F26-TC-06 bụi mơ trên bản đồ: vài cấp trước trùm, gần đủ khi tìm hết', () => {
    const rooms = reg.inZone('zone_rain_station');
    const seeds = rooms.reduce((n, r) => n + r.trail.seeds.length, 0);
    const pages = rooms.reduce((n, r) => n + r.letters.length, 0);
    const healthOf: Record<string, number> = { crow: 2, passenger: 3, ticket_swarm: 3 };
    const foes = rooms.flatMap((r) => r.enemies).reduce((n, e) => n + healthOf[e.kind]!, 0);
    const { dust, forge } = DATA;
    const costs = FORGE_BRANCHES.flatMap((b) => forge[b].map((l) => l.cost)).sort((a, b) => a - b);
    const total = costs.reduce((a, b) => a + b, 0);
    const all =
      seeds * dust.perSeed + pages * dust.perPage + foes * dust.perEnemyHealth + dust.boss;
    // Người chơi thong thả: hạ hết quái một lần, gom nửa số hạt, hai trang.
    let purse = foes * dust.perEnemyHealth + (seeds / 2) * dust.perSeed + 2 * dust.perPage;
    let levels = 0;
    for (const c of costs) {
      if (purse < c) break;
      purse -= c;
      levels += 1;
    }
    expect(levels).toBeGreaterThanOrEqual(3);
    expect(levels).toBeLessThanOrEqual(6);
    expect(all / total).toBeGreaterThan(0.85);
  });

  it('F26-TC-07 sổ tay: khóa đúng chỗ, mọi câu chữ đều có', () => {
    const { g, state } = setup();
    const away = journalModel(g, state, false);
    expect(away.charms.every((c) => !c.known && !c.enabled)).toBe(true);
    for (const id of ['charm_reach', 'charm_oil', 'charm_wind']) g.acquire(id);
    g.gainDust(RICH);
    const m = journalModel(g, state, false);
    expect(m.forge.every((f) => !f.enabled)).toBe(true);
    expect(m.charms.find((c) => c.id === 'charm_wind')).toMatchObject({
      known: true,
      enabled: false,
    });
    expect(m.charms.find((c) => c.id === 'charm_oil')).toMatchObject({ worn: true, enabled: true });
    expect(journalModel(g, state, true).forge.every((f) => f.enabled)).toBe(true);
    const keys = DATA.charms.flatMap(({ id }) => [`${id}.name`, `${id}.text`, `${id}.where`]);
    for (const b of FORGE_BRANCHES) {
      keys.push(`forge.${b}.name`);
      DATA.forge[b].forEach((_, i) => keys.push(`forge.${b}.${i + 1}`));
    }
    keys.push(m.noteKey, journalModel(g, state, true).noteKey, 'ui.journal.maxed');
    keys.push('ui.journal.unknown', 'ui.journal.forge', 'ui.journal.title', 'ui.journal.charms');
    keys.push('ui.journal.worn', 'ui.journal.slots_note', 'ui.journal.forge_title');
    keys.push('ui.hint.journal', 'ui.hint.journal_touch', 'ui.toast.charm_worn');
    keys.push('ui.toast.charm_full');
    expect(keys.filter((k) => !hasKey(k))).toEqual([]);
  });

  it('F26-TC-07 mỗi bùa có đúng một chỗ lấy', () => {
    const rooms = [...reg.all.values()];
    const placed = rooms.flatMap((r) => r.trail.charms.map((c) => c.id));
    const all = [
      ...placed,
      DATA.giftCharm,
      ...ALL_ZONES.flatMap((z) => [z.charm, z.lanternCharm]).filter((id) => id !== ''),
    ].sort();
    expect(all).toEqual(DATA.charms.map((c) => c.id).sort());
    expect(rooms.flatMap((r) => r.benches.map((b) => b.id))).toContain(DATA.giftBench);
  });

  it('F26-TC-02 dữ liệu sai bị báo tên trường', () => {
    expect(() => loadGrowth({ ...growthJson, giftCharm: 'charm_x' })).toThrow('charm_x');
    const slots = { ...growthJson.slots, max: 1 };
    expect(() => loadGrowth({ ...growthJson, slots })).toThrow('slots.max');
  });
});
