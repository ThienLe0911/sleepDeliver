import { describe, expect, it } from 'vitest';
import growthJson from '../../../data/player/growth.json';
import trailJson from '../../../data/world/trail_tuning.json';
import { EventBus } from '../../../src/autoload/event_bus';
import { CombatWorld } from '../../../src/combat/combat_world';
import { FeedbackDirector } from '../../../src/combat/feedback_director';
import { TrainingDummy } from '../../../src/combat/training_dummy';
import { loadGrowth } from '../../../src/data_types/growth_data';
import { emptyTrail } from '../../../src/data_types/room_trail';
import { loadTrailTuning } from '../../../src/data_types/trail_tuning';
import { CharmEffects } from '../../../src/growth/charm_effects';
import { TrailWorld } from '../../../src/world/trail_world';
import { COMBAT, DT, FLOOR_Y, rig, type Rig } from '../player/fixtures';

const T = loadGrowth(growthJson).effects;
const ticks = (s: number): number => Math.round(s / DT);
const STILL = {
  attacks: COMBAT.attacks.map((a) => ({ ...a, stepPxS: 0 })) as typeof COMBAT.attacks,
};

interface Scene {
  r: Rig;
  fx: CharmEffects;
  world: CombatWorld;
  dummy: TrainingDummy;
  run(seconds: number): void;
}

function scene(worn: string[], dummyX = 5000): Scene {
  const r = rig({ combat: STILL, x: 500 });
  const dummy = new TrainingDummy('d', dummyX, FLOOR_Y, COMBAT.dummy, false);
  const world = new CombatWorld(r.p, [dummy], COMBAT, new FeedbackDirector(new EventBus()));
  const fx = new CharmEffects(T, r.p, (id) => worn.includes(id));
  world.extra = fx;
  const run = (s: number): void => {
    for (let i = 0; i < ticks(s); i++) world.step(DT);
  };
  run(0.1);
  return { r, fx, world, dummy, run };
}

/** Bấm chém ba lần để ra trọn combo. */
function combo(s: Scene): void {
  for (let i = 0; i < 3; i++) {
    s.r.input.setKey('KeyJ', true);
    s.run(0.05);
    s.r.input.setKey('KeyJ', false);
    s.run(0.2);
  }
  s.run(1);
}

describe('Bùa có hành vi (F26)', () => {
  it('F26-TC-03 Mèo Ngủ: đứng yên đủ lâu mới hồi, có hồi chiêu, không vượt tối đa', () => {
    const s = scene(['charm_nap']);
    const hp = s.r.p.health!;
    hp.current = 2;
    s.run(T.napStillS - 0.3);
    expect(hp.current).toBe(2);
    s.run(0.5);
    expect(hp.current).toBe(3);
    s.run(T.napCooldownS - 1);
    expect(hp.current).toBe(3);
    s.run(1.5);
    expect(hp.current).toBe(4);
    s.run(T.napCooldownS * 3);
    expect(hp.current).toBe(hp.max);
  });

  it('F26-TC-03 Mèo Ngủ: đang đi hoặc không gắn thì không hồi', () => {
    const s = scene(['charm_nap']);
    s.r.p.health!.current = 2;
    s.r.input.setKey('KeyD', true);
    s.run(T.napStillS * 2);
    expect(s.r.p.health!.current).toBe(2);
    const none = scene([]);
    none.r.p.health!.current = 2;
    none.run(T.napStillS * 2);
    expect(none.r.p.health!.current).toBe(2);
  });

  it('F26-TC-03 Trăng Khuyết: đầy tim thì đòn thứ ba trúng mục tiêu ở xa, đúng một lần', () => {
    const far = 500 + T.moonRangePx * 0.6;
    const s = scene(['charm_moon'], far);
    combo(s);
    expect(s.dummy.health.current).toBe(COMBAT.dummy.maxHealth - T.moonDamage);
    expect(s.fx.blades).toHaveLength(0);
    const hurt = scene(['charm_moon'], far);
    hurt.r.p.health!.current -= 1;
    combo(hurt);
    expect(hurt.dummy.health.current).toBe(COMBAT.dummy.maxHealth);
    const none = scene([], far);
    combo(none);
    expect(none.dummy.health.current).toBe(COMBAT.dummy.maxHealth);
  });

  it('F26-TC-03 Gương Suối: đỡ đúng nhịp thì kẻ đánh mất máu và Lam được dầu', () => {
    const s = scene(['charm_mirror']);
    s.r.p.oil!.current = 0;
    s.fx.onParried(s.dummy);
    expect(s.dummy.health.current).toBe(COMBAT.dummy.maxHealth - T.mirrorDamage);
    expect(s.r.p.oil!.current).toBe(T.mirrorOil);
    const none = scene([]);
    none.fx.onParried(none.dummy);
    expect(none.dummy.health.current).toBe(COMBAT.dummy.maxHealth);
  });

  it('F26-TC-03 Vỏ Cây: đỡ một lần ngã hố, lần kế trong lúc nghỉ thì mất tim', () => {
    const s = scene(['charm_bark']);
    const p = s.r.p;
    const trail = new TrailWorld(
      emptyTrail(),
      p.world,
      loadTrailTuning(trailJson),
      FLOOR_Y + 500,
      p,
    );
    trail.ward = (k) => s.fx.ward(k);
    const fall = (): void => {
      p.body.y = FLOOR_Y + 600;
      trail.after();
    };
    fall();
    expect(p.health!.current).toBe(5);
    expect(p.body.y).toBe(FLOOR_Y);
    fall();
    expect(p.health!.current).toBe(4);
    s.run(T.barkCooldownS + 0.1);
    fall();
    expect(p.health!.current).toBe(4);
  });
});
