import { describe, expect, it } from 'vitest';
import type { AttackInfo } from '../../../src/combat/attack_info';
import { COMBAT, DT, FLOOR_Y, rig, settle, type Rig } from './fixtures';

const G = COMBAT.guard;
const WINDOW_TICKS = Math.round(G.parryWindowS / DT);
const COOLDOWN_TICKS = Math.ceil(G.guardCooldownS / DT);
const SUCCESS_TICKS = Math.round(G.parrySuccessS / DT);
const FRONT = 100;

const hit = (over: Partial<AttackInfo> = {}): AttackInfo => ({
  damage: 2,
  knockbackPxS: 200,
  hitStopS: 0.07,
  shakeStrength: 5,
  parryable: true,
  grantsOil: false,
  ownerId: 'dummy',
  faction: 'enemy',
  swingId: 1,
  ...over,
});

function start(): Rig {
  const r = rig({ combat: true, x: 500 });
  settle(r);
  return r;
}

/** Bấm K một tick rồi giữ: tick này đã là tick đầu tiên trong `guard`. */
function enterGuard(r: Rig): void {
  r.press('KeyK');
  r.step();
}

describe('guard (F3b T2)', () => {
  it('F3B-TC-02 bấm K khi đứng đất vào guard, giữ thì ở lại, thả thì thoát', () => {
    const r = start();
    enterGuard(r);
    expect(r.p.stateName).toBe('guard');
    r.step(30);
    expect(r.p.stateName).toBe('guard');
    expect(r.p.vx).toBe(0);
    r.release('KeyK');
    r.step();
    expect(r.p.stateName).toBe('idle');
  });

  it('F3B-TC-02 trên không bấm K không vào guard', () => {
    const r = rig({ combat: true, x: 500, y: FLOOR_Y - 300 });
    enterGuard(r);
    expect(r.p.stateName).not.toBe('guard');
  });

  it('F3B-TC-02 khi guard Lam không quay mặt theo phím di chuyển và đứng yên', () => {
    const r = start();
    enterGuard(r);
    const x0 = r.p.body.x;
    r.hold('KeyA');
    r.step(20);
    expect(r.p.facing).toBe(1);
    expect(r.p.body.x).toBe(x0);
  });

  it('F3B-TC-03 thoát guard rồi bấm lại trước cooldown thì không vào, sau cooldown thì vào', () => {
    const r = start();
    enterGuard(r);
    r.release('KeyK');
    r.step();
    expect(r.p.stateName).toBe('idle');
    enterGuard(r);
    expect(r.p.stateName).not.toBe('guard');
    r.release('KeyK');
    r.step(COOLDOWN_TICKS + 1);
    enterGuard(r);
    expect(r.p.stateName).toBe('guard');
  });

  it('F3B-TC-05 đòn trúng ở tick cuối của cửa sổ là parry; không mất máu; vào parry_success và bất khả xâm phạm', () => {
    const r = start();
    enterGuard(r); // tick 1
    r.step(WINDOW_TICKS - 1); // tick WINDOW_TICKS
    const res = r.p.resolveHit(hit(), r.p.body.x + FRONT, 1);
    expect(res).toEqual({ kind: 'parried', lost: 0 });
    expect(r.p.health!.current).toBe(COMBAT.maxHealth);
    expect(r.p.stateName).toBe('parry_success');
    expect(r.p.health!.isInvulnerable).toBe(true);
    r.step(SUCCESS_TICKS - 2);
    expect(r.p.health!.isInvulnerable).toBe(true);
  });

  it('F3B-TC-04/06 ngay sau cửa sổ là đỡ: mất theo guardDamageFactor, không vào hurt, lùi nhẹ, bất khả xâm phạm guardInvulnerableS', () => {
    const r = start();
    enterGuard(r);
    r.step(WINDOW_TICKS); // tick WINDOW_TICKS + 1: cửa sổ đã đóng
    const x0 = r.p.body.x;
    const res = r.p.resolveHit(hit({ damage: 4 }), x0 + FRONT, 1);
    expect(res).toEqual({ kind: 'blocked', lost: 2 }); // ceil(4 × 0,5)
    expect(r.p.health!.current).toBe(COMBAT.maxHealth - 2);
    expect(r.p.stateName).toBe('guard');
    expect(r.p.health!.invulnerableLeftS).toBeCloseTo(G.guardInvulnerableS, 5);
    r.step(5);
    expect(r.p.body.x).toBeLessThan(x0); // đẩy lùi về sau (Lam quay mặt phải, đòn từ phải)
  });

  it('F3B-TC-04 giữ guard lâu: cửa sổ chỉ mở lúc vào state, không mở lại', () => {
    const r = start();
    enterGuard(r);
    r.step(60);
    const res = r.p.resolveHit(hit(), r.p.body.x + FRONT, 1);
    expect(res.kind).toBe('blocked');
  });

  it('F3B-TC-07 đòn không parry được trong cửa sổ chỉ tính là đỡ', () => {
    const r = start();
    enterGuard(r);
    const res = r.p.resolveHit(hit({ parryable: false }), r.p.body.x + FRONT, 1);
    expect(res.kind).toBe('blocked');
    expect(r.p.stateName).toBe('guard');
  });

  it('F3B-TC-08 đòn từ phía sau khi guard vào hurt như F3a, mất đủ sát thương', () => {
    const r = start();
    enterGuard(r);
    const res = r.p.resolveHit(hit(), r.p.body.x - FRONT, 1);
    expect(res).toEqual({ kind: 'hurt', lost: 2 });
    expect(r.p.stateName).toBe('hurt');
  });

  it('F3B-TC-08 khi không guard, resolveHit giống takeHit của F3a', () => {
    const r = start();
    const res = r.p.resolveHit(hit({ damage: 1 }), r.p.body.x + FRONT, 1);
    expect(res).toEqual({ kind: 'hurt', lost: 1 });
    expect(r.p.stateName).toBe('hurt');
    // đang bất khả xâm phạm thì bỏ qua
    expect(r.p.resolveHit(hit(), r.p.body.x + FRONT, 1)).toEqual({ kind: 'ignored', lost: 0 });
  });

  it('F3B-TC-06 đỡ mà hết máu thì chết', () => {
    const r = start();
    r.p.health!.current = 1;
    enterGuard(r);
    r.step(WINDOW_TICKS);
    const res = r.p.resolveHit(hit(), r.p.body.x + FRONT, 1);
    expect(res.kind).toBe('blocked');
    expect(r.p.stateName).toBe('dead');
  });

  it('F3B-TC-09 hết parrySuccessS về idle; lệnh đánh bấm cuối parry_success vào đòn 1 ngay khi thoát', () => {
    const r = start();
    enterGuard(r);
    r.p.resolveHit(hit(), r.p.body.x + FRONT, 1);
    r.release('KeyK');
    r.step(SUCCESS_TICKS - 4);
    expect(r.p.stateName).toBe('parry_success');
    r.press('KeyJ');
    r.step();
    r.release('KeyJ');
    r.step(2);
    expect(r.p.stateName).toBe('parry_success');
    r.step(2);
    expect(r.p.stateName).toBe('attack_1');
  });

  it('F3B-TC-09 không bấm gì thì hết parry_success về idle', () => {
    const r = start();
    enterGuard(r);
    r.p.resolveHit(hit(), r.p.body.x + FRONT, 1);
    r.release('KeyK');
    r.step(SUCCESS_TICKS + 1);
    expect(r.p.stateName).toBe('idle');
  });
});
