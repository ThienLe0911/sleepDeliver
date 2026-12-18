import type { MistStepTuning } from '../data_types/mist_step_tuning';
import type { PlayerTuning } from '../data_types/player_tuning';
import type { RoomData } from '../data_types/room';

/** Tầm nhảy suy từ thông số người chơi (F10b FR2). Tính gần đúng, dùng với biên an toàn. */
export interface ReachParams {
  /** Quãng ngang tối đa của một cú nhảy trên đất bằng. */
  jumpDistancePx: number;
  /** Độ cao tối đa của một cú nhảy. */
  jumpHeightPx: number;
  /** Quãng Bước Sương cộng thêm giữa không trung. */
  dashDistancePx: number;
}

const HALF = 2;

export function deriveReach(player: PlayerTuning, mist: MistStepTuning): ReachParams {
  const h = player.jumpApexHeightPx;
  const up = player.jumpTimeToApexS;
  const gravity = (HALF * h) / (up * up);
  const fall = Math.sqrt((HALF * h) / (gravity * player.fallGravityMultiplier));
  return {
    jumpDistancePx: player.runSpeedPxS * (up + fall),
    jumpHeightPx: h,
    dashDistancePx: mist.distancePx,
  };
}

interface Surface {
  x0: number;
  x1: number;
  top: number;
}

const EPS = 1;

function surfaces(room: RoomData): Surface[] {
  return room.solids.map((s) => ({ x0: s.x, x1: s.x + s.w, top: s.y }));
}

function standingOn(list: Surface[], p: { x: number; y: number }): number {
  return list.findIndex((s) => p.x >= s.x0 && p.x <= s.x1 && Math.abs(s.top - p.y) <= EPS);
}

/**
 * Bề mặt Lam tới được từ điểm `from`: nhảy tới bệ có khe ngang ≤ tầm nhảy và chênh cao lên ≤ độ cao
 * nhảy (đều trừ biên `margin`); `withMist` cộng thêm quãng Bước Sương vào khe ngang.
 */
export function reachableSurfaces(
  room: RoomData,
  from: { x: number; y: number },
  reach: ReachParams,
  margin: number,
  withMist: boolean,
): Set<number> {
  const list = surfaces(room);
  const start = standingOn(list, from);
  const seen = new Set<number>();
  if (start < 0) return seen;
  const keep = 1 - margin;
  const maxGap = (reach.jumpDistancePx + (withMist ? reach.dashDistancePx : 0)) * keep;
  const maxRise = reach.jumpHeightPx * keep;
  const queue = [start];
  while (queue.length > 0) {
    const i = queue.pop()!;
    if (seen.has(i)) continue;
    seen.add(i);
    const a = list[i]!;
    list.forEach((b, j) => {
      if (seen.has(j)) return;
      const gap = Math.max(0, b.x0 - a.x1, a.x0 - b.x1);
      if (gap <= maxGap && a.top - b.top <= maxRise) queue.push(j);
    });
  }
  return seen;
}

/** Lam đứng ở `from` có tới được điểm đứng `to` không. */
export function canReach(
  room: RoomData,
  from: { x: number; y: number },
  to: { x: number; y: number },
  reach: ReachParams,
  margin: number,
  withMist: boolean,
): boolean {
  const target = standingOn(surfaces(room), to);
  if (target < 0) return false;
  return reachableSurfaces(room, from, reach, margin, withMist).has(target);
}
