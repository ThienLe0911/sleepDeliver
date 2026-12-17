# Tasks F7a

- Trạng thái: **Đã duyệt** (Claude). Test đỏ → code → xanh → lint → chạy lại toàn bộ.
- Blast radius: file mới `src/data_types/boss_data.ts`, `src/bosses/{boss_clock,boss_runner,boss,boss_hazard,boss_fight,ticket_punch_ring}.ts`, `src/camera/cinematic_director.ts`, `data/bosses/ticket_inspector.json`, `data/camera/cinematic_shots.json`, `data/rooms/f07_boss_arena.json`; sửa `room.ts` (+`boss`), `camera_rig.ts` (+`override`), `combat_world.ts` (+`addTarget/removeTarget`), `actions.ts` (+`setLocked`), `hud_scene.ts`, `main_scene.ts`, ESLint (thư mục `src/bosses`).

## T1. `BossData` + validator + dữ liệu ✅
## T2. `BossClock` ✅
## T3. `BossHazard`, `TicketPunchRingExecutor` ✅
## T4. `BossRunner` (timeline, đổi pha) + `Boss` ✅
## T5. `CinematicDirector`, `CameraRig.override`, `ActionInput.setLocked`, `CombatWorld.addTarget/removeTarget` ✅
## T6. `BossFight` (trạng thái, intro, reset) ✅
## T7. Nối `MainScene`, phòng đấu, HUD, nhạc, e2e, docs ✅
