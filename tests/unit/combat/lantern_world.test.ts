import { describe, expect, it } from 'vitest';
import { EventBus } from '../../../src/autoload/event_bus';
import { CombatWorld } from '../../../src/combat/combat_world';
import { FeedbackDirector } from '../../../src/combat/feedback_director';
import { TrainingDummy } from '../../../src/combat/training_dummy';
import { COMBAT, DT, rig, settle, type Rig } from '../player/fixtures';

const L = COMBAT.lantern;
const NO_STEP = {
  attacks: COMBAT.attacks.map((a) => ({ ...a, stepPxS: 0 })) as typeof COMBAT.attacks,
};
const RUN_TICKS = 90;

interface Scene {
  r: Rig;
  world: CombatWorld;
  dummies: TrainingDummy[];
}

function scene(dummyXs: number[], attacks = false, dummyDamage = 1): Scene {
  const r = rig({ combat: NO_STEP, x: 500 });
  settle(r);
  const tuning = { ...COMBAT.dummy, attack: { ...COMBAT.dummy.attack, damage: dummyDamage } };
  const dummies = dummyXs.map((x, i) => new TrainingDummy(`d${i}`, x, 1000, tuning, attacks));
  const world = new CombatWorld(r.p, dummies, COMBAT, new FeedbackDirector(new EventBus()));
  return { r, world, dummies };
}

function press(s: Scene, key: string): void {
  s.r.input.setKey(key, true);
  s.world.step(DT);
  s.r.input.setKey(key, false);
}

function run(s: Scene, n = RUN_TICKS): void {
  for (let i = 0; i < n; i++) s.world.step(DT);
}

describe('CombatWorld dầu và Đêm Nhẹ (F3c T3)', () => {
  it('F3C-TC-07 đòn ô giấy trúng hình nộm nạp oilGainPerHit; kẹp ở max', () => {
    const s = scene([600]);
    s.r.p.oil!.current = 50;
    press(s, 'KeyJ');
    run(s);
    expect(s.dummies[0]!.health.current).toBeLessThan(COMBAT.dummy.maxHealth);
    expect(s.r.p.oil!.current).toBe(50 + L.oilGainPerHit);
    const s2 = scene([600]);
    s2.r.p.oil!.current = L.maxOil - 1;
    press(s2, 'KeyJ');
    run(s2);
    expect(s2.r.p.oil!.current).toBe(L.maxOil);
  });

  it('F3C-TC-08 đòn đèn lồng trúng không nạp dầu', () => {
    const s = scene([700]);
    press(s, 'KeyL');
    run(s);
    expect(s.dummies[0]!.health.current).toBeLessThan(COMBAT.dummy.maxHealth);
    expect(s.r.p.oil!.current).toBe(L.maxOil - L.castCost);
  });

  it('F3C-TC-08 Lam bị đánh không nạp dầu', () => {
    const s = scene([600], true);
    s.r.p.oil!.current = 40;
    run(s, Math.round(COMBAT.dummy.attack.intervalS / DT) + 30);
    expect(s.r.p.health!.current).toBeLessThan(COMBAT.maxHealth);
    expect(s.r.p.oil!.current).toBe(40);
  });

  it('F3C-TC-09 chiêu đèn trúng hình nộm trong tầm đúng một lần, bỏ qua hình nộm ngoài tầm', () => {
    const s = scene([700, 500 + L.reachPx + 400]);
    press(s, 'KeyL');
    run(s);
    expect(s.dummies[0]!.health.current).toBe(COMBAT.dummy.maxHealth - L.damage);
    expect(s.dummies[1]!.health.current).toBe(COMBAT.dummy.maxHealth);
  });

  it('F3C-TC-10 Đêm Nhẹ: đòn 2 sát thương mất 1, đòn 1 sát thương vẫn mất 1; tắt thì mất đủ', () => {
    const total = Math.round(COMBAT.dummy.attack.intervalS / DT) + 10;
    const two = scene([600], true, 2);
    two.world.setGentleNight(true);
    run(two, total);
    expect(two.r.p.health!.current).toBe(COMBAT.maxHealth - 1);
    const one = scene([600], true, 1);
    one.world.setGentleNight(true);
    run(one, total);
    expect(one.r.p.health!.current).toBe(COMBAT.maxHealth - 1);
    const off = scene([600], true, 2);
    off.world.setGentleNight(true);
    off.world.setGentleNight(false);
    run(off, total);
    expect(off.r.p.health!.current).toBe(COMBAT.maxHealth - 2);
  });
});
