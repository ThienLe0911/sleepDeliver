import { describe, expect, it } from 'vitest';
import type { AttackInfo } from '../../../src/combat/attack_info';
import { COMBAT, DT, rig, settle, type Rig } from './fixtures';

const hit = (damage = 1): AttackInfo => ({
  damage,
  knockbackPxS: 200,
  hitStopS: 0,
  shakeStrength: 0,
  parryable: false,
  grantsOil: false,
  ownerId: 'dummy',
  faction: 'enemy',
  swingId: 1,
});
const HURT_TICKS = Math.round(COMBAT.hurtStunS / DT);
const DEATH_TICKS = Math.round(COMBAT.deathDurationS / DT);

function start(): Rig {
  const r = rig({ combat: true, x: 500 });
  settle(r);
  return r;
}

describe('Lam bị đánh (F3a T5)', () => {
  it('F3A-TC-20 trúng đòn: mất 1 máu, vào hurt đúng hurtStunS, bị hất ngược hướng đòn, bất khả xâm phạm', () => {
    const r = start();
    const x0 = r.p.body.x;
    expect(r.p.takeHit(hit(), -1)).toBe(1); // đòn từ bên phải: hất sang trái
    expect(r.p.health!.current).toBe(COMBAT.maxHealth - 1);
    expect(r.p.stateName).toBe('hurt');
    expect(r.p.health!.isInvulnerable).toBe(true);
    r.step(HURT_TICKS - 2);
    expect(r.p.stateName).toBe('hurt');
    expect(r.p.body.x).toBeLessThan(x0 - 5);
    r.step(30);
    expect(['idle', 'fall', 'run']).toContain(r.p.stateName);
  });

  it('F3A-TC-20 hất sang phải khi dir = +1', () => {
    const r = start();
    const x0 = r.p.body.x;
    r.p.takeHit(hit(), 1);
    r.step(HURT_TICKS);
    expect(r.p.body.x).toBeGreaterThan(x0 + 5);
  });

  it('F3A-TC-21 đòn thứ hai trong lúc bất khả xâm phạm: không mất máu, không vào hurt lần nữa', () => {
    const r = start();
    r.p.takeHit(hit(), -1);
    r.step(HURT_TICKS + 10);
    expect(['idle', 'fall']).toContain(r.p.stateName);
    const hp = r.p.health!.current;
    expect(r.p.takeHit(hit(), -1)).toBe(0);
    expect(r.p.health!.current).toBe(hp);
    expect(r.p.stateName).not.toBe('hurt');
  });

  it('F3A-TC-21 hết bất khả xâm phạm thì nhận đòn lại', () => {
    const r = start();
    r.p.takeHit(hit(), -1);
    r.step(Math.round(COMBAT.invulnerableAfterHitS / DT) + 5);
    expect(r.p.takeHit(hit(), -1)).toBe(1);
  });

  it('F3A-TC-14 đang hurt hoặc dead, bấm attack không vào attack_*', () => {
    const r = start();
    r.p.takeHit(hit(), -1);
    r.input.setKey('KeyJ', true);
    r.step(3);
    r.input.setKey('KeyJ', false);
    expect(r.p.stateName).toBe('hurt');
    expect(r.p.activeHitbox).toBeNull();
    const d = start();
    d.p.takeHit(hit(COMBAT.maxHealth), -1);
    expect(d.p.stateName).toBe('dead');
    d.input.setKey('KeyJ', true);
    d.step(3);
    expect(d.p.stateName).toBe('dead');
  });

  it('F3A-TC-14 đang đánh bị trúng thì hủy đòn và không còn hitbox', () => {
    const r = start();
    r.input.setKey('KeyJ', true);
    r.step();
    r.input.setKey('KeyJ', false);
    r.step(8);
    expect(r.p.activeHitbox).not.toBeNull();
    r.p.takeHit(hit(), -1);
    expect(r.p.stateName).toBe('hurt');
    expect(r.p.activeHitbox).toBeNull();
  });

  it('F3A-TC-22 hết máu: dead, playerDied đúng 1 lần, hồi sinh đầy máu ở điểm xuất hiện, bất khả xâm phạm', () => {
    const r = start();
    let died = 0;
    r.p.onDied = () => died++;
    r.p.takeHit(hit(COMBAT.maxHealth), -1);
    expect(r.p.stateName).toBe('dead');
    expect(died).toBe(1);
    r.p.takeHit(hit(), -1); // đã chết, không phát lại
    r.step(DEATH_TICKS - 2);
    expect(r.p.stateName).toBe('dead');
    r.step(5);
    expect(r.p.stateName).toBe('idle');
    expect(r.p.body.x).toBe(500);
    expect(r.p.health!.current).toBe(COMBAT.maxHealth);
    expect(r.p.health!.isInvulnerable).toBe(true);
    r.step(120);
    expect(died).toBe(1);
  });

  it('không có combat thì takeHit không làm gì', () => {
    const r = rig();
    settle(r);
    expect(r.p.takeHit(hit(), -1)).toBe(0);
    expect(r.p.stateName).toBe('idle');
  });

  it('hệ số sát thương (Đêm Nhẹ) áp vào: 0,5 → làm tròn lên', () => {
    const r = start();
    expect(r.p.takeHit(hit(3), -1, 0.5)).toBe(2);
  });
});
