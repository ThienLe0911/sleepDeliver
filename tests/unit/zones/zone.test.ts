import { describe, expect, it } from 'vitest';
import zoneJson from '../../../data/zones/zone_rain_station.json';
import { EventBus } from '../../../src/autoload/event_bus';
import { loadZoneData, validateZoneData } from '../../../src/data_types/zone_data';
import { ZoneState, ZoneStateMachine } from '../../../src/zones/zone_state_machine';
import { gasLampColor, lerpColor, rainFactors } from '../../../src/zones/zone_visual';

const DT = 1 / 60;
const real = loadZoneData(zoneJson, 'zone_rain_station.json');
const smooth = (t: number): number => t * t * (3 - 2 * t);

describe('ZoneData (F6A T1)', () => {
  it('F6A-TC-01 dữ liệu thật hợp lệ', () => {
    expect(validateZoneData(real)).toEqual([]);
    expect(real.zoneId).toBe('zone_rain_station');
  });
  const bad: [string, object][] = [
    ['transitionDurationS', { transitionDurationS: 0 }],
    ['debugTransitionDelayS', { debugTransitionDelayS: -1 }],
    ['gasLampColorRestless', { gasLampColorRestless: 'red' }],
    ['gasLampColorAsleep', { gasLampColorAsleep: '#12' }],
    ['rainAlphaAsleepFactor', { rainAlphaAsleepFactor: 1.5 }],
    ['rainDropFactorAsleep', { rainDropFactorAsleep: -0.1 }],
    ['zoneId', { zoneId: '' }],
  ];
  it.each(bad)('F6A-TC-01 %s sai bị báo', (name, patch) => {
    expect(validateZoneData({ ...real, ...patch }).join(' ')).toContain(name);
  });
  it('F6A-TC-01 thiếu trường bị từ chối kèm tên', () => {
    const { rainDropFactorAsleep: _r, ...rest } = zoneJson;
    expect(() => loadZoneData(rest, 'x.json')).toThrow(/rainDropFactorAsleep/);
  });
});

function make(durationS = 1) {
  const bus = new EventBus();
  const changes: [string, number, number][] = [];
  const blends: [string, number][] = [];
  bus.on('zoneStateChanged', (z, a, b) => changes.push([z, a, b]));
  bus.on('zoneBlendChanged', (z, b) => blends.push([z, b]));
  const m = new ZoneStateMachine(bus);
  m.register('z', durationS);
  return { m, changes, blends };
}

describe('ZoneStateMachine (F6A T2)', () => {
  it('F6A-TC-02 vòng đủ: RESTLESS → TRANSITIONING → ASLEEP, blend smoothstep', () => {
    const { m } = make(1);
    expect(m.getState('z')).toBe(ZoneState.RESTLESS);
    expect(m.getBlend('z')).toBe(0);
    m.step(DT);
    expect(m.getBlend('z')).toBe(0); // chưa chuyển thì đứng yên
    expect(m.beginTransition('z')).toBe(true);
    expect(m.getState('z')).toBe(ZoneState.TRANSITIONING);
    for (let i = 0; i < 30; i++) m.step(DT);
    expect(m.getBlend('z')).toBeCloseTo(smooth(0.5), 2);
    for (let i = 0; i < 40; i++) m.step(DT);
    expect(m.getState('z')).toBe(ZoneState.ASLEEP);
    expect(m.getBlend('z')).toBe(1);
  });

  it('F6A-TC-03 beginTransition ngoài RESTLESS hoặc khu lạ bị bỏ qua, không ném', () => {
    const { m } = make(1);
    expect(m.beginTransition('z')).toBe(true);
    expect(m.beginTransition('z')).toBe(false);
    expect(m.beginTransition('khong_co')).toBe(false);
    expect(m.getState('khong_co')).toBe(ZoneState.RESTLESS);
    expect(m.getBlend('khong_co')).toBe(0);
    m.forceState('z', ZoneState.ASLEEP);
    expect(m.beginTransition('z')).toBe(false);
  });

  it('F6A-TC-04 forceState đặt blend ngay', () => {
    const { m } = make(1);
    m.forceState('z', ZoneState.ASLEEP);
    expect(m.getBlend('z')).toBe(1);
    m.forceState('z', ZoneState.RESTLESS);
    expect(m.getBlend('z')).toBe(0);
    m.forceState('z', ZoneState.TRANSITIONING);
    expect(m.getBlend('z')).toBe(0);
    m.step(DT);
    expect(m.getBlend('z')).toBeGreaterThan(0);
  });

  it('F6A-TC-05 sự kiện: đổi trạng thái đúng from/to một lần; blend mỗi tick đang chuyển, cuối cùng 1', () => {
    const { m, changes, blends } = make(0.5);
    m.beginTransition('z');
    for (let i = 0; i < 60; i++) m.step(DT);
    expect(changes).toEqual([
      ['z', 0, 1],
      ['z', 1, 2],
    ]);
    expect(blends.length).toBeGreaterThanOrEqual(30);
    expect(blends[blends.length - 1]).toEqual(['z', 1]);
    const n = blends.length;
    for (let i = 0; i < 10; i++) m.step(DT);
    expect(blends.length).toBe(n); // ASLEEP không phát tiếp
    for (let i = 1; i < blends.length; i++) {
      expect(blends[i]![1]).toBeGreaterThanOrEqual(blends[i - 1]![1]);
    }
  });

  it('F6A-TC-06 export/import giữ trạng thái; TRANSITIONING nạp thành ASLEEP; không phát sự kiện', () => {
    const a = make(1);
    a.m.forceState('z', ZoneState.ASLEEP);
    expect(a.m.export()).toEqual({ z: 'ASLEEP' });
    const b = make(1);
    b.m.import({ z: 'ASLEEP', khac: 'ASLEEP' });
    expect(b.m.getState('z')).toBe(ZoneState.ASLEEP);
    expect(b.m.getBlend('z')).toBe(1);
    expect(b.changes).toEqual([]);
    const c = make(1);
    c.m.import({ z: 'TRANSITIONING' });
    expect(c.m.getState('z')).toBe(ZoneState.ASLEEP);
    const d = make(1);
    d.m.import({ z: 'RESTLESS' });
    expect(d.m.getState('z')).toBe(ZoneState.RESTLESS);
    d.m.import({ z: 'rac' });
    expect(d.m.getState('z')).toBe(ZoneState.RESTLESS);
  });
});

describe('Công thức hình ảnh khu (F6A T3)', () => {
  it('F6A-TC-07 lerpColor, gasLampColor, rainFactors theo blend', () => {
    expect(lerpColor('#000000', '#ffffff', 0)).toBe(0x000000);
    expect(lerpColor('#000000', '#ffffff', 1)).toBe(0xffffff);
    expect(lerpColor('#000000', '#fe0000', 0.5)).toBe(0x7f0000);
    expect(gasLampColor(0, real)).toBe(0xe8f0ff);
    expect(gasLampColor(1, real)).toBe(0xffb866);
    expect(rainFactors(0, real)).toEqual({ alpha: 1, dropFraction: 1 });
    expect(rainFactors(1, real)).toEqual({
      alpha: real.rainAlphaAsleepFactor,
      dropFraction: real.rainDropFactorAsleep,
    });
    expect(rainFactors(0.5, real).alpha).toBeCloseTo((1 + real.rainAlphaAsleepFactor) / 2, 6);
  });
});
