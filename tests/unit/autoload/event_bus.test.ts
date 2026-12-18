import { describe, expect, it } from 'vitest';
import { EventBus, type EventMap } from '../../../src/autoload/event_bus';

const SAMPLES: { [K in keyof EventMap]: EventMap[K] } = {
  bossDefeated: ['soat_ve'],
  benchSat: ['bench_1'],
  zoneStateChanged: ['z1', 0, 1],
  zoneBlendChanged: ['z1', 0.5],
  parrySucceeded: [{ id: 'enemy' }],
  playerDied: [],
  letterCollected: ['letter_1'],
  enemyAggroChanged: [{ id: 'enemy' }, true],
  cinematicRequested: ['boss_intro'],
  letterboxRequested: [true],
  cameraShakeRequested: [0.4, 0.2],
};

describe('F0W-TC-06 EventBus', () => {
  it('có đúng 11 sự kiện', () => {
    expect(Object.keys(SAMPLES)).toHaveLength(11);
  });
  for (const name of Object.keys(SAMPLES) as (keyof EventMap)[]) {
    it(`${name}: nhận đúng tham số, đúng một lần`, () => {
      const bus = new EventBus();
      const got: unknown[][] = [];
      bus.on(name, ((...a: unknown[]) => got.push(a)) as never);
      (bus as unknown as { emit: (n: string, ...a: unknown[]) => void }).emit(
        name,
        ...SAMPLES[name],
      );
      expect(got).toEqual([SAMPLES[name]]);
    });
  }
  it('gỡ đăng ký thì không nhận nữa', () => {
    const bus = new EventBus();
    let n = 0;
    const off = bus.on('playerDied', () => n++);
    bus.emit('playerDied');
    off();
    bus.emit('playerDied');
    expect(n).toBe(1);
  });
});

describe('EventBus.clear (F10a)', () => {
  it('F10A-TC-04 clear gỡ mọi người nghe để lần vào phòng sau không tích lũy', () => {
    const bus = new EventBus();
    let n = 0;
    bus.on('benchSat', () => (n += 1));
    bus.on('playerDied', () => (n += 10));
    bus.emit('benchSat', 'b');
    bus.clear();
    bus.emit('benchSat', 'b');
    bus.emit('playerDied');
    expect(n).toBe(1);
  });
});
