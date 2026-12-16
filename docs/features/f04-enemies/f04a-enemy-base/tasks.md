# Tasks F4a — Nền quái

- Trạng thái: **Đã duyệt** (Claude). Quy trình: test đỏ → code → xanh → lint → chạy lại toàn bộ test.
- Blast radius: file mới `src/data_types/enemy_data.ts`, `data/enemies/`, `src/combat/combat_target.ts`, `src/enemies/*`; sửa `src/combat/{combat_world,training_dummy}.ts`, `src/player/player.ts` (`onRespawned`), `src/player/states/dead.ts` (không đổi, `respawn` gọi callback), `src/data_types/room.ts`, `src/scenes/main_scene.ts`, `docs/glossary.md`, `architecture.md` §2. Test F0W–F3 phải xanh.

## T1. `EnemyData`, validator, `CombatTarget` ✅
## T2. `Enemy`: nhận đòn, ngủ thiếp, `gone` ✅
## T3. Chế độ `asleep`, `reset`, `aggro` ✅
## T4. `CombatWorld` dùng `CombatTarget`, hồi lại khi Lam hồi sinh ✅
## T5. `RoomData.enemies`, `MainScene`, vẽ, `?zone=asleep`, glossary ✅ (trừ kiểm tay F4A-TC-30)
