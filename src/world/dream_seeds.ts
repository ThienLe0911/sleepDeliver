import type { GameState } from '../autoload/game_state';
import type { Health } from '../combat/health';
import type { SeedData } from '../data_types/room_trail';
import type { TrailTuning } from '../data_types/trail_tuning';

const HALF = 0.5;

export interface SeedView {
  data: SeedData;
  collected: boolean;
}

/** Số tim tối đa sau khi nhặt `count` hạt mơ (F23 FR7). */
export function heartsFor(baseHearts: number, count: number, seedsPerHeart: number): number {
  return baseHearts + Math.floor(count / seedsPerHeart);
}

/** Hạt mơ của một phòng: chạm là nhặt; đủ `seedsPerHeart` hạt thì thêm một tim. Mô phỏng thuần. */
export class DreamSeeds {
  readonly seeds: SeedView[];
  /** `heart`: hạt này vừa đủ để thêm một tim. */
  onCollected: (seed: SeedData, heart: boolean) => void = () => {};

  /** Tim thêm từ áo rèn (F26). */
  bonusHearts: () => number = () => 0;

  constructor(
    placements: readonly SeedData[],
    private readonly tuning: TrailTuning,
    private readonly state: GameState,
    private readonly baseHearts: number,
    private readonly health: Health | null,
  ) {
    this.seeds = placements.map((data) => ({ data, collected: state.dreamSeeds.has(data.id) }));
    health?.setMax(this.maxHearts());
  }

  private maxHearts(): number {
    const base = this.baseHearts + this.bonusHearts();
    return heartsFor(base, this.state.dreamSeeds.size, this.tuning.seedsPerHeart);
  }

  /** Tính lại số tim sau khi đổi áo. */
  refreshHearts(): void {
    this.health?.setMax(this.maxHearts());
  }

  /** `body`: giữa chân Lam và chiều cao thân; đo từ giữa người. */
  step(body: { x: number; y: number; h: number }): void {
    for (const s of this.seeds) {
      if (s.collected) continue;
      const d = Math.hypot(body.x - s.data.x, body.y - body.h * HALF - s.data.y);
      if (d > this.tuning.seedRangePx) continue;
      s.collected = true;
      this.state.dreamSeeds.add(s.data.id);
      const heart = this.state.dreamSeeds.size % this.tuning.seedsPerHeart === 0;
      this.health?.setMax(this.maxHearts());
      this.onCollected(s.data, heart);
    }
  }
}
