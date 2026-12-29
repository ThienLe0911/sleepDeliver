import type { HookData } from '../data_types/room_trail';
import type { VineTuning } from '../data_types/vine_tuning';

const HALF = 0.5;

/** Nụ dây leo hợp nhất để móc (F32 BR1): gần nhất trong tầm, nụ sau lưng bị coi là xa hơn. */
export function nearestHook(
  hooks: readonly HookData[],
  lam: { x: number; y: number; h: number },
  facing: 1 | -1,
  t: VineTuning,
  except: string | null = null,
): HookData | null {
  let best: HookData | null = null;
  let bestScore = Infinity;
  for (const h of hooks) {
    if (h.id === except) continue;
    const dx = h.x - lam.x;
    const d = Math.hypot(dx, h.y - (lam.y - lam.h * HALF));
    if (d > t.rangePx || d < t.minRangePx) continue;
    const score = d + (dx * facing < 0 ? t.behindPenaltyPx : 0);
    if (score < bestScore) {
      best = h;
      bestScore = score;
    }
  }
  return best;
}
