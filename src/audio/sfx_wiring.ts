import type { EventBus } from '../autoload/event_bus';
import type { SfxPlayer } from './sfx_player';

/** Nối sự kiện toàn cục sẵn có vào tiếng hiệu ứng (F12 FR5); không thêm sự kiện mới (ADR 009). */
export function wireSfxToEventBus(bus: EventBus, sfx: SfxPlayer): void {
  bus.on('parrySucceeded', () => sfx.play('parry'));
  bus.on('letterCollected', () => sfx.play('letterPickup'));
  bus.on('benchSat', () => sfx.play('benchSit'));
  bus.on('bossDefeated', () => sfx.play('bossDefeated'));
  bus.on('playerDied', () => sfx.play('lamDied'));
}
