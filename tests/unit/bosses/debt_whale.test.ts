import { describe, expect, it } from 'vitest';
import bossJson from '../../../data/bosses/debt_whale.json';
import shotsJson from '../../../data/camera/cinematic_shots.json';
import { EventBus } from '../../../src/autoload/event_bus';
import { GameState } from '../../../src/autoload/game_state';
import { Boss } from '../../../src/bosses/boss';
import { attachBossAftermath } from '../../../src/bosses/boss_aftermath';
import { BossFight } from '../../../src/bosses/boss_fight';
import type { BossHazard } from '../../../src/bosses/boss_hazard';
import { CinematicDirector } from '../../../src/camera/cinematic_director';
import { newSwingId, type AttackInfo } from '../../../src/combat/attack_info';
import { CombatWorld } from '../../../src/combat/combat_world';
import { FeedbackDirector } from '../../../src/combat/feedback_director';
import { loadBossData } from '../../../src/data_types/boss_data';
import { loadShots } from '../../../src/data_types/cinematic_shots';
import { zoneBundle } from '../../../src/zones/zone_catalog';
import { ZoneState, ZoneStateMachine } from '../../../src/zones/zone_state_machine';
import { COMBAT, DT, FLOOR_Y, rig, settle } from '../player/fixtures';
import { reg } from '../world/trail_rooms_spec';

const data = loadBossData(bossJson, 'debt_whale.json');
const blow = (damage = 1): AttackInfo => ({
  damage,
  knockbackPxS: 0,
  hitStopS: 0,
  shakeStrength: 0,
  parryable: false,
  grantsOil: false,
  ownerId: 'lam',
  faction: 'player',
  swingId: newSwingId(),
});

function scene() {
  const r = rig({ combat: true, x: 1700 });
  settle(r);
  const bus = new EventBus();
  const boss = new Boss(data, 1700, FLOOR_Y);
  const world = new CombatWorld(r.p, [boss], COMBAT, new FeedbackDirector(bus));
  const fight = new BossFight({
    data,
    boss,
    shot: loadShots(shotsJson)['debt_whale_intro']!,
    director: new CinematicDirector(),
    bus,
    world,
    lockInput: (on) => r.input.setLocked(on),
    trigger: { x: 640, y: 0, w: 2200, h: 2000 },
    groundY: FLOOR_Y,
  });
  let won = 0;
  fight.onDefeated = () => (won += 1);
  const seen = new Map<BossHazard, { born: number; hot: number | null }>();
  const rises: { x: number; warnS: number }[] = [];
  let n = 0;
  let warnFrom = 0;
  let depth: string = boss.depth;
  const tick = (count = 1): void => {
    for (let i = 0; i < count; i++) {
      n += 1;
      r.p.health!.current = COMBAT.maxHealth;
      world.step(DT);
      fight.step(DT, {
        x: r.p.body.x,
        y: r.p.body.y,
        facing: r.p.facing,
        w: r.p.body.w,
        h: r.p.body.h,
        onFloor: r.p.onFloor,
      });
      if (boss.depth !== depth) {
        if (boss.depth === 'warning') warnFrom = n;
        if (boss.depth === 'up') rises.push({ x: boss.body.x, warnS: (n - warnFrom) * DT });
        depth = boss.depth;
      }
      for (const h of fight.hazards) {
        const s = seen.get(h) ?? { born: n, hot: null };
        if (h.active && s.hot === null) s.hot = n;
        seen.set(h, s);
      }
    }
  };
  const until = (cond: () => boolean, max = 60 * 40): void => {
    for (let i = 0; i < max && !cond(); i++) tick();
    expect(cond()).toBe(true);
  };
  const start = (): void => until(() => fight.state === 'fighting', 900);
  return { r, boss, fight, tick, until, start, seen, rises, won: () => won };
}

describe('Kình Ngư (F34)', () => {
  it('F34-TC-01 chỉ mất máu khi đã trồi hẳn', () => {
    const s = scene();
    expect(s.boss.takeHit(blow(), 1)).toBe(0);
    s.start();
    for (const depth of ['under', 'warning', 'rising'] as const) {
      s.until(() => s.boss.depth === depth || s.boss.depth === 'up', 600);
      if (s.boss.depth === 'up') continue;
      expect(s.boss.hurtbox, depth).toBeNull();
      expect(s.boss.takeHit(blow(), 1), depth).toBe(0);
    }
    s.until(() => s.boss.depth === 'up');
    expect(s.boss.hurtbox).not.toBeNull();
    expect(s.boss.takeHit(blow(), 1)).toBe(1);
  });

  it('F34-TC-02 lần nào cũng trồi ở chỗ khác lần trước, báo hơn một giây, dưới một chỗ đứng', () => {
    const s = scene();
    s.start();
    s.tick(60 * 45);
    expect(s.rises.length).toBeGreaterThanOrEqual(3);
    s.rises.forEach((r, i) => {
      expect(r.warnS).toBeGreaterThan(1);
      if (i > 0) expect(r.x).not.toBe(s.rises[i - 1]!.x);
    });
    const room = reg.get('k5_ledger_deep');
    const near = (x: number): boolean =>
      room.trail.movers.some((m) => x > m.from.x - 100 && x < m.from.x + m.w + 100) ||
      room.solids.some((o) => o.oneWay && o.y > 1290 && x > o.x && x < o.x + o.w);
    for (const p of Object.values(data.patterns))
      if (p.type === 'surfacing')
        for (const dx of p.spots) expect(near(room.boss!.x + dx), String(dx)).toBe(true);
  });

  it('F34-TC-03 Cột Nước, Mưa Giấy, Sóng Đuôi đều báo trước; đòn nào cũng 1 tim', () => {
    const s = scene();
    s.start();
    s.until(() => s.boss.depth === 'up');
    s.boss.takeHit(blow(50), 1);
    s.tick(60 * 45);
    const kinds = new Set<string>();
    for (const [h, t] of s.seen) {
      if (t.hot === null) continue;
      kinds.add(h.id.split('_').at(-2)!);
      expect((t.hot - t.born) * DT, h.id).toBeGreaterThan(0.8);
    }
    expect([...kinds].sort()).toEqual(['page', 'ring', 'root']);
    for (const [id, p] of Object.entries(data.patterns))
      if ('damage' in p) expect(p.damage, id).toBe(1);
  });

  it('F34-TC-04 đổi pha hoặc ngã thì dọn sạch vật nguy hiểm và lặn', () => {
    const s = scene();
    s.start();
    s.until(() => s.boss.depth === 'up');
    s.boss.takeHit(blow(30), 1);
    s.until(() => s.fight.runner.phaseIndex === 1, 60);
    expect(s.boss.depth).toBe('under');
    expect(s.fight.hazards.filter((h) => h.active)).toEqual([]);
    s.until(() => s.fight.hazards.some((h) => h.active));
    s.r.p.respawn();
    expect([s.fight.state, s.boss.depth, s.boss.healthFraction]).toEqual(['waiting', 'under', 1]);
    expect(s.fight.hazards.filter((h) => !h.expired)).toEqual([]);
  });

  it('F34-TC-05 hết máu thì thắng đúng một lần; chỉ Khu 3 ngủ và có Ghe Giấy', () => {
    const s = scene();
    s.start();
    s.until(() => s.boss.depth === 'up');
    s.boss.takeHit(blow(99), 1);
    s.tick(300);
    expect([s.fight.state, s.won(), s.boss.defeated]).toEqual(['defeated', 1, true]);
    const bus = new EventBus();
    const zones = new ZoneStateMachine(bus);
    for (const z of ['zone_lantern_moss', 'zone_dusk_market']) zones.register(z, 1);
    const state = new GameState();
    attachBossAftermath(bus, zones, state, zoneBundle('zone_dusk_market').zone);
    bus.emit('bossDefeated', 'debt_whale');
    for (let i = 0; i < 70; i++) zones.step(DT);
    expect(zones.getState('zone_dusk_market')).toBe(ZoneState.ASLEEP);
    expect(zones.getState('zone_lantern_moss')).toBe(ZoneState.RESTLESS);
    expect([...state.abilities]).toEqual(['ability_paper_boat']);
  });
});
