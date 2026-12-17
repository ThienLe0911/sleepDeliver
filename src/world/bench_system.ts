import type { EventBus } from '../autoload/event_bus';
import type { GameState } from '../autoload/game_state';
import type { SaveSystem } from '../autoload/save_system';
import type { BenchTuning } from '../data_types/bench_tuning';
import type { BenchSpot, Player } from '../player/player';
import type { ZoneStateMachine } from '../zones/zone_state_machine';

/**
 * Ghế đá (F5b): quyết định khi nào Lam ngồi được và áp hiệu ứng khi ngồi xuống (hồi, lưu, báo,
 * hồi quái, đặt điểm hồi sinh). Mô phỏng thuần.
 */
export class BenchSystem {
  constructor(
    private readonly benches: BenchSpot[],
    private readonly tuning: BenchTuning,
    private readonly player: Player,
    private readonly enemies: { aggro: boolean }[],
    private readonly resetTargets: () => void,
    private readonly state: GameState,
    private readonly saves: SaveSystem,
    private readonly bus: EventBus,
    private readonly zones?: ZoneStateMachine,
  ) {
    player.benchProvider = () => (this.enemies.some((e) => e.aggro) ? null : this.nearBench());
    player.onSat = (b) => this.onSat(b);
  }

  /** Ghế gần nhất trong tầm của Lam (không xét quái); null nếu không có. */
  nearBench(): BenchSpot | null {
    const p = this.player.body;
    let best: BenchSpot | null = null;
    let bestDx = Infinity;
    for (const b of this.benches) {
      const dx = Math.abs(p.x - b.x);
      const dy = Math.abs(p.y - b.y);
      if (dx > this.tuning.interactRangePx || dy > this.tuning.interactRangePx) continue;
      if (dx < bestDx) {
        best = b;
        bestDx = dx;
      }
    }
    return best;
  }

  private onSat(b: BenchSpot): void {
    const p = this.player;
    p.health?.restoreFull(0);
    p.oil?.restoreFull();
    p.setRespawn(b.x, b.y);
    this.state.lastBenchId = b.id;
    this.state.player = {
      health: p.health?.current ?? 0,
      lampOil: p.oil?.current ?? 0,
    };
    if (this.zones) this.state.zones = this.zones.export();
    this.saves.save(this.state.export());
    this.resetTargets();
    this.bus.emit('benchSat', b.id);
  }
}
