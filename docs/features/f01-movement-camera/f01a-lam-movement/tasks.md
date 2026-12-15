# F1a — Tasks

- Trạng thái: **Đã duyệt** (người dùng duyệt 2026-12-15; mặc định Q1–Q6 được chấp nhận)
- Spec: [spec.md](spec.md). Ca kiểm thử: [validation.md](validation.md). Chia lát: [overview](../overview.md).
- Làm tuần tự T1 → T6; T2 dựng khung Player mà các task sau dùng. Mỗi task đi đúng vòng: viết test → chạy thấy **đỏ** → code → **xanh** → `./tools/check_lint.sh` → chạy lại toàn bộ test.
- Test hành vi dùng `PlayerTuning` dựng trong test với số cố định (không đọc `.tres` thật), để chỉnh cảm giác trong `data/` không làm vỡ test. Chỉ T1 và T6 đọc `.tres` thật.
- Blast radius: chỉ thêm file mới, ngoại trừ `main.tscn`/`main.gd` (T6) và `architecture.md`, `glossary.md`. Test F0 phải vẫn xanh.

## T1. `PlayerTuning` + dữ liệu + validator
- **Làm:** `src/data_types/player_tuning.gd` (class `PlayerTuning`, các trường FR1, hàm `validate() -> PackedStringArray` trả danh sách lỗi theo BR6); `data/player/player_tuning.tres` với số ở Q2; thêm vào `docs/glossary.md`: `coyote_time`, `jump_buffer`, `PlayerTuning`, `jump_cut`.
- **Test:** `tests/unit/data_types/test_player_tuning.gd`.
- **Ca:** F1A-TC-20, F1A-TC-21.
- **Xong khi:** hai ca xanh; `.tres` thật pass validator; mỗi trường sai có một ca fail riêng.

## T2. Khung `Player`, state `idle` và `fall`, trọng lực, đáp đất
- **Làm:** `src/player/player.gd`, `player.tscn` (CharacterBody2D layer 2, mask 1; `StateMachine`; hình hộp tạm), `states/player_state.gd` (lớp cơ sở có tham chiếu `player`), `states/idle.gd`, `states/fall.gd`. Trọng lực suy ra từ tuning (`g = 2h/t²`), nhân `fall_gravity_multiplier` khi rơi, chặn `max_fall_speed_px_s`. Chạm đất → `idle`; chạm trần → `fall` và vận tốc dọc 0.
- **Test:** `tests/integration/player/test_player_fall.gd` cùng helper `tests/integration/player/fixtures/player_world.gd` (dựng sàn, trần bằng code; tuning số cố định). Đếm tick bằng `await get_tree().physics_frame`; `run_tests.sh` chạy với `--fixed-fps 60`.
- **Ca:** F1A-TC-10, 11, 12 (phần a), 13 (bản đẩy vận tốc lên; bản nhảy thật thêm ở T4).
- **Xong khi:** các ca xanh; Lam đứng yên trên sàn không rung. TC-12 phần (b) (chạm đất khi đang giữ hướng → `run`) làm ở T3 vì cần state `run`.
- **Ghi chú (T2):** `--fixed-fps 60` đưa thời gian chạy test vật lý từ ~5 giây xuống ~0,1 giây; `Engine.time_scale` không dùng được vì làm mỗi `await` trải qua nhiều tick.

## T3. State `run`, quay mặt, điều khiển trên không
- **Làm:** `states/run.gd`; gia tốc và giảm tốc tuyến tính theo `ground_accel_time_s` / `ground_decel_time_s`; `facing`; `air_control_factor`; xử lý giữ cả hai hướng.
- **Test:** `tests/integration/player/test_player_run.gd`.
- **Ca:** F1A-TC-01, 02, 03, 04, 05.
- **Xong khi:** các ca xanh.

## T4. State `jump`, nhảy cao thấp
- **Làm:** `states/jump.gd`: vận tốc ban đầu `-v0`; `jump_cut` một lần khi nhả phím sau `jump_min_hold_s`; chuyển `fall` khi qua đỉnh. Đảm bảo bấm ở frame N thì tick kế tiếp đã đổi vận tốc (NFR3).
- **Test:** `tests/integration/player/test_player_jump.gd`.
- **Ca:** F1A-TC-06, 07, 08, 09, 28.
- **Xong khi:** các ca xanh; chiều cao đỉnh khi giữ phím nằm trong ±8% so với tuning.
- **Ghi chú (T4):** độ cao đỉnh thực đo thấp hơn tuning khoảng 4,2% (tích phân rời rạc 60 Hz), nằm trong biên ±8%; nếu muốn đúng hơn thì tăng `jump_apex_height_px` trong data. Test bấm nhảy dùng helper `_press_jump()` (bấm ở `process_frame` như input thật), vì bấm trong tín hiệu `physics_frame` làm `is_action_just_pressed` đọc trễ thêm một tick.

## T5. Coyote time và jump buffer
- **Làm:** bộ đếm `coyote` và `jump_buffer` trong `Player` (đếm theo `delta`, giá trị lấy từ tuning); `idle`, `run`, `fall` đều dùng chung quy tắc nhảy. Thực hiện BR2 và BR3.
- **Test:** `tests/integration/player/test_player_jump_forgiveness.gd`.
- **Ca:** F1A-TC-14, 15, 16, 17, 18, 19.
- **Xong khi:** các ca xanh, kể cả hai ca ranh giới (±2 tick quanh cửa sổ).
- **Ghi chú (T5):** TC-16 và TC-19 có thêm bản dùng trần thấp (đập trần rồi rơi ngay), vì khi đang ở state `jump` thì coyote/buffer không được dùng tới nên bản cơ bản không bắt được lỗi BR2/BR3. Đã chạy 4 đột biến (tắt coyote, buffer chỉ 1 tick, coyote không về 0 sau nhảy, buffer không bị dùng hết); đều bị test bắt.

## T6. Phòng thử, nạp vào `Main`, kiểm tay
- **Làm:** `src/world/test_room/f01a_test_room.tscn` (1920×1080: sàn, hai tường, ba bệ ở các độ cao, một khoảng trống giữa hai bệ, trần); `Main.start_room` nạp phòng vào `World`, ẩn `UI/BootTitle` khi có phòng; Lam đặt sẵn trong phòng; camera cố định giữa phòng; cập nhật `architecture.md` §2 một dòng cho `test_room/`.
- **Test:** `tests/integration/main/test_main_room.gd`; `tests/unit/player/test_no_gameplay_literals.gd` (quét `src/player/` tìm số khác `0`, `1`, `2`).
- **Ca:** F1A-TC-22, 23, 24, 25, 26 (kiểm tay), 27, 29.
- **Xong khi:** các ca tự động xanh; ca kiểm tay F1A-TC-26 đã chạy và ghi kết quả; chụp màn hình phòng thử để lưu vào PR.
- **Ghi chú (T6):** bệ trong phòng là bệ mỏng lơ lửng (đáy cách đầu Lam đứng 20 px) để chạy dọc sàn không bị chặn; bệ thấp nhất cao 200 px nên chỉ lên được khi giữ phím nhảy.

## Bản TypeScript (M1)
T1–T6 làm lại theo ánh xạ ở spec: T1 `player_tuning.ts` + JSON; T2 khung `Player`, `fall`, `idle`, `SolidWorld`; T3 `run`; T4 `jump`; T5 coyote và buffer; T6 phòng thử JSON, `MainScene`, ESLint và e2e. Xong 2026-12-15, trừ TC-26 (kiểm tay).
