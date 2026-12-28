export interface CritterPose {
  x: number;
  facing: 1 | -1;
  moving: boolean;
}

const LEGS = 4;
const HOP_SHARE = 0.6;

/** Slime nhỏ trong rừng (F22 FR6): nhảy sang phải, nghỉ, nhảy về, nghỉ. Tất định theo thời gian. */
export function critterPose(
  homeX: number,
  rangePx: number,
  speedPxS: number,
  timeS: number,
): CritterPose {
  const legS = rangePx / speedPxS / HOP_SHARE;
  const cycle = (timeS / legS) % LEGS;
  const leg = Math.floor(cycle);
  const u = Math.min(1, (cycle - leg) / HOP_SHARE);
  const moving = u < 1;
  const right = leg === 0 || leg === LEGS - 1;
  const start = [0, 1, 0, -1][leg] ?? 0;
  const dir = right ? 1 : -1;
  return { x: homeX + (start + dir * u) * rangePx, facing: dir, moving };
}
