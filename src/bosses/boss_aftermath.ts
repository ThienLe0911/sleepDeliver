import type { EventBus } from '../autoload/event_bus';
import type { GameState } from '../autoload/game_state';
import type { ZoneData } from '../data_types/zone_data';
import type { ZoneStateMachine } from '../zones/zone_state_machine';

/**
 * Hệ quả khi boss thua (F7c FR2, kiến trúc §8): khu bắt đầu chuyển sang ngủ và Lam nhận kỹ
 * năng của khu (ADR 015). Chỉ nghe `bossDefeated`; không lưu (chỉ lưu khi ngồi ghế, Q7). Trả hàm gỡ.
 */
export function attachBossAftermath(
  bus: EventBus,
  zones: ZoneStateMachine,
  state: GameState,
  zone: Pick<ZoneData, 'zoneId' | 'ability'>,
): () => void {
  return bus.on('bossDefeated', () => {
    zones.beginTransition(zone.zoneId);
    state.abilities.add(zone.ability);
  });
}
