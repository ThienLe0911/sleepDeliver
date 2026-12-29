import { ActionInput } from '../../../src/core/input/actions';
import { SolidWorld, type Rect } from '../../../src/core/physics/solid_world';
import { Player } from '../../../src/player/player';
import type { PlayerTuning } from '../../../src/data_types/player_tuning';
import type { CombatTuning } from '../../../src/data_types/combat_tuning';
import type { DoubleJumpTuning } from '../../../src/data_types/double_jump_tuning';
import type { MistStepTuning } from '../../../src/data_types/mist_step_tuning';
import type { BenchTuning } from '../../../src/data_types/bench_tuning';
import { validateInputMap } from '../../../src/data_types/input_map';
import { loadVineTuning, type VineTuning } from '../../../src/data_types/vine_tuning';
import vineJson from '../../../data/player/vine_tuning.json';
import inputMap from '../../../data/input_map.json';

export const DT = 1 / 60;

/** Tuning cố định cho test, độc lập với data/ (để chỉnh cảm giác không làm vỡ test). */
export const TUNING: PlayerTuning = {
  runSpeedPxS: 400,
  groundAccelTimeS: 0.1,
  groundDecelTimeS: 0.08,
  airControlFactor: 0.8,
  jumpApexHeightPx: 260,
  jumpTimeToApexS: 0.4,
  jumpCutFactor: 0.45,
  jumpMinHoldS: 0.06,
  fallGravityMultiplier: 1.5,
  maxFallSpeedPxS: 1100,
  coyoteTimeS: 0.1,
  jumpBufferS: 0.12,
  bodyWidthPx: 64,
  bodyHeightPx: 160,
};

/** Tuning combat cố định cho test: mỗi đòn startup 0,1 s, active 0,1 s, recovery 0,2 s. */
export const COMBAT: CombatTuning = {
  maxHealth: 5,
  invulnerableAfterHitS: 1.0,
  hurtStunS: 0.3,
  hurtKnockbackXPxS: 320,
  hurtKnockbackYPxS: 200,
  deathDurationS: 1.2,
  attackBufferS: 0.2,
  shakeDurationS: 0.18,
  gentleNightDamageFactor: 0.5,
  lantern: {
    maxOil: 100,
    castCost: 30,
    oilGainPerHit: 10,
    startupS: 0.1,
    activeS: 0.1,
    recoveryS: 0.3,
    damage: 2,
    reachPx: 300,
    heightPx: 140,
    bottomOffsetPx: 10,
    knockbackPxS: 250,
    hitStopS: 0.08,
    shakeStrength: 5,
  },
  guard: {
    parryWindowS: 0.15,
    guardCooldownS: 0.25,
    parrySuccessS: 0.25,
    guardDamageFactor: 0.5,
    guardKnockbackPxS: 90,
    guardInvulnerableS: 0.4,
    parryHitStopS: 0.1,
    parryShakeStrength: 4,
  },
  attacks: [1, 1, 2].map((damage, i) => ({
    startupS: 0.1,
    activeS: 0.1,
    recoveryS: 0.2,
    damage,
    reachPx: 120 + i * 10,
    heightPx: 110,
    bottomOffsetPx: 20,
    stepPxS: 200,
    knockbackPxS: 100 + i * 50,
    hitStopS: 0.05,
    shakeStrength: 3,
  })) as CombatTuning['attacks'],
  dummy: {
    maxHealth: 8,
    staggerS: 1.2,
    resetAfterS: 2.5,
    bodyWidthPx: 70,
    bodyHeightPx: 150,
    flashS: 0.12,
    attack: {
      intervalS: 3.0,
      telegraphS: 0.6,
      activeS: 0.2,
      damage: 1,
      reachPx: 140,
      heightPx: 120,
      bottomOffsetPx: 10,
      knockbackPxS: 200,
      hitStopS: 0.07,
      shakeStrength: 5,
    },
  },
};

/** Bước Sương cố định cho test: lướt 400 px trong 0,2 s, hồi 0,5 s, 1 lần trên không. */
export const MIST: MistStepTuning = {
  distancePx: 400,
  durationS: 0.2,
  cooldownS: 0.5,
  airUsesPerJump: 1,
};

/** Cánh Đom Đóm cố định cho test. */
export const WINGS: DoubleJumpTuning = { apexHeightPx: 200, airUsesPerJump: 1, landingGracePx: 50 };

/** Dây Leo Đom Đóm cố định cho test. */
export const VINE: VineTuning = loadVineTuning(vineJson);

/** Tuning ghế đá cố định cho test: ngủ gật sau 2 s, khóa đứng dậy 0,5 s. */
export const BENCH: BenchTuning = {
  interactRangePx: 120,
  dozeAfterS: 2,
  sitZoom: 0.7,
  standUpLockS: 0.5,
  lapOffsetX: 20,
  lapOffsetY: -60,
};

export const FLOOR_Y = 1000;
const WIDE = 100000;
export const FLOOR: Rect = { x: -WIDE, y: FLOOR_Y, w: 2 * WIDE, h: 500 };

export interface Rig {
  p: Player;
  input: ActionInput;
  step(n?: number): void;
  hold(key: string): void;
  release(key: string): void;
  /** Bấm một tick (justPressed) rồi giữ phím cho tới khi release. */
  press(key: string): void;
}

export function rig(
  opts: {
    tuning?: Partial<PlayerTuning>;
    solids?: Rect[];
    x?: number;
    y?: number;
    combat?: Partial<CombatTuning> | true;
    bench?: true;
    mist?: true;
    wings?: true;
    vine?: true;
    abilities?: string[];
  } = {},
): Rig {
  const input = new ActionInput(validateInputMap(inputMap));
  const world = new SolidWorld(opts.solids ?? [FLOOR]);
  const combat =
    opts.combat === undefined
      ? undefined
      : { ...COMBAT, ...(opts.combat === true ? {} : opts.combat) };
  const p = new Player(
    { ...TUNING, ...opts.tuning },
    input,
    world,
    { x: opts.x ?? 0, y: opts.y ?? FLOOR_Y },
    combat,
    opts.bench ? BENCH : undefined,
    opts.mist ? MIST : undefined,
    opts.wings ? WINGS : undefined,
    opts.vine ? VINE : undefined,
  );
  if (opts.abilities) p.abilityProvider = (id) => opts.abilities!.includes(id);
  const r: Rig = {
    p,
    input,
    step(n = 1) {
      for (let i = 0; i < n; i++) p.step(DT);
    },
    hold: (k) => input.setKey(k, true),
    release: (k) => input.setKey(k, false),
    press: (k) => input.setKey(k, true),
  };
  return r;
}

/** Cho Lam đứng ổn định trên sàn. */
export function settle(r: Rig): void {
  r.step(3);
}
