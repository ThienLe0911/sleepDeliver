import { describe, expect, it } from 'vitest';
import motionJson from '../../../data/visuals/lam_motion.json';
import { loadLamMotion, validateLamMotion } from '../../../src/data_types/lam_motion_tuning';
import { LamMotion, type LamView } from '../../../src/visuals/lam_motion';
import { vineHintKey } from '../../../src/visuals/vine_hint';

const DT = 1 / 60;
const tuning = loadLamMotion(motionJson);
const LENGTH: Record<string, number> = {
  turn: 0.12,
  brake: 0.26,
  land: 0.24,
  spin: 0.36,
  look: 2.6,
  wonder: 1.8,
  joy: 1.1,
};
const still: LamView = {
  state: 'idle',
  vx: 0,
  vy: 0,
  facing: 1,
  onFloor: true,
  surfing: false,
  uneasy: false,
};
const running: LamView = { ...still, state: 'run', vx: 450 };
const make = (): LamMotion => new LamMotion(tuning, (c) => LENGTH[c]!);
/** Chạy `seconds` giây, trả clip của tick cuối. */
const hold = (m: LamMotion, v: LamView, seconds: number): string => {
  let clip = '';
  for (let i = 0; i < Math.round(seconds / DT); i++) clip = m.step(v, DT).clip;
  return clip;
};

describe('Động tác nối và biểu cảm (F36)', () => {
  it('F36-TC-05 đổi hướng thì xoay người rồi chạy tiếp', () => {
    const m = make();
    hold(m, running, 0.2);
    const back: LamView = { ...running, facing: -1, vx: -100 };
    expect(m.step(back, DT)).toEqual({ clip: 'turn', restart: true });
    expect(m.step(back, DT)).toEqual({ clip: 'turn', restart: false });
    expect(hold(m, back, 0.2)).toBe('run');
  });

  it('F36-TC-06 đang chạy nhanh mà dừng thì phanh; đi chậm thì không', () => {
    const m = make();
    hold(m, running, 0.2);
    expect(m.step({ ...still, vx: 300 }, DT).clip).toBe('brake');
    expect(hold(m, still, 0.4)).toBe('idle');
    hold(m, { ...running, vx: 90 }, 0.2);
    expect(m.step(still, DT).clip).toBe('idle');
  });

  it('F36-TC-07 rơi mạnh thì khuỵu gối, bước chạy cắt ngang ngay', () => {
    const m = make();
    const air: LamView = { ...still, state: 'fall', vy: 900, onFloor: false };
    hold(m, air, 0.1);
    expect(m.step(still, DT).clip).toBe('land');
    expect(m.step(running, DT).clip).toBe('run');
    hold(m, { ...air, vy: 100 }, 0.1);
    expect(m.step(still, DT).clip).toBe('idle');
  });

  it('F36-TC-08 lộn vòng khi nhảy lần hai; ra đòn thì nhường ngay', () => {
    const m = make();
    const up: LamView = { ...still, state: 'jump', vy: -600, onFloor: false };
    hold(m, up, 0.1);
    m.spin();
    expect(m.step(up, DT).clip).toBe('spin');
    expect(m.step({ ...up, state: 'attack_1' }, DT).clip).toBe('attack_1');
    expect(m.step(up, DT).clip).toBe('jump');
  });

  it('F36-TC-09 biểu cảm chờ tới lúc đứng yên, diễn xong về dáng đứng', () => {
    const m = make();
    hold(m, running, 0.1);
    m.feel('joy');
    expect(m.step(running, DT).clip).toBe('run');
    m.step({ ...still, vx: 100 }, DT);
    expect(hold(m, still, 0.4)).toBe('joy');
    expect(hold(m, still, LENGTH['joy']!)).toBe('idle');
    m.feel('wonder');
    hold(m, running, tuning.feelKeepS + 0.1);
    expect(hold(m, still, 0.5)).toBe('idle');
  });

  it('F36-TC-10 co mình khi trùm sắp ra mặt; đứng lâu thì ngó quanh', () => {
    const m = make();
    const wary: LamView = { ...still, uneasy: true };
    expect(hold(m, wary, tuning.lookEveryS + 1)).toBe('fear');
    expect(m.step({ ...running, uneasy: true }, DT).clip).toBe('run');
    const n = make();
    expect(hold(n, still, tuning.lookEveryS - 0.2)).toBe('idle');
    expect(hold(n, still, 0.4)).toBe('look');
  });

  it('F36-TC-11 trên mặt nước thì lướt, không phanh hay xoay', () => {
    const m = make();
    expect(hold(m, { ...running, surfing: true }, 0.2)).toBe('surf');
    expect(m.step({ ...still, surfing: true, facing: -1 }, DT).clip).toBe('surf');
  });

  it('F36-TC-12 động tác theo trạng thái: đu dây và ngồi trại có hình riêng', () => {
    const m = make();
    expect(m.step({ ...still, state: 'vine_pull', onFloor: false }, DT).clip).toBe('vine');
    expect(m.step({ ...still, state: 'sit_bench' }, DT).clip).toBe('sit');
    expect(m.step({ ...still, state: 'dozing_bench' }, DT).clip).toBe('rest');
  });

  it('F36-TC-13 thông số hỏng bị chặn', () => {
    expect(validateLamMotion({ ...tuning, lookEveryS: 0 })).toHaveLength(1);
    expect(() => loadLamMotion({})).toThrow('lam_motion.json');
  });

  it('F36-TC-14 chữ nhắc nụ hoa theo kỹ năng và thiết bị', () => {
    expect(vineHintKey(false, false)).toBe('ui.hint.swing_locked');
    expect(vineHintKey(false, true)).toBe('ui.hint.swing_locked');
    expect(vineHintKey(true, false)).toBe('ui.hint.swing');
    expect(vineHintKey(true, true)).toBe('ui.hint.swing_touch');
  });
});
