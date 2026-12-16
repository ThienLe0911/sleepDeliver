# Tasks F4c — Bầy Vé Lạc

- Trạng thái: **Đã duyệt** (Claude). Test đỏ → code → xanh → lint → chạy lại toàn bộ test.
- Blast radius: file mới `src/enemies/behaviors/ticket_swarm.ts`, `data/enemies/ticket_swarm.json`; sửa `behavior_registry.ts`, `enemy_registry.ts`, `main_scene.ts`, hai phòng thử.

## T1. `ticket_swarm.json`, `validateSwarmParams`, `ticketOffsets` ✅
## T2. `TicketSwarmBehavior`: seek, warn, pulse, cooldown, choáng ✅
## T3. Tích hợp `CombatWorld`, registry, phòng thử, BR2 ✅
## T4. `MainScene` vẽ vé, e2e, glossary ✅ (trừ kiểm tay F4C-TC-30)
