import { describe, expect, it } from 'vitest';
import { EventBus } from '../../../src/autoload/event_bus';
import { GameState } from '../../../src/autoload/game_state';
import { MemoryStore, SaveSystem } from '../../../src/autoload/save_system';
import { CombatWorld } from '../../../src/combat/combat_world';
import { FeedbackDirector } from '../../../src/combat/feedback_director';
import type { EnemyData } from '../../../src/data_types/enemy_data';
import { Enemy, type EnemyBehavior } from '../../../src/enemies/enemy';
import { BenchSystem } from '../../../src/world/bench_system';
import { ZoneState, ZoneStateMachine } from '../../../src/zones/zone_state_machine';
import { BENCH, COMBAT, DT, FLOOR_Y, rig, settle } from '../player/fixtures';

const SPOT = { id: 'bench_1', x: 500, y: FLOOR_Y };
const DATA: EnemyData = {
  id: 'e',
  behavior: 'probe',
  maxHealth: 3,
  bodyWidthPx: 80,
  bodyHeightPx: 120,
  flashS: 0.12,
  staggerS: 0.5,
  dozingS: 1.0,
  detectRadiusPx: 300,
  wanderSpeedPxS: 0,
  wanderRangePx: 0,
  contactDamage: 0,
  contactKnockbackPxS: 0,
  contactHitStopS: 0,
  contactShakeStrength: 0,
  params: {},
};
const idle: EnemyBehavior = { step: (e) => void (e.attackHitbox = null) };

function scene(enemyX = 2000) {
  const r = rig({ combat: true, bench: true, x: 520 });
  settle(r);
  const enemy = new Enemy('e1', DATA, idle, enemyX, FLOOR_Y);
  const bus = new EventBus();
  const sat: string[] = [];
  bus.on('benchSat', (id) => sat.push(id));
  const world = new CombatWorld(r.p, [enemy], COMBAT, new FeedbackDirector(bus));
  const state = new GameState();
  const store = new MemoryStore();
  const saves = new SaveSystem(store);
  const zones = new ZoneStateMachine(bus);
  zones.register('zone_rain_station', 1);
  const system = new BenchSystem(
    [SPOT],
    BENCH,
    r.p,
    [enemy],
    () => world.resetTargets(),
    state,
    saves,
    bus,
    zones,
  );
  const step = (n = 1): void => {
    for (let i = 0; i < n; i++) world.step(DT);
  };
  const sit = (): void => {
    r.hold('KeyE');
    step(1);
    r.release('KeyE');
    step(2);
  };
  return { r, enemy, sat, state, saves, system, step, sit, zones };
}

describe('BenchSystem (F5B T3)', () => {
  it('F5B-TC-05 ngồi: hồi đầy máu và dầu, lưu đúng, benchSat đúng một lần, đặt điểm hồi sinh', () => {
    const s = scene();
    s.r.p.health!.damage(3, 1, 0);
    s.r.p.oil!.spend(60);
    s.sit();
    expect(s.r.p.stateName).toBe('sit_bench');
    expect(s.r.p.health!.current).toBe(COMBAT.maxHealth);
    expect(s.r.p.oil!.current).toBe(s.r.p.oil!.max);
    expect(s.sat).toEqual(['bench_1']);
    expect(s.state.lastBenchId).toBe('bench_1');
    expect(s.state.player).toEqual({ health: COMBAT.maxHealth, lampOil: s.r.p.oil!.max });
    s.step(30);
    expect(s.sat.length).toBe(1);
    // chết rồi hồi sinh ở ghế
    s.r.p.respawn();
    expect(s.r.p.body.x).toBe(SPOT.x);
  });

  it('F5B-TC-07 ngồi ghi save: load trả đúng lastBenchId, máu, dầu', () => {
    const s = scene();
    s.sit();
    const data = s.saves.load();
    expect(data?.lastBenchId).toBe('bench_1');
    expect(data?.player).toEqual({ health: COMBAT.maxHealth, lampOil: s.r.p.oil!.max });
  });

  it('F5B-TC-06 ngồi hồi quái đã bị hạ về điểm gốc, đầy máu', () => {
    const s = scene();
    s.enemy.takeHit(
      {
        damage: 99,
        knockbackPxS: 0,
        hitStopS: 0,
        shakeStrength: 0,
        parryable: false,
        grantsOil: false,
        ownerId: 'lam',
        faction: 'player',
        swingId: 1,
      },
      1,
    );
    s.step(1);
    expect(s.enemy.stateName).toBe('dozing');
    s.sit();
    expect(s.enemy.stateName).toBe('restless');
    expect(s.enemy.health.current).toBe(DATA.maxHealth);
    expect(s.enemy.body.x).toBe(s.enemy.home.x);
  });

  it('F5B-TC-02 quái đang aggro ⇒ không ngồi; hết aggro thì ngồi được', () => {
    const s = scene(700);
    s.step(2);
    expect(s.enemy.aggro).toBe(true);
    s.sit();
    expect(s.r.p.stateName).not.toBe('sit_bench');
    expect(s.sat).toEqual([]);
    s.enemy.setMode('asleep');
    s.step(2);
    expect(s.enemy.aggro).toBe(false);
    s.sit();
    expect(s.r.p.stateName).toBe('sit_bench');
  });

  it('F5B-TC-02 nearBench trả ghế trong tầm, null khi xa', () => {
    const s = scene();
    expect(s.system.nearBench()?.id).toBe('bench_1');
    s.r.p.body.x = SPOT.x + BENCH.interactRangePx + 10;
    expect(s.system.nearBench()).toBeNull();
  });
});

describe('BenchSystem ghi trạng thái khu (F6A T4)', () => {
  it('F6A-TC-08 ngồi ghế ghi zones vào save; khu đã ngủ nạp lại là ASLEEP', () => {
    const s = scene();
    s.zones.forceState('zone_rain_station', ZoneState.ASLEEP);
    s.sit();
    expect(s.saves.load()?.zones).toEqual({ zone_rain_station: 'ASLEEP' });
    const bus = new EventBus();
    const z2 = new ZoneStateMachine(bus);
    z2.register('zone_rain_station', 1);
    z2.import(s.saves.load()!.zones);
    expect(z2.getState('zone_rain_station')).toBe(ZoneState.ASLEEP);
  });
});
