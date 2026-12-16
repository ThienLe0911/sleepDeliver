# Tasks F4b — Quạ Ô Rách

- Trạng thái: **Đã duyệt** (Claude). Test đỏ → code → xanh → lint → chạy lại toàn bộ test.
- Blast radius: file mới `src/enemies/{flock.ts,behaviors/crow.ts}`, `data/enemies/crow.json`; sửa `behavior_registry.ts`, `enemy_registry.ts`, `enemy.ts` (hook), `src/data_types/room.ts` (`flock`), `main_scene.ts`, hai phòng thử, `touch`/e2e không đổi.

## T1. `Flock` + `crow.json` + `validateCrowParams` ✅
## T2. `CrowBehavior`: hover, telegraph, dive, retreat, token, choáng ✅
## T3. Tích hợp `CombatWorld` (đánh/đỡ/parry), registry, room `flock` ✅
## T4. `MainScene`, phòng thử, e2e, glossary ✅ (trừ kiểm tay F4B-TC-30)
