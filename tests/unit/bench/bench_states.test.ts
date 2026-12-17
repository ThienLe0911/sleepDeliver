import { describe, expect, it } from 'vitest';
import { BENCH, COMBAT, DT, FLOOR_Y, rig, settle, type Rig } from '../player/fixtures';
import type { BenchSpot } from '../../../src/player/player';

const SPOT: BenchSpot = { id: 'b1', x: 500, y: FLOOR_Y };
const ticks = (s: number): number => Math.ceil(s / DT);

function scene(x = 520): { r: Rig; sat: BenchSpot[]; stood: number[] } {
  const r = rig({ combat: true, bench: true, x });
  settle(r);
  const sat: BenchSpot[] = [];
  const stood: number[] = [];
  r.p.benchProvider = (p) => (Math.abs(p.body.x - SPOT.x) <= BENCH.interactRangePx ? SPOT : null);
  r.p.onSat = (b) => sat.push(b);
  r.p.onStoodUp = () => stood.push(1);
  return { r, sat, stood };
}

function tap(r: Rig, key: string): void {
  r.hold(key);
  r.step(1);
  r.release(key);
}

describe('state sit_bench / dozing_bench (F5B T2)', () => {
  it('F5B-TC-02 đứng trong tầm, bấm interact ⇒ ngồi, đặt đúng chỗ ghế, gọi onSat một lần', () => {
    const { r, sat } = scene();
    tap(r, 'KeyE');
    expect(r.p.stateName).toBe('sit_bench');
    expect(r.p.body.x).toBe(SPOT.x);
    expect(r.p.isSitting).toBe(true);
    r.step(5);
    expect(sat).toEqual([SPOT]);
    expect(r.p.vx).toBe(0);
  });

  it('F5B-TC-02 ngoài tầm, trên không, hurt, đánh, đỡ ⇒ không ngồi', () => {
    const far = scene(SPOT.x + BENCH.interactRangePx + 50);
    tap(far.r, 'KeyE');
    expect(far.r.p.stateName).toBe('idle');
    const air = scene();
    air.r.p.body.y = FLOOR_Y - 300;
    air.r.step(1);
    tap(air.r, 'KeyE');
    expect(air.r.p.stateName).not.toBe('sit_bench');
    const atk = scene();
    tap(atk.r, 'KeyJ');
    expect(atk.r.p.stateName).toMatch(/attack/);
    tap(atk.r, 'KeyE');
    expect(atk.r.p.stateName).not.toBe('sit_bench');
    const guard = scene();
    guard.r.hold('KeyK');
    guard.r.step(2);
    expect(guard.r.p.stateName).toBe('guard');
    tap(guard.r, 'KeyE');
    expect(guard.r.p.stateName).toBe('guard');
    const hurt = scene();
    hurt.r.p.takeHit(
      {
        damage: 1,
        knockbackPxS: 100,
        hitStopS: 0,
        shakeStrength: 0,
        parryable: false,
        grantsOil: false,
        ownerId: 'x',
        faction: 'enemy',
        swingId: 1,
      },
      1,
    );
    expect(hurt.r.p.stateName).toBe('hurt');
    tap(hurt.r, 'KeyE');
    expect(hurt.r.p.stateName).toBe('hurt');
  });

  it('F5B-TC-02 provider trả null (quái aggro) ⇒ không ngồi', () => {
    const { r } = scene();
    r.p.benchProvider = () => null;
    tap(r, 'KeyE');
    expect(r.p.stateName).toBe('idle');
  });

  it('F5B-TC-03 đứng dậy: trước standUpLockS bị bỏ; sau đó di chuyển, nhảy hoặc interact đều đứng dậy', () => {
    for (const key of ['KeyD', 'KeyA', 'Space', 'KeyE']) {
      const { r, stood } = scene();
      tap(r, 'KeyE');
      r.step(ticks(BENCH.standUpLockS) - 4);
      tap(r, key);
      expect(r.p.stateName, `trước khóa ${key}`).toBe('sit_bench');
      r.step(6);
      tap(r, key);
      expect(r.p.stateName, `sau khóa ${key}`).not.toMatch(/bench/);
      expect(r.p.isSitting).toBe(false);
      expect(stood.length).toBe(1);
    }
  });

  it('F5B-TC-04 ngồi đủ dozeAfterS ⇒ dozing_bench; đứng dậy từ đó về idle, onStoodUp một lần', () => {
    const { r, stood } = scene();
    tap(r, 'KeyE');
    r.step(ticks(BENCH.dozeAfterS) - 3);
    expect(r.p.stateName).toBe('sit_bench');
    r.step(8);
    expect(r.p.stateName).toBe('dozing_bench');
    expect(r.p.isSitting).toBe(true);
    tap(r, 'KeyD');
    expect(r.p.stateName).not.toMatch(/bench/);
    expect(stood.length).toBe(1);
  });

  it('F5B-TC-10 setRespawn: Lam chết rồi hồi sinh ở điểm đã đặt, đầy máu và dầu', () => {
    const { r } = scene();
    r.p.setRespawn(700, FLOOR_Y);
    r.p.health!.damage(COMBAT.maxHealth, 1, 0);
    r.p.oil!.spend(30);
    r.p.respawn();
    expect(r.p.body.x).toBe(700);
    expect(r.p.body.y).toBe(FLOOR_Y);
    expect(r.p.health!.current).toBe(COMBAT.maxHealth);
    expect(r.p.oil!.current).toBe(r.p.oil!.max);
  });
});
