# Tasks F5a

- Trạng thái: **Đã duyệt** (Claude, theo ủy quyền của người dùng 2026-12-16). Test đỏ → code → xanh → lint → chạy lại toàn bộ.
- Blast radius: `src/autoload/game_state.ts` (mở rộng), file mới `src/data_types/save_data.ts`, `src/autoload/save_system.ts`, `main_scene.ts` (nạp), test mới.

## ✅ T1. `SaveData` + `validateSave` + `migrate`
## ✅ T2. `GameState` export/import đủ trường
## ✅ T3. `SaveSystem` + `KeyValueStore` (bộ nhớ và `localStorage`)
## ✅ T4. Nạp ở `MainScene`, `?newgame=1`, e2e, glossary
