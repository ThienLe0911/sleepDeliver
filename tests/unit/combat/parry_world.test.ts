import { describe, expect, it } from 'vitest';
import { EventBus } from '../../../src/autoload/event_bus';
import { CombatWorld } from '../../../src/combat/combat_world';
import { FeedbackDirector } from '../../../src/combat/feedback_director';
import { TrainingDummy } from '../../../src/combat/training_dummy';
import { COMBAT, DT, rig, settle, type Rig } from '../player/fixtures';

const ATTACK = COMBAT.dummy.attack;
const DUMMY = { ...COMBAT.dummy, attack: { ...ATTACK, damage: 2 } };
const TELEGRAPH_TICKS = Math.round(ATTACK.telegraphS / DT);
const MAX_WAIT_TICKS = 600;
const PRE_GUARD_TICKS = 4;

interface Scene {
  r: Rig;
  world: CombatWorld;
  dummy: TrainingDummy;
  shakes: number[];
  feedback: FeedbackDirector;
  parried: string[];
}

function scene(): Scene {
  const r = rig({ combat: true, x: 500 });
  settle(r);
  const bus = new EventBus();
  const shakes: number[] = [];
  bus.on('cameraShakeRequested', (s) => shakes.push(s));
  const dummy = new TrainingDummy('d1', 600, 1000, DUMMY, true);
  const feedback = new FeedbackDirector(bus);
  const world = new CombatWorld(r.p, [dummy], COMBAT, feedback);
  const parried: string[] = [];
  world.onParried = (d) => parried.push(d.id);
  return { r, world, dummy, shakes, feedback, parried };
}

function stepUntil(s: Scene, done: () => boolean): void {
  for (let i = 0; i < MAX_WAIT_TICKS && !done(); i++) {
    s.world.step(DT);
  }
  expect(done()).toBe(true);
}

/** Lam giữ K bắt đầu từ `ticksBefore` tick trước khi hình nộm vung. */
function guardThenSwing(s: Scene, preGuardTicks: number): void {
  stepUntil(s, () => s.dummy.attackPhase === 'telegraph');
  for (let i = 0; i < TELEGRAPH_TICKS - preGuardTicks; i++) s.world.step(DT);
  s.r.input.setKey('KeyK', true);
  // Parry hủy đòn ngay tick vung nên cũng coi là đã tới lúc hình nộm ra đòn.
  stepUntil(s, () => s.dummy.attackPhase === 'active' || s.parried.length > 0);
}

describe('CombatWorld parry (F3b T3)', () => {
  it('F3B-TC-11 guard đúng lúc: không mất máu, hình nộm choáng, onParried một lần, hit-stop và rung parry', () => {
    const s = scene();
    guardThenSwing(s, PRE_GUARD_TICKS);
    expect(s.r.p.health!.current).toBe(COMBAT.maxHealth);
    expect(s.r.p.stateName).toBe('parry_success');
    expect(s.dummy.staggered).toBe(true);
    expect(s.dummy.attackPhase).toBe('wait');
    expect(s.parried).toEqual(['d1']);
    expect(s.shakes).toEqual([COMBAT.guard.parryShakeStrength]);
    expect(s.feedback.frozen).toBe(true);
    for (let i = 0; i < 60; i++) s.world.step(DT);
    expect(s.parried).toHaveLength(1);
    expect(s.r.p.health!.current).toBe(COMBAT.maxHealth);
  });

  it('F3B-TC-12 guard trễ: đỡ, mất theo hệ số, không choáng, không onParried', () => {
    const s = scene();
    guardThenSwing(s, TELEGRAPH_TICKS);
    expect(s.r.p.stateName).toBe('guard');
    expect(s.r.p.health!.current).toBe(COMBAT.maxHealth - 1); // ceil(2 × 0,5)
    expect(s.dummy.staggered).toBe(false);
    expect(s.parried).toEqual([]);
    expect(s.shakes).toEqual([ATTACK.shakeStrength]);
  });

  it('F3B-TC-12 không guard: hurt, mất đủ 2 máu', () => {
    const s = scene();
    stepUntil(s, () => s.dummy.attackPhase === 'active');
    expect(s.r.p.stateName).toBe('hurt');
    expect(s.r.p.health!.current).toBe(COMBAT.maxHealth - 2);
  });
});
