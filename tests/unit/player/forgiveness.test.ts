import { describe, expect, it } from 'vitest';
import { gravityPxS2, jumpSpeedPxS } from '../../../src/data_types/player_tuning';
import { DT, FLOOR, FLOOR_Y, TUNING, rig, settle, type Rig } from './fixtures';

const G = gravityPxS2(TUNING);
const V0 = jumpSpeedPxS(TUNING);
const COYOTE_TICKS = Math.round(TUNING.coyoteTimeS / DT);
const BUFFER_TICKS = Math.round(TUNING.jumpBufferS / DT);
const NEAR = 2;
const LEDGE = { x: -1000, y: FLOOR_Y, w: 1000, h: 500 };
const MAX_TICKS = 600;

/** Bấm đúng một tick (justPressed một lần) rồi nhả. */
function tap(r: Rig): void {
  r.hold('Space');
  r.step();
  r.release('Space');
}

/** Đi khỏi mép sàn; trả sau tick đầu tiên rời đất. */
function walkOffLedge(): Rig {
  const r = rig({ solids: [LEDGE], x: -10 });
  settle(r);
  r.hold('KeyD');
  for (let i = 0; i < MAX_TICKS && r.p.onFloor; i++) r.step();
  expect(r.p.onFloor).toBe(false);
  r.release('KeyD');
  return r;
}

describe('coyote time (T5)', () => {
  it('F1A-TC-14 bấm trong cửa sổ thì nhảy được', () => {
    const r = walkOffLedge();
    r.step(COYOTE_TICKS - NEAR - 1);
    tap(r);
    expect(r.p.stateName).toBe('jump');
    expect(r.p.vy).toBeCloseTo(-V0 + G * DT, 6);
  });
  it('F1A-TC-15 bấm sau cửa sổ thì không nhảy', () => {
    const r = walkOffLedge();
    r.step(COYOTE_TICKS + NEAR - 1);
    tap(r);
    expect(r.p.stateName).toBe('fall');
    expect(r.p.vy).toBeGreaterThan(0);
  });
  it('F1A-TC-16 sau khi nhảy không có coyote (không nhảy lần hai)', () => {
    const r = rig();
    settle(r);
    tap(r);
    expect(r.p.stateName).toBe('jump');
    r.step(2);
    const before = r.p.vy;
    tap(r);
    expect(r.p.vy - before).toBeGreaterThan(-V0 / 2);
    expect(r.p.stateName).toBe('jump');
  });
  it('F1A-TC-16b nhảy dưới trần thấp rồi bấm lại ngay khi rơi: không nhảy lần hai', () => {
    const ceiling = { x: -1000, y: 600, w: 2000, h: 215 };
    const r = rig({ solids: [FLOOR, ceiling] });
    settle(r);
    r.hold('Space');
    for (let i = 0; i < 40 && r.p.stateName !== 'fall'; i++) r.step();
    r.release('Space');
    r.step();
    expect(r.p.stateName).toBe('fall');
    tap(r);
    const jumps = r.p.machine.getHistory().filter((h) => h.to === 'jump').length;
    expect(jumps).toBe(1);
  });
});

/** Số tick tính từ lúc thả tới khi chạm đất (không bấm gì). */
function ticksToLand(): number {
  const r = rig({ y: 700 });
  r.step();
  for (let i = 1; i < MAX_TICKS; i++) {
    r.step();
    if (r.p.onFloor) return i + 1;
  }
  throw new Error('không chạm đất');
}

/** Thả từ y=700, bấm nhảy khi còn `before` tick nữa mới chạm đất. */
function dropAndTap(before: number): Rig {
  const land = ticksToLand();
  const r = rig({ y: 700 });
  for (let i = 1; i < land - before; i++) r.step();
  tap(r);
  while (r.p.stateName !== 'idle' && r.p.stateName !== 'jump') r.step();
  return r;
}

describe('jump buffer (T5)', () => {
  it('F1A-TC-17 bấm sớm trong cửa sổ thì nhảy ngay khi chạm đất', () => {
    const land = ticksToLand();
    const r = rig({ y: 700 });
    for (let i = 1; i < land - (BUFFER_TICKS - NEAR); i++) r.step();
    tap(r);
    while (!r.p.onFloor && r.p.stateName !== 'jump') r.step();
    expect(r.p.stateName).toBe('jump');
    expect(r.p.vy).toBeLessThan(0);
    expect(FLOOR_Y - r.p.body.y).toBeLessThan(V0 * DT);
  });
  it('F1A-TC-18 bấm sớm hơn cửa sổ thì chạm đất rồi đứng yên', () => {
    const r = dropAndTap(BUFFER_TICKS + NEAR);
    r.step(30);
    expect(r.p.stateName).toBe('idle');
    expect(r.p.body.y).toBe(FLOOR_Y);
  });
  it('F1A-TC-19a giữ phím nhảy qua lần chạm đất không tự nhảy lại', () => {
    const r = rig();
    settle(r);
    r.hold('Space');
    let landings = 0;
    let wasAir = false;
    for (let i = 0; i < MAX_TICKS; i++) {
      r.step();
      if (!r.p.onFloor) wasAir = true;
      else if (wasAir) {
        landings++;
        wasAir = false;
      }
    }
    expect(landings).toBe(1);
    expect(r.p.stateName).toBe('idle');
  });
  it('F1A-TC-19b bấm hai lần trên không: không nhảy đôi', () => {
    const single = rig();
    settle(single);
    tap(single);
    let apexSingle = 0;
    for (let i = 0; i < MAX_TICKS && !(single.p.onFloor && i > 2); i++) {
      single.step();
      apexSingle = Math.max(apexSingle, FLOOR_Y - single.p.body.y);
    }
    const dbl = rig();
    settle(dbl);
    tap(dbl);
    dbl.step(4);
    tap(dbl);
    let apexDouble = 0;
    for (let i = 0; i < MAX_TICKS && !(dbl.p.onFloor && i > 2); i++) {
      dbl.step();
      apexDouble = Math.max(apexDouble, FLOOR_Y - dbl.p.body.y);
    }
    expect(apexDouble).toBeCloseTo(apexSingle, 0);
  });
  it('F1A-TC-19c dưới trần thấp: nhảy xong rơi xuống ngay, buffer đã dùng hết nên không nhảy lại', () => {
    const ceiling = { x: -1000, y: 600, w: 2000, h: 215 };
    const r = rig({ solids: [FLOOR, ceiling] });
    settle(r);
    tap(r);
    let jumps = 1;
    let prev = r.p.stateName;
    for (let i = 0; i < BUFFER_TICKS + 10; i++) {
      r.step();
      if (r.p.stateName === 'jump' && prev !== 'jump') jumps++;
      prev = r.p.stateName;
    }
    expect(jumps).toBe(1);
    expect(r.p.stateName).toBe('idle');
  });
  it('buffer chỉ dùng cho một cú nhảy', () => {
    const r = rig({ y: 700 });
    r.step(2);
    tap(r);
    let jumps = 0;
    let prev = r.p.stateName;
    for (let i = 0; i < MAX_TICKS; i++) {
      r.step();
      if (r.p.stateName === 'jump' && prev !== 'jump') jumps++;
      prev = r.p.stateName;
    }
    expect(jumps).toBeLessThanOrEqual(1);
  });
});
