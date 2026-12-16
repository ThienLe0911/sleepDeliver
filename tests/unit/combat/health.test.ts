import { describe, expect, it } from 'vitest';
import { Health } from '../../../src/combat/health';

const TICK = 1 / 60;
const INVULN_S = 1.0;

describe('Health', () => {
  it('F3A-TC-03 damage(1) mất 1 máu và bắt đầu bất khả xâm phạm', () => {
    const h = new Health(5);
    expect(h.damage(1, 1, INVULN_S)).toBe(1);
    expect(h.current).toBe(4);
    expect(h.isInvulnerable).toBe(true);
  });

  it('F3A-TC-04 bất khả xâm phạm chặn đòn trong invulnerableAfterHitS, hết thì nhận lại', () => {
    const h = new Health(5);
    h.damage(1, 1, INVULN_S);
    expect(h.damage(1, 1, INVULN_S)).toBe(0);
    expect(h.current).toBe(4);
    for (let i = 0; i < 59; i++) h.tick(TICK);
    expect(h.isInvulnerable).toBe(true);
    for (let i = 0; i < 2; i++) h.tick(TICK);
    expect(h.isInvulnerable).toBe(false);
    expect(h.damage(1, 1, INVULN_S)).toBe(1);
    expect(h.current).toBe(3);
  });

  it('F3A-TC-05 máu kẹp ở 0, hết máu thì không nhận thêm, hồi kẹp ở max', () => {
    const h = new Health(5);
    h.damage(1, 1, 0);
    expect(h.damage(99, 1, 0)).toBe(4);
    expect(h.current).toBe(0);
    expect(h.isDead).toBe(true);
    expect(h.damage(1, 1, 0)).toBe(0);
    expect(h.current).toBe(0);
    h.heal(99);
    expect(h.current).toBe(5);
    expect(h.isDead).toBe(false);
  });

  it('F3A-TC-06 hệ số sát thương làm tròn lên, tối thiểu 1; sát thương 0 không mất', () => {
    const h = new Health(10);
    expect(h.damage(1, 0.5, 0)).toBe(1);
    expect(h.damage(3, 0.5, 0)).toBe(2);
    expect(h.damage(0, 1, 0)).toBe(0);
    expect(h.current).toBe(7);
  });

  it('damage không có tham số bất khả xâm phạm thì không bật i-frames', () => {
    const h = new Health(5);
    h.damage(1, 1, 0);
    expect(h.isInvulnerable).toBe(false);
  });

  it('restoreFull đưa về đầy máu và bắt đầu bất khả xâm phạm theo tham số', () => {
    const h = new Health(5);
    h.damage(5, 1, 0);
    h.restoreFull(1.5);
    expect(h.current).toBe(5);
    expect(h.isInvulnerable).toBe(true);
  });
});
