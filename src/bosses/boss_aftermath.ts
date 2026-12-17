import type { EventBus } from '../autoload/event_bus';
import type { GameState } from '../autoload/game_state';
import { MIST_STEP_ABILITY } from '../data_types/mist_step_tuning';
import type { ZoneStateMachine } from '../zones/zone_state_machine';

/**
 * Hệ quả khi boss thua (F7c FR2, kiến trúc §8): khu bắt đầu chuyển sang ngủ và Lam được Bước
 * Sương. Chỉ nghe `bossDefeated`; không lưu (chỉ lưu khi ngồi ghế, Q7). Trả hàm gỡ.
 */
export function attachBossAftermath(
  bus: EventBus,
  zones: ZoneStateMachine,
  state: GameState,
  zoneId: string,
): () => void {
  return bus.on('bossDefeated', () => {
    zones.beginTransition(zoneId);
    state.abilities.add(MIST_STEP_ABILITY);
  });
}
