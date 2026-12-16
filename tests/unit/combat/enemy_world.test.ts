import { describe, expect, it } from 'vitest';
import { EventBus } from '../../../src/autoload/event_bus';
import type { AttackInfo } from '../../../src/combat/attack_info';
import { CombatWorld } from '../../../src/combat/combat_world';
import type { CombatTarget } from '../../../src/combat/combat_target';
import { FeedbackDirector } from '../../../src/combat/feedback_director';
import { TrainingDummy } from '../../../src/combat/training_dummy';
import type { EnemyData } from '../../../src/data_types/enemy_data';
import { Enemy, type EnemyBehavior } from '../../../src/enemies/enemy';
import { COMBAT, DT, rig, settle, type Rig } from '../player/fixtures';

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
  wanderSpeedPxS: 60,
  wanderRangePx: 90,
  contactDamage: 0,
  contactKnockbackPxS: 0,
  contactHitStopS: 0,
  contactShakeStrength: 0,
  params: {},
};
const ATTACK_TICK = 6;
const NO_STEP = {
  attacks: COMBAT.attacks.map((a) => ({ ...a, stepPxS: 0 })) as typeof COMBAT.attacks,
};

/** Hành vi thử: tới tick `ATTACK_TICK` thì có hitbox một tick lên đúng vị trí Lam. */
class Striker implements EnemyBehavior {
  private t = 0;
  step(e: Enemy, _d: number, p: { x: number; y: number } | undefined): void {
    this.t += 1;
    const info: AttackInfo = {
      damage: 2,
      knockbackPxS: 100,
      hitStopS: 0.05,
      shakeStrength: 3,
      parryable: true,
      grantsOil: false,
      ownerId: e.id,
      faction: 'enemy',
      swingId: 4242,
    };
    e.attackHitbox =
      this.t === ATTACK_TICK && p
        ? { rect: { x: p.x - 20, y: p.y - 100, w: 40, h: 100 }, info }
        : null;
  }
  reset(): void {
    this.t = 0;
  }
}

function scene(
  targets: (r: Rig) => CombatTarget[],
  combat: Partial<typeof COMBAT> | true = NO_STEP,
): {
  r: Rig;
  world: CombatWorld;
  targets: CombatTarget[];
  parried: string[];
} {
  const r = rig({ combat, x: 500 });
  settle(r);
  const ts = targets(r);
  const world = new CombatWorld(r.p, ts, COMBAT, new FeedbackDirector(new EventBus()));
  const parried: string[] = [];
  world.onParried = (t) => parried.push(t.id);
  return { r, world, targets: ts, parried };
}

const enemyAt = (x: number, b: EnemyBehavior = new Striker()): Enemy =>
  new Enemy('e1', DATA, b, x, 1000);

describe('CombatWorld với quái (F4a T4)', () => {
  it('F4A-TC-09 đòn của Lam trúng quái: mất máu, nạp dầu', () => {
    const idle: EnemyBehavior = { step: (e) => void (e.attackHitbox = null) };
    const s = scene(() => [enemyAt(600, idle)]);
    s.r.p.oil!.current = 50;
    s.r.input.setKey('KeyJ', true);
    s.world.step(DT);
    s.r.input.setKey('KeyJ', false);
    for (let i = 0; i < 60; i++) s.world.step(DT);
    const e = s.targets[0] as Enemy;
    expect(e.health.current).toBe(DATA.maxHealth - COMBAT.attacks[0].damage);
    expect(s.r.p.oil!.current).toBe(50 + COMBAT.lantern.oilGainPerHit);
  });

  it('F4A-TC-10 đòn của quái làm Lam bị đánh', () => {
    const s = scene(() => [enemyAt(700)]);
    for (let i = 0; i < ATTACK_TICK + 3; i++) s.world.step(DT);
    expect(s.r.p.health!.current).toBe(COMBAT.maxHealth - 2);
    expect(s.r.p.stateName).toBe('hurt');
  });

  it('F4A-TC-10 Lam guard đúng lúc: parry, quái choáng, onParried gọi một lần', () => {
    const s = scene(() => [enemyAt(700)]);
    s.r.input.setKey('KeyK', true);
    for (let i = 0; i < ATTACK_TICK + 3; i++) s.world.step(DT);
    expect(s.r.p.health!.current).toBe(COMBAT.maxHealth);
    expect(s.parried).toEqual(['e1']);
    expect((s.targets[0] as Enemy).staggerLeftS).toBeGreaterThan(0);
  });

  it('F4A-TC-10 hit-stop đóng băng quái: hành vi không chạy khi đóng băng', () => {
    let calls = 0;
    const counter: EnemyBehavior = {
      step: (e) => {
        calls += 1;
        e.attackHitbox = null;
      },
    };
    const s = scene(() => [enemyAt(600, counter)]);
    s.r.input.setKey('KeyJ', true);
    s.world.step(DT);
    s.r.input.setKey('KeyJ', false);
    let hitAt = -1;
    for (let i = 0; i < 60 && hitAt < 0; i++) {
      s.world.step(DT);
      if ((s.targets[0] as Enemy).health.current < DATA.maxHealth) hitAt = i;
    }
    expect(hitAt).toBeGreaterThanOrEqual(0);
    const before = calls;
    s.world.step(DT);
    s.world.step(DT);
    expect(calls).toBe(before);
  });

  it('F4A-TC-11 Lam chết rồi hồi sinh: quái và hình nộm được reset', () => {
    const s = scene(() => [
      enemyAt(2000),
      new TrainingDummy('d1', 2200, 1000, COMBAT.dummy, false),
    ]);
    const e = s.targets[0] as Enemy;
    const d = s.targets[1] as TrainingDummy;
    e.takeHit({ ...COMBAT_HIT }, 1);
    d.takeHit({ ...COMBAT_HIT, damage: COMBAT.dummy.maxHealth }, 1);
    expect(d.state).toBe('down');
    e.body.x = 1234;
    s.r.p.health!.current = 1;
    s.r.p.takeHit({ ...COMBAT_HIT, faction: 'enemy' }, 1);
    for (let i = 0; i < Math.round(COMBAT.deathDurationS / DT) + 5; i++) s.world.step(DT);
    expect(s.r.p.health!.current).toBe(COMBAT.maxHealth);
    expect(e.health.current).toBe(DATA.maxHealth);
    expect(e.body.x).toBe(2000);
    expect(d.health.current).toBe(COMBAT.dummy.maxHealth);
    expect(d.state).toBe('idle');
  });
});

const COMBAT_HIT: AttackInfo = {
  damage: 1,
  knockbackPxS: 100,
  hitStopS: 0,
  shakeStrength: 0,
  parryable: false,
  grantsOil: false,
  ownerId: 'x',
  faction: 'player',
  swingId: 31337,
};
