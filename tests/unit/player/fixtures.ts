import { ActionInput } from '../../../src/core/input/actions';
import { SolidWorld, type Rect } from '../../../src/core/physics/solid_world';
import { Player } from '../../../src/player/player';
import type { PlayerTuning } from '../../../src/data_types/player_tuning';
import { validateInputMap } from '../../../src/data_types/input_map';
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
  } = {},
): Rig {
  const input = new ActionInput(validateInputMap(inputMap));
  const world = new SolidWorld(opts.solids ?? [FLOOR]);
  const p = new Player({ ...TUNING, ...opts.tuning }, input, world, {
    x: opts.x ?? 0,
    y: opts.y ?? FLOOR_Y,
  });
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
