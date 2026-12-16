import { asArray, asNumber, asObject, field } from '../core/data/validate';

export interface AttackTuning {
  startupS: number;
  activeS: number;
  recoveryS: number;
  damage: number;
  reachPx: number;
  heightPx: number;
  bottomOffsetPx: number;
  stepPxS: number;
  knockbackPxS: number;
  hitStopS: number;
  shakeStrength: number;
}

export interface DummyAttackTuning {
  intervalS: number;
  telegraphS: number;
  activeS: number;
  damage: number;
  reachPx: number;
  heightPx: number;
  bottomOffsetPx: number;
  knockbackPxS: number;
  hitStopS: number;
  shakeStrength: number;
}

export interface LanternTuning {
  maxOil: number;
  castCost: number;
  oilGainPerHit: number;
  startupS: number;
  activeS: number;
  recoveryS: number;
  damage: number;
  reachPx: number;
  heightPx: number;
  bottomOffsetPx: number;
  knockbackPxS: number;
  hitStopS: number;
  shakeStrength: number;
}

export interface GuardTuning {
  /** Cửa sổ parry, tính từ lúc vào `guard`. */
  parryWindowS: number;
  /** Phải đợi sau khi thoát `guard` mới vào lại được (chống bấm dồn). */
  guardCooldownS: number;
  parrySuccessS: number;
  /** Hệ số sát thương khi đỡ ngoài cửa sổ parry. */
  guardDamageFactor: number;
  guardKnockbackPxS: number;
  guardInvulnerableS: number;
  parryHitStopS: number;
  parryShakeStrength: number;
}

export interface DummyTuning {
  maxHealth: number;
  /** Thời gian choáng khi bị parry. */
  staggerS: number;
  resetAfterS: number;
  bodyWidthPx: number;
  bodyHeightPx: number;
  flashS: number;
  attack: DummyAttackTuning;
}

export interface CombatTuning {
  maxHealth: number;
  invulnerableAfterHitS: number;
  hurtStunS: number;
  hurtKnockbackXPxS: number;
  hurtKnockbackYPxS: number;
  deathDurationS: number;
  attackBufferS: number;
  shakeDurationS: number;
  guard: GuardTuning;
  lantern: LanternTuning;
  /** Hệ số sát thương nhận vào khi bật Đêm Nhẹ (GDD > Độ khó Đêm Nhẹ). */
  gentleNightDamageFactor: number;
  /** Đúng ba đòn của combo ô giấy. */
  attacks: [AttackTuning, AttackTuning, AttackTuning];
  dummy: DummyTuning;
}

export const COMBO_LENGTH = 3;
/** Hit-stop dài hơn thế này làm game treo cảm giác (BR6). */
export const MAX_HIT_STOP_S = 0.25;

const ROOT_FIELDS = [
  'maxHealth',
  'invulnerableAfterHitS',
  'hurtStunS',
  'hurtKnockbackXPxS',
  'hurtKnockbackYPxS',
  'deathDurationS',
  'attackBufferS',
  'shakeDurationS',
  'gentleNightDamageFactor',
] as const;
const ATTACK_FIELDS = [
  'startupS',
  'activeS',
  'recoveryS',
  'damage',
  'reachPx',
  'heightPx',
  'bottomOffsetPx',
  'stepPxS',
  'knockbackPxS',
  'hitStopS',
  'shakeStrength',
] as const;
const DUMMY_FIELDS = [
  'maxHealth',
  'staggerS',
  'resetAfterS',
  'bodyWidthPx',
  'bodyHeightPx',
  'flashS',
] as const;
const DUMMY_ATTACK_FIELDS = [
  'intervalS',
  'telegraphS',
  'activeS',
  'damage',
  'reachPx',
  'heightPx',
  'bottomOffsetPx',
  'knockbackPxS',
  'hitStopS',
  'shakeStrength',
] as const;

const LANTERN_FIELDS = [
  'maxOil',
  'castCost',
  'oilGainPerHit',
  'startupS',
  'activeS',
  'recoveryS',
  'damage',
  'reachPx',
  'heightPx',
  'bottomOffsetPx',
  'knockbackPxS',
  'hitStopS',
  'shakeStrength',
] as const;
const GUARD_FIELDS = [
  'parryWindowS',
  'guardCooldownS',
  'parrySuccessS',
  'guardDamageFactor',
  'guardKnockbackPxS',
  'guardInvulnerableS',
  'parryHitStopS',
  'parryShakeStrength',
] as const;

const isPositiveInt = (n: number): boolean => Number.isInteger(n) && n > 0;

/** Trả danh sách lỗi (BR6), mỗi lỗi nêu tên trường. Rỗng nghĩa là hợp lệ. */
export function validateCombatTuning(t: CombatTuning): string[] {
  const errors: string[] = [];
  if (!isPositiveInt(t.maxHealth)) errors.push('maxHealth phải là số nguyên > 0');
  for (const k of [
    'invulnerableAfterHitS',
    'hurtStunS',
    'deathDurationS',
    'attackBufferS',
    'shakeDurationS',
    'hurtKnockbackXPxS',
    'hurtKnockbackYPxS',
  ] as const) {
    if (!(t[k] >= 0)) errors.push(`${k} phải >= 0`);
  }
  if (t.attacks.length !== COMBO_LENGTH) {
    errors.push(`attacks phải có đúng ${COMBO_LENGTH} đòn`);
  }
  t.attacks.forEach((a, i) => {
    const p = `attacks[${i}]`;
    for (const k of [
      'startupS',
      'recoveryS',
      'stepPxS',
      'knockbackPxS',
      'shakeStrength',
    ] as const) {
      if (!(a[k] >= 0)) errors.push(`${p}.${k} phải >= 0`);
    }
    for (const k of ['activeS', 'damage', 'reachPx', 'heightPx'] as const) {
      if (!(a[k] > 0)) errors.push(`${p}.${k} phải > 0`);
    }
    if (!(a.bottomOffsetPx >= 0)) errors.push(`${p}.bottomOffsetPx phải >= 0`);
    if (!(a.hitStopS >= 0 && a.hitStopS <= MAX_HIT_STOP_S)) {
      errors.push(`${p}.hitStopS phải trong [0, ${MAX_HIT_STOP_S}]`);
    }
  });
  if (!(t.gentleNightDamageFactor > 0 && t.gentleNightDamageFactor <= 1)) {
    errors.push('gentleNightDamageFactor phải trong (0, 1]');
  }
  const l = t.lantern;
  for (const k of ['maxOil', 'castCost', 'activeS', 'damage', 'reachPx', 'heightPx'] as const) {
    if (!(l[k] > 0)) errors.push(`lantern.${k} phải > 0`);
  }
  for (const k of [
    'oilGainPerHit',
    'startupS',
    'recoveryS',
    'bottomOffsetPx',
    'knockbackPxS',
    'shakeStrength',
  ] as const) {
    if (!(l[k] >= 0)) errors.push(`lantern.${k} phải >= 0`);
  }
  if (l.castCost > l.maxOil) errors.push('lantern.castCost phải <= maxOil');
  if (!(l.hitStopS >= 0 && l.hitStopS <= MAX_HIT_STOP_S)) {
    errors.push(`lantern.hitStopS phải trong [0, ${MAX_HIT_STOP_S}]`);
  }
  const g = t.guard;
  if (!(g.parryWindowS > 0)) errors.push('guard.parryWindowS phải > 0');
  for (const k of [
    'guardCooldownS',
    'parrySuccessS',
    'guardKnockbackPxS',
    'guardInvulnerableS',
    'parryShakeStrength',
  ] as const) {
    if (!(g[k] >= 0)) errors.push(`guard.${k} phải >= 0`);
  }
  if (!(g.guardDamageFactor >= 0 && g.guardDamageFactor <= 1)) {
    errors.push('guard.guardDamageFactor phải trong [0, 1]');
  }
  if (!(g.parryHitStopS >= 0 && g.parryHitStopS <= MAX_HIT_STOP_S)) {
    errors.push(`guard.parryHitStopS phải trong [0, ${MAX_HIT_STOP_S}]`);
  }
  const d = t.dummy;
  if (!(d.staggerS >= 0)) errors.push('dummy.staggerS phải >= 0');
  if (!isPositiveInt(d.maxHealth)) errors.push('dummy.maxHealth phải là số nguyên > 0');
  for (const k of ['bodyWidthPx', 'bodyHeightPx'] as const) {
    if (!(d[k] > 0)) errors.push(`dummy.${k} phải > 0`);
  }
  for (const k of ['resetAfterS', 'flashS'] as const) {
    if (!(d[k] >= 0)) errors.push(`dummy.${k} phải >= 0`);
  }
  const da = d.attack;
  for (const k of ['telegraphS', 'bottomOffsetPx', 'knockbackPxS', 'shakeStrength'] as const) {
    if (!(da[k] >= 0)) errors.push(`dummy.attack.${k} phải >= 0`);
  }
  if (!(da.hitStopS >= 0 && da.hitStopS <= MAX_HIT_STOP_S)) {
    errors.push(`dummy.attack.hitStopS phải trong [0, ${MAX_HIT_STOP_S}]`);
  }
  for (const k of ['activeS', 'damage', 'reachPx', 'heightPx'] as const) {
    if (!(da[k] > 0)) errors.push(`dummy.attack.${k} phải > 0`);
  }
  if (!(da.intervalS > da.telegraphS + da.activeS)) {
    errors.push('dummy.attack.intervalS phải > telegraphS + activeS');
  }
  return errors;
}

function readNumbers<K extends string>(
  obj: Record<string, unknown>,
  keys: readonly K[],
  file: string,
  path: string,
): Record<K, number> {
  const out = {} as Record<K, number>;
  for (const k of keys) out[k] = asNumber(field(obj, k, file, path), file, `${path}.${k}`);
  return out;
}

export function loadCombatTuning(raw: unknown, file = 'combat_tuning.json'): CombatTuning {
  const o = asObject(raw, file, '$');
  const root = readNumbers(o, ROOT_FIELDS, file, '$');
  const attacks = asArray(field(o, 'attacks', file, '$'), file, '$.attacks').map((a, i) =>
    readNumbers(asObject(a, file, `$.attacks[${i}]`), ATTACK_FIELDS, file, `$.attacks[${i}]`),
  );
  const dummyRaw = asObject(field(o, 'dummy', file, '$'), file, '$.dummy');
  const dummy = readNumbers(dummyRaw, DUMMY_FIELDS, file, '$.dummy');
  const attack = readNumbers(
    asObject(field(dummyRaw, 'attack', file, '$.dummy'), file, '$.dummy.attack'),
    DUMMY_ATTACK_FIELDS,
    file,
    '$.dummy.attack',
  );
  const guard = readNumbers(
    asObject(field(o, 'guard', file, '$'), file, '$.guard'),
    GUARD_FIELDS,
    file,
    '$.guard',
  );
  const lantern = readNumbers(
    asObject(field(o, 'lantern', file, '$'), file, '$.lantern'),
    LANTERN_FIELDS,
    file,
    '$.lantern',
  );
  const tuning = {
    ...root,
    guard,
    lantern,
    attacks,
    dummy: { ...dummy, attack },
  } as unknown as CombatTuning;
  const errors = validateCombatTuning(tuning);
  if (errors.length > 0) throw new Error(`${file}: ${errors.join('; ')}`);
  return tuning;
}
