# Tasks F10a

- Trạng thái: **Đã duyệt** (Claude, theo ủy quyền của người dùng ngày 2026-12-18: "ủy quyền cho bạn duyệt spec và task đến khi xong"). Test đỏ → code → xanh → lint → chạy lại toàn bộ.
- Blast radius dự kiến: file mới `data/world/world_map.json`, `data/world/room_travel_tuning.json`, `src/data_types/{world_map,room_travel_tuning}.ts`, `src/world/{room_registry,room_travel,session_state}.ts`, test mới ở `tests/unit/world/` và `tests/e2e/room_travel.test.ts`; sửa `src/data_types/room.ts` (+`entries`, `exits`), `src/scenes/main_scene.ts` (`init` nhận `{roomId, entryId}`, lấy `SessionState`, đổi phòng, backend âm thanh ở registry), `src/audio/web_audio_backend.ts` (không hủy khi đổi phòng), `src/world/bench_system.ts`/`applySavedStart` (ghế ở phòng khác). Grep trước khi sửa: `wantsBossRoom`, `wantsPlainRoom`, `new GameState`, `audioBackend`, `loadRoom(`, mọi e2e dùng `?room=`.

## T1. `RoomData.entries/exits` + validator ✅
Test F10A-TC-01.

## T2. `WorldMapData` + `RoomRegistry` + `validateWorldMap` ✅
Kiểm chéo cửa, id, tới được, thư đặt đúng một lần (gom từ F8-TC-03). Test F10A-TC-02.

## T3. `SessionState` + `init` của `MainScene` ✅
Giữ `GameState`, máu, dầu qua `scene.restart`; export/import `ZoneStateMachine`; không ghi đĩa; đo thời gian khởi động lại scene và so với ngưỡng trong `room_travel_tuning.json`. Test F10A-TC-04 (logic) và đo thủ công.

## T4. `RoomTravel` + mờ dần + hồi sinh xuyên phòng ✅
`RoomTravel` thuần (`graceS`, khóa), `fadeOutS`/`fadeInS` trong data, ghế/hồi sinh ở phòng khác. Test F10A-TC-03, F10A-TC-05.

## T5. Nhạc không ngắt + URL `?room=<id>`/`?entry=<id>` ✅
Backend âm thanh ở registry; bí danh cũ. Test F10A-TC-06, F10A-TC-07.

## T6. e2e + docs ✅
e2e hai phòng nối nhau (qua cửa, quay lại, chết, nạp save); cập nhật tasks ✅, ghi chú triển khai, glossary (Cửa thoát, Điểm vào, Bản đồ Khu 1, Trạng thái phiên).
