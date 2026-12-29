import { describe, expect, it } from 'vitest';
import tuningJson from '../../../data/world/lantern_tuning.json';
import { EventBus } from '../../../src/autoload/event_bus';
import { newSwingId } from '../../../src/combat/attack_info';
import { CombatWorld } from '../../../src/combat/combat_world';
import { FeedbackDirector } from '../../../src/combat/feedback_director';
import { loadLanternTuning } from '../../../src/data_types/lantern_tuning';
import { Ailments } from '../../../src/enemies/ailments';
import { RotStagBehavior } from '../../../src/enemies/behaviors/rot_stag';
import { createEnemy } from '../../../src/enemies/enemy_registry';
import { COMBAT, DT, FLOOR_Y, rig, settle } from '../player/fixtures';

const HEAVY = {
  damage: 9,
  knockbackPxS: 0,
  hitStopS: 0,
  shakeStrength: 0,
  parryable: false,
  grantsOil: false,
  ownerId: 'lam',
  faction: 'player' as const,
};
const TUNING = loadLanternTuning(tuningJson, 'lantern_tuning.json');

/** Lam ở x = 1000, quái cách `gap`; `proof` là có Áo Bào Tử. */
function scene(kind: string, gap: number, proof = false, lift = 0) {
  const r = rig({ combat: true, x: 1000 });
  settle(r);
  const foe = createEnemy('e1', kind, 1000 + gap, FLOOR_Y - lift);
  const world = new CombatWorld(r.p, [foe], COMBAT, new FeedbackDirector(new EventBus()));
  world.warded = () => proof;
  const ail = new Ailments(TUNING, r.p, [foe]);
  ail.proof = () => proof;
  const until = (cond: () => boolean, max = 1200): number => {
    let n = 0;
    for (; n < max && !cond(); n++) {
      world.step(DT);
      ail.step(DT);
    }
    return n < max ? n : -1;
  };
  return {
    r,
    foe,
    world,
    ail,
    until,
    phase: () => (foe.behavior as unknown as { phaseName: string }).phaseName,
  };
}

describe('Nấm Ngáp (F30 FR4)', () => {
  it('F30-TC-04 Lam tới gần: hít vào báo trước rồi ngáp; đứng trong bào tử thì chạy chậm, không mất tim', () => {
    const s = scene('yawn_cap', 200);
    expect(s.until(() => s.phase() === 'inhale')).toBeGreaterThanOrEqual(0);
    const warn = s.until(() => s.phase() === 'yawn');
    expect(warn * DT).toBeGreaterThan(0.8);
    expect(s.r.p.paceFactor).toBe(1);
    expect(s.until(() => s.r.p.paceFactor < 1)).toBeGreaterThanOrEqual(0);
    expect(s.r.p.paceFactor).toBe(TUNING.drowsyPace);
    expect(s.until(() => s.phase() === 'recover')).toBeGreaterThan(0);
    expect(s.until(() => s.r.p.paceFactor === 1)).toBeGreaterThan(0);
    expect(s.r.p.health!.current).toBe(COMBAT.maxHealth);
  });

  it('F30-TC-04 ở xa thì nó ngủ gật; có Áo Bào Tử thì không buồn ngủ', () => {
    const far = scene('yawn_cap', 900);
    expect(far.until(() => far.phase() !== 'nod', 300)).toBe(-1);
    const s = scene('yawn_cap', 200, true);
    s.until(() => s.phase() === 'yawn');
    expect(s.until(() => s.r.p.paceFactor < 1, 200)).toBe(-1);
  });
});

describe('Hươu Gỗ Mục (F30 FR5)', () => {
  it('F30-TC-04 cào đất báo hiệu, húc trúng mất 1 tim, rồi đứng thở', () => {
    const s = scene('rot_stag', 500);
    expect(s.until(() => s.phase() === 'paw')).toBeGreaterThanOrEqual(0);
    const warn = s.until(() => s.phase() === 'charge');
    expect(warn * DT).toBeGreaterThan(0.7);
    expect(s.r.p.health!.current).toBe(COMBAT.maxHealth);
    s.until(() => s.phase() === 'pant');
    expect(s.r.p.health!.current).toBe(COMBAT.maxHealth - 1);
  });

  it('F30-TC-04 đỡ đúng nhịp thì nó choáng, Lam không mất tim', () => {
    const s = scene('rot_stag', 500);
    s.r.p.facing = 1;
    s.until(() => s.phase() === 'charge' && s.foe.body.x - s.r.p.body.x < 230);
    s.r.press('KeyK');
    expect(s.until(() => s.foe.staggerLeftS > 0, 60)).toBeGreaterThanOrEqual(0);
    expect(s.phase()).toBe('pant');
    expect(s.r.p.health!.current).toBe(COMBAT.maxHealth);
  });

  it('F30-TC-04 không lao khỏi mép đất', () => {
    const s = scene('rot_stag', 500);
    s.foe.ground = { min: 1250, max: 1700 };
    expect(s.foe.behavior).toBeInstanceOf(RotStagBehavior);
    s.until(() => s.foe.body.x < 1250 || s.foe.body.x > 1700, 900);
    expect(s.foe.body.x).toBeGreaterThanOrEqual(1250);
    expect(s.foe.body.x).toBeLessThanOrEqual(1700);
  });
});

describe('Đom Đóm Ăn Sáng (F30 FR6)', () => {
  it('F30-TC-04 bám vào đèn hút dầu; vung đèn thì văng ra; ngủ thì trả dầu', () => {
    const s = scene('oil_moth', 300, false, 200);
    s.r.p.oil!.gain(COMBAT.lantern.maxOil);
    const full = s.r.p.oil!.current;
    expect(s.until(() => s.phase() === 'cling')).toBeGreaterThan(0);
    s.until(() => false, 60);
    const drained = s.r.p.oil!.current;
    expect(drained).toBeLessThan(full);
    expect(s.r.p.health!.current).toBe(COMBAT.maxHealth);
    s.r.press('KeyJ');
    expect(s.until(() => s.phase() === 'flung', 60)).toBeGreaterThanOrEqual(0);
    s.r.release('KeyJ');
    let back = 0;
    s.ail.onOilReturned = () => (back += 1);
    s.foe.takeHit({ ...HEAVY, swingId: newSwingId() }, 1);
    s.until(() => false, 5);
    expect(back).toBe(1);
    expect(s.r.p.oil!.current).toBeGreaterThan(drained);
  });

  it('F30-TC-04 có Áo Bào Tử thì không bị bám', () => {
    const s = scene('oil_moth', 300, true, 200);
    expect(s.until(() => s.phase() === 'cling', 600)).toBe(-1);
  });
});
