# Tasks F7b

- Trạng thái: **Đã duyệt** (Claude). Test đỏ → code → xanh → lint → chạy lại toàn bộ.
- Blast radius: file mới `src/data_types/train_set_data.ts`, `src/bosses/{train_set,obstacle_wave}.ts`, `data/bosses/train_set.json`; sửa `boss_fight.ts`, `boss_data.ts` (pattern `obstacleWave`), `ticket_inspector.json`, phòng đấu, `main_scene.ts`.

## T1. `TrainSetData` + validator + dữ liệu ✅
## T2. `TrainSet` (toa, điểm hồi, phát hiện rơi) và luật rơi ✅
## T3. `ObstacleWaveExecutor` ✅
## T4. Chuyển pha trong `BossFight`, phòng đấu có đoàn tàu, nối `MainScene` (hình ảnh), e2e, docs ✅
