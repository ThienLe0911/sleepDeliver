# Tasks F5b

- Trạng thái: **Đã duyệt** (Claude, theo ủy quyền của người dùng 2026-12-16). Test đỏ → code → xanh → lint → chạy lại toàn bộ.
- Blast radius: `room.ts` (+`benches`), `main_scene.ts`, `player.ts` (+state `sit_bench`, `dozing_bench`, `setRespawn`), `camera_rig.ts` (+zoom override), `hud_scene.ts`, `companion_bo.ts`, nút cảm ứng, `localization/text.csv`, `data/bench/bench_tuning.json`, phòng thử, `touch.test.ts`.

## ✅ T1. `bench_tuning.json` + `BenchTuning` + `RoomData.benches` + validator
## ✅ T2. State `sit_bench`, `dozing_bench` (điều kiện ngồi, đứng dậy, ngủ gật) + `Player.setRespawn`
## ✅ T3. Hiệu ứng ngồi (`BenchSystem`: hồi, lưu, `benchSat`, hồi quái)
## ✅ T4. Camera kéo xa, ẩn HUD, Bơ `curled`, vẽ ghế và gợi ý
## ✅ T5. Chết về ghế cuối, nạp save vào ghế cuối, nút cảm ứng thứ 7, e2e, kiểm tay, docs
