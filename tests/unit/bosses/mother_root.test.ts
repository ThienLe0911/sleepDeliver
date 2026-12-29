import { describe, expect, it } from 'vitest';
import bossJson from '../../../data/bosses/mother_root.json';
import shotsJson from '../../../data/camera/cinematic_shots.json';
import tuningJson from '../../../data/world/lantern_tuning.json';
import { EventBus } from '../../../src/autoload/event_bus';
import { GameState } from '../../../src/autoload/game_state';
import { Boss } from '../../../src/bosses/boss';
import { attachBossAftermath } from '../../../src/bosses/boss_aftermath';
import { BossFight } from '../../../src/bosses/boss_fight';
import type { BossHazard } from '../../../src/bosses/boss_hazard';
import { LanternTrial } from '../../../src/bosses/lantern_trial';
import { CinematicDirector } from '../../../src/camera/cinematic_director';
import { newSwingId, type AttackInfo } from '../../../src/combat/attack_info';
import { CombatWorld } from '../../../src/combat/combat_world';
import { FeedbackDirector } from '../../../src/combat/feedback_director';
import { loadBossData } from '../../../src/data_types/boss_data';
import { loadShots } from '../../../src/data_types/cinematic_shots';
import { loadLanternTuning } from '../../../src/data_types/lantern_tuning';
import { Lantern } from '../../../src/world/lantern';
import { zoneBundle } from '../../../src/zones/zone_catalog';
import { ZoneState, ZoneStateMachine } from '../../../src/zones/zone_state_machine';
import { COMBAT, DT, FLOOR_Y, rig, settle } from '../player/fixtures';

const data = loadBossData(bossJson, 'mother_root.json');
const TUNING = loadLanternTuning(tuningJson, 'lantern_tuning.json');
const blow = (kindles = false): AttackInfo => ({
  damage: 1,
  knockbackPxS: 0,
  hitStopS: 0,
  shakeStrength: 0,
  parryable: false,
  grantsOil: false,
  ownerId: 'lam',
  faction: 'player',
  swingId: newSwingId(),
  ...(kindles ? { kindles: true as const } : {}),
});

function scene() {
  const r = rig({ combat: true, x: 700 });
  settle(r);
  // Lam đứng yên cả trận: không cho chết, để riêng ca ngã tự gọi.
  const bus = new EventBus();
  const boss = new Boss(data, 1800, FLOOR_Y);
  const lamps = [0, 0, 1, 1, 2, 2].map(
    (phase, i) => new Lantern({ id: `lamp_${i}`, x: 700 + i * 400, y: 900, phase }, TUNING, false),
  );
  const world = new CombatWorld(r.p, [boss, ...lamps], COMBAT, new FeedbackDirector(bus));
  const fight = new BossFight({
    data,
    boss,
    shot: loadShots(shotsJson)['mother_root_intro']!,
    director: new CinematicDirector(),
    bus,
    world,
    lockInput: (on) => r.input.setLocked(on),
    trigger: { x: 600, y: 0, w: 400, h: 2000 },
    groundY: FLOOR_Y,
    trial: new LanternTrial(lamps, boss),
    floorUnderPlayer: () => FLOOR_Y,
  });
  let won = 0;
  fight.onDefeated = () => (won += 1);
  const seen = new Map<string, { h: BossHazard; born: number; rose: number | null }>();
  let n = 0;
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
      for (const h of fight.hazards) {
        const s = seen.get(h.id) ?? { h, born: n, rose: null };
        if (h.active && s.rose === null) s.rose = n;
        seen.set(h.id, s);
      }
    }
  };
  const start = (): void => {
    for (let i = 0; i < 900 && fight.state !== 'fighting'; i++) tick();
    expect(fight.state).toBe('fighting');
  };
  return { r, bus, boss, lamps, fight, tick, start, seen, won: () => won };
}

describe('Mẹ Rễ (F31)', () => {
  it('F31-TC-01 ba nhát hoặc một chiêu đèn thắp được đèn đang thức; đèn chưa tới lượt thì không', () => {
    const s = scene();
    expect(s.lamps.every((l) => l.hurtbox === null)).toBe(true);
    s.start();
    expect(s.lamps.map((l) => l.awake)).toEqual([true, true, false, false, false, false]);
    s.lamps[2]!.takeHit(blow(true));
    expect(s.lamps[2]!.lit).toBe(false);
    s.lamps[0]!.takeHit(blow());
    s.lamps[0]!.takeHit(blow());
    expect(s.lamps[0]!.lit).toBe(false);
    s.lamps[0]!.takeHit(blow());
    expect(s.lamps[0]!.lit).toBe(true);
    s.lamps[1]!.takeHit(blow(true));
    expect(s.lamps[1]!.lit).toBe(true);
  });

  it('F31-TC-02 đủ hai đèn thì sang pha; đủ sáu thì thắng đúng một lần', () => {
    const s = scene();
    s.start();
    for (const phase of [0, 1, 2]) {
      const pair = s.lamps.filter((l) => l.data.phase === phase);
      for (let i = 0; i < 1200 && !pair[0]!.awake; i++) s.tick();
      expect(pair.every((l) => l.awake)).toBe(true);
      expect(s.fight.runner.phaseIndex).toBe(phase);
      pair[0]!.takeHit(blow(true));
      s.tick(30);
      expect(s.won()).toBe(0);
      pair[1]!.takeHit(blow(true));
    }
    s.tick(300);
    expect([s.fight.state, s.won(), s.boss.defeated]).toEqual(['defeated', 1, true]);
    expect(s.fight.hazards.filter((h) => !h.expired)).toEqual([]);
  });

  it('F31-TC-03 đánh vào Mẹ Rễ không đổi máu, có lời nhắc', () => {
    const s = scene();
    s.start();
    let hints = 0;
    s.boss.onFlinched = () => (hints += 1);
    expect(s.boss.takeHit(blow(), 1)).toBe(0);
    expect(s.boss.healthFraction).toBe(1);
    expect(hints).toBe(1);
  });

  it('F31-TC-04 đòn nào cũng báo trước gần một nhịp trở lên, mất đúng 1 tim', () => {
    const s = scene();
    s.start();
    s.tick(60 * 40);
    const risen = [...s.seen.values()].filter((h) => h.rose !== null);
    expect(risen.length).toBeGreaterThan(15);
    for (const h of risen)
      expect((h.rose! - h.born) * DT, h.h.id).toBeGreaterThan(data.secondS * 0.95);
    for (const [id, p] of Object.entries(data.patterns))
      if ('damage' in p) expect(p.damage, id).toBe(1);
  });

  it('F31-TC-04 Răng Lược và Sóng Rễ luôn chừa khe rộng hơn thân Lam', () => {
    const s = scene();
    s.start();
    s.lamps[0]!.takeHit(blow(true));
    s.lamps[1]!.takeHit(blow(true));
    const gaps: number[] = [];
    for (let i = 0; i < 60 * 40; i++) {
      s.tick();
      const up = s.fight.hazards
        .filter((h) => h.active && !h.expired)
        .map((h) => h.body)
        .sort((a, b) => a.x - b.x);
      if (up.length < 6) continue;
      up.slice(1).forEach((b, k) => gaps.push(b.x - b.w / 2 - up[k]!.x - up[k]!.w / 2));
    }
    expect(gaps.length).toBeGreaterThan(0);
    expect(Math.min(...gaps)).toBeGreaterThan(64 * 2);
  });

  it('F31-TC-05 ngã thì đèn tắt lại, trận về đầu', () => {
    const s = scene();
    s.start();
    s.lamps[0]!.takeHit(blow(true));
    s.tick(5);
    s.r.p.respawn();
    expect(s.fight.state).toBe('waiting');
    expect(s.lamps.some((l) => l.lit || l.awake)).toBe(false);
    expect(s.boss.healthFraction).toBe(1);
  });

  it('F31-TC-06 thắng: chỉ Khu 2 ngủ, có Dây Leo Đom Đóm, không đụng Khu 1', () => {
    const bus = new EventBus();
    const zones = new ZoneStateMachine(bus);
    for (const z of ['zone_rain_station', 'zone_lantern_moss']) zones.register(z, 1);
    const state = new GameState();
    attachBossAftermath(bus, zones, state, zoneBundle('zone_lantern_moss').zone);
    bus.emit('bossDefeated', 'mother_root');
    for (let i = 0; i < 70; i++) zones.step(DT);
    expect(zones.getState('zone_lantern_moss')).toBe(ZoneState.ASLEEP);
    expect(zones.getState('zone_rain_station')).toBe(ZoneState.RESTLESS);
    expect([...state.abilities]).toEqual(['ability_firefly_vine']);
  });
});
