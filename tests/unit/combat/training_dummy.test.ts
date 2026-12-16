import { describe, expect, it } from 'vitest';
import { TrainingDummy } from '../../../src/combat/training_dummy';
import { COMBAT } from '../player/fixtures';

const DT = 1 / 60;
const T = COMBAT.dummy;
const info = (damage = 1) => ({
  damage,
  knockbackPxS: 100,
  hitStopS: 0,
  shakeStrength: 0,
  parryable: false,
  grantsOil: false,
  ownerId: 'lam',
  faction: 'player' as const,
  swingId: 1,
});
const ATK = T.attack;
const playerHit = (): ReturnType<typeof info> => info();
const ticks = (s: number): number => Math.round(s / DT);

function run(d: TrainingDummy, n: number, targetX = 0): void {
  for (let i = 0; i < n; i++) d.step(DT, targetX);
}

describe('TrainingDummy', () => {
  it('nhận đòn: máu giảm, nháy flashS, hurtbox đúng thân', () => {
    const d = new TrainingDummy('d1', 1000, 1000, T, false);
    expect(d.hurtbox!.rect).toEqual({
      x: 1000 - T.bodyWidthPx / 2,
      y: 1000 - T.bodyHeightPx,
      w: T.bodyWidthPx,
      h: T.bodyHeightPx,
    });
    d.takeHit(info(2), 1);
    expect(d.health.current).toBe(T.maxHealth - 2);
    expect(d.flashLeftS).toBeGreaterThan(0);
    run(d, ticks(T.flashS) + 2);
    expect(d.flashLeftS).toBe(0);
  });

  it('F3A-TC-23 hết máu thì nằm xuống, không nhận đòn, sau resetAfterS hồi đầy', () => {
    const d = new TrainingDummy('d1', 1000, 1000, T, false);
    d.takeHit(info(T.maxHealth), 1);
    expect(d.state).toBe('down');
    expect(d.hurtbox).toBeNull();
    d.takeHit(info(), 1);
    expect(d.health.current).toBe(0);
    run(d, ticks(T.resetAfterS) - 3);
    expect(d.state).toBe('down');
    run(d, 6);
    expect(d.state).toBe('idle');
    expect(d.health.current).toBe(T.maxHealth);
    expect(d.hurtbox).not.toBeNull();
  });

  it('F3A-TC-24 attacks:true — cứ intervalS báo hiệu telegraphS rồi hitbox sống activeS về phía Lam', () => {
    const d = new TrainingDummy('d1', 1000, 1000, T, true);
    const phases: string[] = [];
    const hitboxTicks: number[] = [];
    for (let i = 0; i < ticks(T.attack.intervalS) * 2; i++) {
      d.step(DT, 500); // Lam ở bên trái
      phases.push(d.attackPhase);
      if (d.hitbox) hitboxTicks.push(i);
    }
    // mỗi chu kỳ: telegraphS, activeS
    const count = (p: string): number => phases.filter((x) => x === p).length;
    expect(count('telegraph')).toBeGreaterThanOrEqual(2 * ticks(T.attack.telegraphS) - 2);
    expect(count('active')).toBeGreaterThanOrEqual(2 * ticks(T.attack.activeS) - 2);
    expect(count('active')).toBeLessThanOrEqual(2 * ticks(T.attack.activeS) + 2);
    // hitbox chỉ trong pha active và hướng về bên trái (x < thân)
    const d2 = new TrainingDummy('d2', 1000, 1000, T, true);
    let sawBox = false;
    for (let i = 0; i < ticks(T.attack.intervalS) + 5; i++) {
      d2.step(DT, 500);
      if (d2.hitbox) {
        sawBox = true;
        expect(d2.attackPhase).toBe('active');
        expect(d2.hitbox.rect.x + d2.hitbox.rect.w).toBeLessThanOrEqual(1000);
        expect(d2.hitbox.info.faction).toBe('enemy');
        expect(d2.hitbox.info.damage).toBe(T.attack.damage);
      }
    }
    expect(sawBox).toBe(true);
  });

  it('F3A-TC-24 hướng chốt lúc bắt đầu báo hiệu, Lam đổi phía giữa chừng cũng không quay', () => {
    const d = new TrainingDummy('d1', 1000, 1000, T, true);
    let boxSide = 0;
    for (let i = 0; i < ticks(T.attack.intervalS) + 5; i++) {
      // Lam ở trái lúc đầu, rồi nhảy sang phải khi bắt đầu báo hiệu
      const targetX = d.attackPhase === 'wait' ? 500 : 1500;
      d.step(DT, targetX);
      if (d.hitbox) boxSide = d.hitbox.rect.x < 1000 ? -1 : 1;
    }
    expect(boxSide).toBe(-1);
  });

  it('F3A-TC-24 attacks:false không bao giờ vung', () => {
    const d = new TrainingDummy('d1', 1000, 1000, T, false);
    for (let i = 0; i < ticks(T.attack.intervalS) * 3; i++) {
      d.step(DT, 500);
      expect(d.hitbox).toBeNull();
      expect(d.attackPhase).toBe('wait');
    }
  });

  it('nằm xuống thì ngừng vung', () => {
    const d = new TrainingDummy('d1', 1000, 1000, T, true);
    d.takeHit(info(T.maxHealth), 1);
    for (let i = 0; i < ticks(T.attack.intervalS); i++) {
      d.step(DT, 500);
      if (d.state === 'down') expect(d.hitbox).toBeNull();
    }
  });

  it('F3B-TC-10 stagger hủy báo hiệu và đòn, không ra đòn trong staggerS, rồi chu kỳ bắt đầu lại', () => {
    const wait = Math.round((ATK.intervalS - ATK.telegraphS - ATK.activeS) / DT);
    for (const phaseTicks of [wait + 2, wait + Math.round(ATK.telegraphS / DT) + 2]) {
      const d = new TrainingDummy('d', 600, 1000, COMBAT.dummy, true);
      for (let i = 0; i < phaseTicks; i++) d.step(DT, 500);
      expect(d.attackPhase).not.toBe('wait');
      d.stagger();
      expect(d.staggered).toBe(true);
      expect(d.attackPhase).toBe('wait');
      expect(d.hitbox).toBeNull();
      const staggerTicks = Math.round(COMBAT.dummy.staggerS / DT);
      for (let i = 0; i < staggerTicks - 1; i++) d.step(DT, 500);
      expect(d.staggered).toBe(true);
      expect(d.attackPhase).toBe('wait');
      d.step(DT, 500);
      d.step(DT, 500);
      expect(d.staggered).toBe(false);
      for (let i = 0; i < wait - 2; i++) d.step(DT, 500);
      expect(d.attackPhase).toBe('wait');
      for (let i = 0; i < 4; i++) d.step(DT, 500);
      expect(d.attackPhase).toBe('telegraph');
    }
  });

  it('F3B-TC-10 vẫn nhận đòn khi choáng', () => {
    const d = new TrainingDummy('d', 600, 1000, COMBAT.dummy, true);
    d.stagger();
    expect(d.hurtbox).not.toBeNull();
    expect(d.takeHit(playerHit(), 1)).toBe(1);
  });
});
