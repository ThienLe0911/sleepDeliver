# Tasks F6a

- Trạng thái: **Đã duyệt** (Claude). Test đỏ → code → xanh → lint → chạy lại toàn bộ.
- Blast radius: file mới `src/data_types/zone_data.ts`, `src/zones/zone_state_machine.ts`, `src/zones/zone_visual.ts`, `data/zones/zone_rain_station.json`; sửa `room.ts` (+`zoneId`), `room_visuals.ts` (+`setZoneBlend`), `main_scene.ts`, `bench_system.ts`, hai phòng thử, test cũ dựng `RoomData`.

## T1. `ZoneData` + validator ✅
## T2. `ZoneStateMachine` (trạng thái, blend, sự kiện, export/import) ✅
## T3. Công thức hình ảnh thuần (`zone_visual.ts`: lerp màu, hệ số mưa) ✅
## T4. Nối vào `MainScene`: LUT, đèn ga, mưa, quái, lưu/nạp, debug, e2e, docs ✅
