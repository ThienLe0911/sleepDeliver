import { describe, expect, it } from 'vitest';
import tuningJson from '../../../data/combat/combat_tuning.json';
import {
  loadCombatTuning,
  validateCombatTuning,
  type CombatTuning,
} from '../../../src/data_types/combat_tuning';

const real = loadCombatTuning(tuningJson);

const withAttack = (i: number, patch: object): CombatTuning => ({
  ...real,
  attacks: real.attacks.map((a, k) =>
    k === i ? { ...a, ...patch } : a,
  ) as CombatTuning['attacks'],
});

describe('CombatTuning lantern', () => {
  it('F3C-TC-02 data thật có lantern và gentleNightDamageFactor hợp lệ', () => {
    expect(real.lantern.castCost).toBeGreaterThan(0);
    expect(real.lantern.castCost).toBeLessThanOrEqual(real.lantern.maxOil);
    expect(real.gentleNightDamageFactor).toBeGreaterThan(0);
    expect(real.gentleNightDamageFactor).toBeLessThanOrEqual(1);
  });

  const bad2: [string, CombatTuning][] = [
    ['castCost', { ...real, lantern: { ...real.lantern, castCost: 0 } }],
    ['castCost', { ...real, lantern: { ...real.lantern, castCost: 999 } }],
    ['maxOil', { ...real, lantern: { ...real.lantern, maxOil: 0 } }],
    ['oilGainPerHit', { ...real, lantern: { ...real.lantern, oilGainPerHit: -1 } }],
    ['activeS', { ...real, lantern: { ...real.lantern, activeS: 0 } }],
    ['hitStopS', { ...real, lantern: { ...real.lantern, hitStopS: 0.3 } }],
    ['gentleNightDamageFactor', { ...real, gentleNightDamageFactor: 0 }],
    ['gentleNightDamageFactor', { ...real, gentleNightDamageFactor: 1.2 }],
  ];
  it.each(bad2)('F3C-TC-02 %s sai bị báo', (name, t) => {
    expect(validateCombatTuning(t).join(' ')).toContain(name);
  });

  it('F3C-TC-02 thiếu lantern bị từ chối kèm tên trường', () => {
    const { lantern: _l, ...rest } = tuningJson as Record<string, unknown>;
    expect(() => loadCombatTuning(rest)).toThrow(/lantern/);
  });
});

describe('CombatTuning guard', () => {
  it('F3B-TC-01 data thật có guard và staggerS hợp lệ; thiếu guard bị từ chối kèm tên trường', () => {
    expect(real.guard.parryWindowS).toBeGreaterThan(0);
    expect(real.dummy.staggerS).toBeGreaterThan(0);
    const { guard: _g, ...noGuard } = tuningJson as Record<string, unknown>;
    expect(() => loadCombatTuning(noGuard)).toThrow(/guard/);
  });
});

describe('CombatTuning', () => {
  it('F3A-TC-01 data thật nạp được và hợp lệ', () => {
    expect(validateCombatTuning(real)).toEqual([]);
    expect(real.attacks).toHaveLength(3);
  });

  const bad: [string, CombatTuning][] = [
    ['maxHealth', { ...real, maxHealth: 0 }],
    ['maxHealth', { ...real, maxHealth: 2.5 }],
    ['invulnerableAfterHitS', { ...real, invulnerableAfterHitS: -0.1 }],
    ['hurtStunS', { ...real, hurtStunS: -1 }],
    ['deathDurationS', { ...real, deathDurationS: -1 }],
    ['attackBufferS', { ...real, attackBufferS: -0.01 }],
    ['shakeDurationS', { ...real, shakeDurationS: -1 }],
    ['hurtKnockbackXPxS', { ...real, hurtKnockbackXPxS: -5 }],
    ['parryWindowS', { ...real, guard: { ...real.guard, parryWindowS: 0 } }],
    ['guardDamageFactor', { ...real, guard: { ...real.guard, guardDamageFactor: 1.5 } }],
    ['parryHitStopS', { ...real, guard: { ...real.guard, parryHitStopS: 0.3 } }],
    ['staggerS', { ...real, dummy: { ...real.dummy, staggerS: -1 } }],
    ['attacks', { ...real, attacks: real.attacks.slice(0, 2) as CombatTuning['attacks'] }],
    ['damage', withAttack(1, { damage: 0 })],
    ['reachPx', withAttack(0, { reachPx: 0 })],
    ['heightPx', withAttack(2, { heightPx: 0 })],
    ['startupS', withAttack(0, { startupS: -0.1 })],
    ['activeS', withAttack(0, { activeS: 0 })],
    ['hitStopS', withAttack(0, { hitStopS: 0.3 })],
    ['hitStopS', withAttack(0, { hitStopS: -0.1 })],
    ['shakeStrength', withAttack(1, { shakeStrength: -1 })],
    ['knockbackPxS', withAttack(1, { knockbackPxS: -1 })],
    ['dummy.maxHealth', { ...real, dummy: { ...real.dummy, maxHealth: 0 } }],
    ['dummy.bodyWidthPx', { ...real, dummy: { ...real.dummy, bodyWidthPx: 0 } }],
    [
      'dummy.attack.intervalS',
      {
        ...real,
        dummy: {
          ...real.dummy,
          attack: {
            ...real.dummy.attack,
            intervalS: real.dummy.attack.telegraphS + real.dummy.attack.activeS,
          },
        },
      },
    ],
    [
      'dummy.attack.hitStopS',
      {
        ...real,
        dummy: { ...real.dummy, attack: { ...real.dummy.attack, hitStopS: 0.5 } },
      },
    ],
    [
      'dummy.attack.shakeStrength',
      {
        ...real,
        dummy: { ...real.dummy, attack: { ...real.dummy.attack, shakeStrength: -1 } },
      },
    ],
  ];
  for (const [name, t] of bad) {
    it(`F3A-TC-02 sai ${name} báo lỗi nêu tên trường`, () => {
      const errors = validateCombatTuning(t);
      expect(errors.some((e) => e.includes(name))).toBe(true);
    });
  }

  it('loadCombatTuning ném lỗi nêu tên file và trường thiếu', () => {
    const { maxHealth: _omit, ...rest } = real;
    expect(() => loadCombatTuning(rest, 'x.json')).toThrow(/x\.json: \$\.maxHealth thiếu/);
  });
  it('loadCombatTuning báo thiếu trường trong đòn', () => {
    const attacks = real.attacks.map((a) => ({ ...a }));
    delete (attacks[1] as Partial<(typeof attacks)[0]>).damage;
    expect(() => loadCombatTuning({ ...real, attacks }, 'x.json')).toThrow(
      /\$\.attacks\[1\]\.damage thiếu/,
    );
  });
});
