import { describe, expect, it } from 'vitest';
import { KnockbackSlide, SLIDE_SCALE_S } from '../../../src/combat/knockback_slide';
import { TrainingDummy } from '../../../src/combat/training_dummy';
import { COMBAT } from '../player/fixtures';

const DT = 1 / 60;
const T = COMBAT.dummy;
const KB = 200;
const hit = (kb = KB) => ({
  damage: 1,
  knockbackPxS: kb,
  hitStopS: 0,
  shakeStrength: 0,
  parryable: false,
  grantsOil: false,
  ownerId: 'lam',
  faction: 'player' as const,
  swingId: 1,
});

describe('KnockbackSlide (F3D T1)', () => {
  it('F3D-TC-01 trượt đúng quãng, không vượt, giảm dần, xong trong durationS', () => {
    const s = new KnockbackSlide();
    s.start(1, 30, 0.12);
    const steps: number[] = [];
    for (let i = 0; i < 20; i++) steps.push(s.step(DT));
    const total = steps.reduce((a, b) => a + b, 0);
    expect(total).toBeCloseTo(30, 5);
    expect(steps[0]!).toBeGreaterThan(steps[3]!);
    expect(steps.slice(0, 7).every((x) => x >= 0)).toBe(true);
    expect(s.active).toBe(false);
    expect(s.step(DT)).toBe(0);
  });

  it('F3D-TC-01 hướng trái cho dx âm; cancel hủy', () => {
    const s = new KnockbackSlide();
    s.start(-1, 30, 0.12);
    expect(s.step(DT)).toBeLessThan(0);
    s.cancel();
    expect(s.step(DT)).toBe(0);
  });
});

describe('TrainingDummy đẩy lùi thật (F3D T2)', () => {
  it('F3D-TC-03 body.x dịch đúng quãng và hướng sau flashS', () => {
    for (const dir of [1, -1] as const) {
      const d = new TrainingDummy('d', 1000, 1000, T, false);
      d.takeHit(hit(), dir);
      for (let i = 0; i < Math.ceil(T.flashS / DT) + 2; i++) d.step(DT, 0);
      expect(d.body.x).toBeCloseTo(1000 + dir * KB * SLIDE_SCALE_S, 3);
    }
  });

  it('F3D-TC-04 hình nộm down không bị đẩy; reset hủy đẩy dở', () => {
    const d = new TrainingDummy('d', 1000, 1000, T, false);
    d.takeHit(hit(), 1);
    d.step(DT, 0);
    const mid = d.body.x;
    expect(mid).toBeGreaterThan(1000);
    d.reset();
    for (let i = 0; i < 20; i++) d.step(DT, 0);
    expect(d.body.x).toBe(mid);
    const dead = new TrainingDummy('d2', 1000, 1000, T, false);
    dead.health.damage(T.maxHealth, 1, 0);
    dead.takeHit(hit(), 1);
    dead.state = 'down';
    expect(dead.takeHit(hit(), 1)).toBe(0);
    for (let i = 0; i < 20; i++) dead.step(DT, 0);
    expect(dead.body.x).toBe(1000);
  });
});
