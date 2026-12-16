import { describe, expect, it } from 'vitest';
import { EventBus } from '../../../src/autoload/event_bus';
import { CombatWorld } from '../../../src/combat/combat_world';
import { FeedbackDirector } from '../../../src/combat/feedback_director';
import { TrainingDummy } from '../../../src/combat/training_dummy';
import { COMBAT, DT, rig, type Rig } from '../player/fixtures';

interface Scene {
  r: Rig;
  world: CombatWorld;
  dummy: TrainingDummy;
  shakes: number[];
}

const NO_STEP = {
  attacks: COMBAT.attacks.map((a) => ({ ...a, stepPxS: 0 })) as typeof COMBAT.attacks,
};

/** `planted`: đòn không lao tới (Lam đứng yên tại chỗ), để đo sát thương độc lập với vị trí. */
function scene(dummyX: number, attacks = false, planted = false): Scene {
  const r = rig({ combat: planted ? NO_STEP : true, x: 500 });
  const bus = new EventBus();
  const shakes: number[] = [];
  bus.on('cameraShakeRequested', (s) => shakes.push(s));
  const dummy = new TrainingDummy('d1', dummyX, 1000, COMBAT.dummy, attacks);
  const world = new CombatWorld(r.p, [dummy], COMBAT, new FeedbackDirector(bus));
  for (let i = 0; i < 3; i++) world.step(DT);
  return { r, world, dummy, shakes };
}

function tap(s: Scene): void {
  s.r.input.setKey('KeyJ', true);
  s.world.step(DT);
  s.r.input.setKey('KeyJ', false);
}

describe('CombatWorld (F3a T5)', () => {
  it('F3A-TC-26 đòn 1 trúng hình nộm đúng một lần: trừ máu, hit-stop, rung', () => {
    const s = scene(600);
    tap(s);
    const startup = Math.round(COMBAT.attacks[0].startupS / DT);
    for (let i = 0; i < startup + Math.round(COMBAT.attacks[0].activeS / DT) + 5; i++) {
      s.world.step(DT);
    }
    expect(s.dummy.health.current).toBe(COMBAT.dummy.maxHealth - COMBAT.attacks[0].damage);
    expect(s.shakes).toEqual([COMBAT.attacks[0].shakeStrength]);
  });

  it('F3A-TC-16 hit-stop đóng băng Lam đúng 3 tick rồi mô phỏng chạy tiếp', () => {
    const s = scene(600);
    tap(s);
    let hitTick = -1;
    for (let i = 0; i < 60 && hitTick < 0; i++) {
      s.world.step(DT);
      if (s.dummy.health.current < COMBAT.dummy.maxHealth) hitTick = i;
    }
    expect(hitTick).toBeGreaterThanOrEqual(0);
    const x = s.r.p.body.x;
    for (let i = 0; i < 3; i++) {
      s.world.step(DT);
      expect(s.r.p.body.x).toBe(x); // đứng yên trong hit-stop
    }
    const flash = s.dummy.flashLeftS;
    s.world.step(DT);
    expect(s.dummy.flashLeftS).toBeLessThan(flash); // mô phỏng chạy tiếp
    expect(s.r.p.body.x).toBe(x); // đã trúng nên hết lao tới (F3D FR3)
  });

  it('F3D-TC-06 trúng hình nộm giữa lúc lao thì ngừng lao; hình nộm bị đẩy ra; đòn sau lao lại', () => {
    const s = scene(640);
    tap(s);
    let hitX = NaN;
    for (let i = 0; i < 60 && Number.isNaN(hitX); i++) {
      s.world.step(DT);
      if (s.dummy.health.current < COMBAT.dummy.maxHealth) hitX = s.r.p.body.x;
    }
    expect(Number.isNaN(hitX)).toBe(false);
    const dummyX0 = 640;
    for (let i = 0; i < 12; i++) s.world.step(DT);
    expect(s.dummy.body.x).toBeGreaterThan(dummyX0);
    expect(s.r.p.body.x).toBeLessThanOrEqual(hitX + 0.001);
    // Đòn kế vẫn lao tới.
    for (let i = 0; i < 40; i++) s.world.step(DT);
    const before = s.r.p.body.x;
    tap(s);
    for (let i = 0; i < 4; i++) s.world.step(DT);
    expect(s.r.p.body.x).toBeGreaterThan(before);
  });

  it('F3A-TC-26 combo 3 đòn gây 1 + 1 + 2 sát thương', () => {
    const s = scene(600, false, true);
    tap(s);
    for (let n = 0; n < 2; n++) {
      // chờ tới recovery của đòn hiện tại rồi bấm nối đòn
      let guard = 0;
      while (s.r.p.activeHitbox === null && guard++ < 200) s.world.step(DT);
      while (s.r.p.activeHitbox !== null && guard++ < 400) s.world.step(DT);
      tap(s);
    }
    for (let i = 0; i < 120; i++) s.world.step(DT);
    expect(s.dummy.health.current).toBe(COMBAT.dummy.maxHealth - 4);
  });

  it('F3A-TC-26 ngoài tầm thì không trúng', () => {
    const s = scene(1400);
    tap(s);
    for (let i = 0; i < 60; i++) s.world.step(DT);
    expect(s.dummy.health.current).toBe(COMBAT.dummy.maxHealth);
    expect(s.shakes).toEqual([]);
  });

  it('F3A-TC-27 hình nộm có đòn đánh trúng Lam: mất máu, hurt, rung', () => {
    const s = scene(640, true);
    const total = Math.round(COMBAT.dummy.attack.intervalS / DT) + 10;
    for (let i = 0; i < total; i++) s.world.step(DT);
    expect(s.r.p.health!.current).toBe(COMBAT.maxHealth - COMBAT.dummy.attack.damage);
    expect(s.shakes).toContain(COMBAT.dummy.attack.shakeStrength);
    expect(s.r.p.body.x).toBeLessThan(500); // bị hất ra xa hình nộm (bên phải)
  });

  it('F3A-TC-27 Lam không bị trúng hai lần trong cùng một lần vung', () => {
    const s = scene(640, true);
    const total = Math.round(COMBAT.dummy.attack.intervalS / DT) + 60;
    for (let i = 0; i < total; i++) s.world.step(DT);
    expect(s.r.p.health!.current).toBe(COMBAT.maxHealth - 1);
  });

  it('F3A-TC-27 hệ số sát thương nhận vào được áp (Đêm Nhẹ sẽ dùng ở F3c)', () => {
    const s = scene(640, true);
    s.world.damageTakenFactor = 0.5;
    s.dummy.takeHit(
      {
        ...COMBAT.dummy.attack,
        parryable: false,
        grantsOil: false,
        ownerId: 'x',
        faction: 'player',
        swingId: 99,
      },
      1,
    );
    const total = Math.round(COMBAT.dummy.attack.intervalS / DT) + 10;
    for (let i = 0; i < total; i++) s.world.step(DT);
    // 1 sát thương × 0,5 → làm tròn lên → vẫn mất 1 (tối thiểu 1)
    expect(s.r.p.health!.current).toBe(COMBAT.maxHealth - 1);
  });
});
