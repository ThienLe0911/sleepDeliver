# Tasks F7c

- Trạng thái: **Đã duyệt** (Claude). Test đỏ → code → xanh → lint → chạy lại toàn bộ.
- Blast radius: file mới `src/data_types/mist_step_tuning.ts`, `src/player/states/mist_step.ts`, `data/player/mist_step_tuning.json`; sửa `input_map` (+`dash`), `actions`/`ACTIONS`, `touch_controls.ts`, `player.ts` (+state, `abilityProvider`, hồi chiêu), `boss_fight.ts`, `boss.ts`, `main_scene.ts`, test cũ liệt kê `ACTIONS`.

## T1. Boss thua: `Boss`/`BossFight` defeated, clock dừng, dọn hazard, giữ thua khi reset ✅
## T2. `MistStepTuning` + state `mist_step` + `dash` action + `abilityProvider` ✅
## T3. Nút cảm ứng 💨 có điều kiện ✅
## T4. Nối `MainScene`: `bossDefeated` → khu + kỹ năng; save/nạp; e2e, docs, glossary ✅
