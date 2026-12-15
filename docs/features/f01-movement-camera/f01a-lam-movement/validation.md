# F1a — Validation

- Trạng thái: **Đã duyệt** (người dùng duyệt 2026-12-15; mặc định Q1–Q6 được chấp nhận)
- Spec: [spec.md](spec.md). Tasks: [tasks.md](tasks.md).
- Cột "Loại": **Tự động** = test gdUnit4 hoặc script trong `tools/`; **Kiểm tay** = người chạy theo bước và ghi kết quả. Ca kiểm tay không được coi là đạt khi chưa chạy.
- Mã ca: `F1A-TC-NN`; tên hàm test chứa mã, ví dụ `test_f1a_tc_06_hold_jump_reaches_apex()`.
- Test hành vi dùng tuning dựng trong test (ví dụ `run_speed = 400`, `ground_accel = 0.1`, `coyote = 0.1`, `buffer = 0.12`). 1 tick = 1/60 s. "N tick" nghĩa là chờ N physics frame bằng scene runner.

## Ca kiểm thử

| Mã        | AC / BR / NFR     | Điều kiện / input                                                                                             | Kết quả mong đợi                                                                                                    | Loại             | Task |
| --------- | ----------------- | ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ---------------- | ---- |
| F1A-TC-01 | AC1               | Đứng yên trên sàn, giữ `move_right`                                                                           | Sau `accel_time` (±1 tick) `velocity.x == run_speed` (±1%); ở nửa thời gian, vận tốc ≈ nửa tốc độ (tăng tuyến tính) | Tự động          | T3   |
| F1A-TC-02 | AC1               | Đang chạy hết tốc độ, thả phím                                                                                | Dừng (`velocity.x == 0`) sau `decel_time` (±1 tick); state về `idle`                                                | Tự động          | T3   |
| F1A-TC-03 | AC1 (ca biên)     | Giữ `move_left` và `move_right` cùng lúc                                                                      | `velocity.x` giữ 0; `facing` không đổi. Nhả một phím thì chạy theo phím còn lại và `facing` đổi theo                | Tự động          | T3   |
| F1A-TC-04 | AC1               | Đang trên không, bấm hướng ngược `facing`                                                                     | `facing` đổi ngay (Q5)                                                                                              | Tự động          | T3   |
| F1A-TC-05 | AC1               | Trên không, giữ hướng một tick từ đứng yên                                                                    | Tăng vận tốc ngang bằng `air_control_factor` × mức tăng trên đất (±1%)                                              | Tự động          | T3   |
| F1A-TC-06 | AC2               | Đứng đất, giữ `jump` tới đỉnh                                                                                 | Độ cao đỉnh bằng `jump_apex_height_px` ±8%; thời gian tới đỉnh ≈ `jump_time_to_apex_s` ±2 tick                      | Tự động          | T4   |
| F1A-TC-07 | AC2               | Bấm `jump` rồi nhả sau `jump_min_hold_s` + 1 tick                                                             | Đỉnh < 75% đỉnh ở TC-06 và > 0                                                                                      | Tự động          | T4   |
| F1A-TC-08 | AC2 (ca biên)     | Nhả `jump` trước `jump_min_hold_s`                                                                            | Chưa cắt vận tốc cho tới khi đủ `jump_min_hold_s`, rồi mới cắt; đỉnh bằng đỉnh của TC-07 (±1 tick)                  | Tự động          | T4   |
| F1A-TC-09 | AC2, BR4          | Nhả `jump` rồi bấm/nhả lại khi đang lên                                                                       | Cắt đúng một lần: vận tốc chỉ giảm theo trọng lực sau lần cắt đầu; không cắt khi đã đi xuống                        | Tự động          | T4   |
| F1A-TC-10 | AC3               | Đo mức đổi vận tốc dọc một tick khi đi lên và khi đi xuống                                                    | Đi xuống lớn gấp `fall_gravity_multiplier` (±1%)                                                                    | Tự động          | T2   |
| F1A-TC-11 | AC3 (ca biên)     | Thả Lam rơi từ độ cao lớn                                                                                     | `velocity.y` không vượt `max_fall_speed_px_s`, và đạt tới giá trị đó                                                | Tự động          | T2   |
| F1A-TC-12 | AC3               | Chạm đất: (a) không giữ phím; (b) đang giữ `move_right`                                                       | (a) state `idle`; (b) state `run`                                                                                   | Tự động          | T2   |
| F1A-TC-13 | AC3, BR5          | Nhảy dưới một trần thấp                                                                                       | Khi chạm trần `velocity.y == 0` và state `fall`; không dính trần                                                    | Tự động          | T2   |
| F1A-TC-14 | AC4               | Bước khỏi mép sàn (không nhảy); bấm `jump` ở tick `coyote − 2` kể từ lúc rời mép                              | Nhảy được, vận tốc dọc `-v0`                                                                                        | Tự động          | T5   |
| F1A-TC-15 | AC4 (ca biên)     | Như TC-14, bấm ở tick `coyote + 2`                                                                            | Không nhảy; Lam tiếp tục rơi                                                                                        | Tự động          | T5   |
| F1A-TC-16 | AC4, BR3 (ca sai) | Nhảy từ đất, rồi bấm `jump` lần nữa trong `coyote_time` sau khi rời đất                                       | Không nhảy lần hai                                                                                                  | Tự động          | T5   |
| F1A-TC-17 | AC5               | Đang rơi, bấm `jump` ở tick `buffer − 2` trước khi chạm đất                                                   | Vừa chạm đất là nhảy ngay (vận tốc `-v0` ở tick chạm)                                                               | Tự động          | T5   |
| F1A-TC-18 | AC5 (ca biên)     | Như TC-17, bấm ở tick `buffer + 2` trước khi chạm đất                                                         | Chạm đất rồi đứng yên, không nhảy                                                                                   | Tự động          | T5   |
| F1A-TC-19 | AC5, BR2 (ca sai) | (a) Giữ `jump` liên tục qua lần chạm đất; (b) bấm `jump` hai lần liên tiếp trên không                         | (a) không tự nhảy lại cho tới khi nhả rồi bấm; (b) chỉ một cú nhảy, không nhảy đôi                                  | Tự động          | T5   |
| F1A-TC-20 | AC6               | Nạp `data/player/player_tuning.tres`                                                                          | Là `PlayerTuning`; `validate()` trả mảng rỗng                                                                       | Tự động          | T1   |
| F1A-TC-21 | AC6, BR6 (ca sai) | Mỗi lần đặt một trường sai: speed 0, thời gian âm, `jump_cut_factor` = 1.5 và 0, chiều cao 0, buffer âm       | `validate()` báo lỗi nêu đúng tên trường; bản đúng không báo lỗi                                                    | Tự động          | T1   |
| F1A-TC-22 | AC6, BR1          | Quét `src/player/*.gd` tìm số hằng khác `0`, `1`, `2`                                                         | Không có (ngoại trừ dòng đánh dấu cho phép)                                                                         | Tự động          | T6   |
| F1A-TC-23 | AC7               | Scene runner nạp `main.tscn`                                                                                  | Có `Player` dưới `World`; `UI/BootTitle` ẩn; test F0 vẫn xanh                                                       | Tự động          | T6   |
| F1A-TC-24 | AC7               | Chờ 3 giây trong phòng thử                                                                                    | Lam đứng trên sàn: `is_on_floor()`, `y` nằm trên mặt sàn, không rơi xuyên                                           | Tự động          | T6   |
| F1A-TC-25 | AC7               | Giữ `move_right` 6 giây, rồi `move_left` 12 giây                                                              | Lam dừng ở tường: `x` luôn trong khung phòng                                                                        | Tự động          | T6   |
| F1A-TC-26 | AC7, cảm giác     | Chạy game (F5) và chơi phòng thử bằng bàn phím rồi bằng tay cầm, theo [Tiêu chí cảm giác](#tiêu-chí-cảm-giác) | Đạt các tiêu chí ở dưới; ghi kết quả vào mục "Kết quả chạy"                                                         | Kiểm tay         | T6   |
| F1A-TC-27 | AC7               | `./tools/run_tests.sh` toàn bộ; `./tools/check_lint.sh`; `./tools/check_import.sh`                            | Mã thoát 0 cả ba; không test F0 nào bị hỏng                                                                         | Tự động (script) | T6   |
| F1A-TC-28 | NFR3              | Bấm `jump` ở tick N khi đứng đất                                                                              | `velocity.y < 0` ở tick N+1                                                                                         | Tự động          | T4   |
| F1A-TC-29 | NFR1              | `./tools/check_timing.sh`                                                                                     | Tổng thời gian < 60 giây                                                                                            | Tự động (script) | T6   |

## Ma trận phủ AC

| AC  | Ca                    |
| --- | --------------------- |
| AC1 | TC-01, 02, 03, 04, 05 |
| AC2 | TC-06, 07, 08, 09     |
| AC3 | TC-10, 11, 12, 13     |
| AC4 | TC-14, 15, 16         |
| AC5 | TC-17, 18, 19         |
| AC6 | TC-20, 21, 22         |
| AC7 | TC-23, 24, 25, 26, 27 |

BR1 → TC-22; BR2 → TC-19; BR3 → TC-16; BR4 → TC-09; BR5 → TC-13; BR6 → TC-21. NFR1 → TC-29; NFR2 → mọi ca (dùng tick cố định); NFR3 → TC-28.

## Tiêu chí "cảm giác"

Chỉ người chơi thật đánh giá được; chạy theo các bước sau cho ca F1A-TC-26.

1. **Chạy:** chạy qua lại 10 giây. _Đạt:_ khởi động và dừng gọn, không trơn như đi trên băng, không cứng như bị kẹt.
2. **Nhảy cao thấp:** nhảy 10 lần bấm nhanh rồi 10 lần giữ ở khoảng sàn trống giữa hai bệ (x khoảng 1000–1200). _Đạt:_ phân biệt rõ hai độ cao và thấy cả hai đều dùng được; bệ thấp nhất (cao 200 px) chỉ lên được khi giữ phím, bệ kế tiếp cần thêm một cú nhảy từ bệ thấp.
3. **Coyote:** chạy khỏi mép bệ rồi bấm nhảy hơi trễ, 10 lần. _Đạt:_ hầu hết nhảy được và không có cảm giác "nhảy giữa không khí" vô lý.
4. **Jump buffer:** bấm nhảy sớm một chút trước khi chạm đất, 10 lần. _Đạt:_ nhảy liền khi chạm đất, không bị mất lệnh.
5. **Rơi:** nhảy rồi rơi từ bệ cao. _Đạt:_ lên nhẹ, rơi nặng hơn, không có cảm giác nổi lơ lửng.
6. **Tay cầm:** lặp 1–5 với stick và D-pad. _Đạt:_ cùng cảm giác; stick không bị rung hướng quanh deadzone.

Nếu một tiêu chí không đạt, ghi lại và chỉnh `data/player/player_tuning.tres` (không sửa code), rồi chạy lại. Số liệu ban đầu ở spec Q2 là mặc định chờ chỉnh.

## Kết quả chạy

Môi trường: container Linux x86_64, Godot 4.8-stable, gdUnit4 v6.2.3 (`./tools/run_tests.sh`, `--fixed-fps 60`). Tổng: 68 test xanh trong dưới 1 giây; lint, import sạch.

| Ca                | Kết quả                                                                    | Ghi chú                                                                                                                                                                                 |
| ----------------- | -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| TC-20, 21         | Đạt (T1)                                                                   |                                                                                                                                                                                         |
| TC-10, 11, 12, 13 | Đạt (T2, T3, T4)                                                           | TC-12(b) ở T3; TC-13 có cả bản đẩy vận tốc và bản nhảy thật dưới trần                                                                                                                   |
| TC-01 → 05        | Đạt (T3)                                                                   |                                                                                                                                                                                         |
| TC-06 → 09, 28    | Đạt (T4)                                                                   | Độ cao đỉnh đo thấp hơn tuning 4,2% (tích phân rời rạc), trong biên ±8%                                                                                                                 |
| TC-14 → 19        | Đạt (T5)                                                                   | Có bản dùng trần thấp cho TC-16 và TC-19; 4 đột biến (tắt coyote, buffer 1 tick, coyote không về 0, buffer không bị dùng hết) đều bị bắt                                                |
| TC-22             | Đạt (T6)                                                                   | Có test tự kiểm bộ dò; cắm thử hằng số `380.0` vào `jump.gd` thì test đỏ                                                                                                                |
| TC-23, 24, 25     | Đạt (T6)                                                                   | Thêm một ca TC-24 kiểm phòng khớp tuning thật: giữ phím lên được bệ cao 200 px, bấm nhanh thì không                                                                                     |
| TC-27, 29         | Đạt                                                                        | `run_tests.sh`, `check_lint.sh`, `check_import.sh`, `check_timing.sh` đều mã 0                                                                                                          |
| TC-26             | **Bị thay thế bởi ADR 011** (không chơi bản Godot; chạy lại ở M1 trên web) | Cần người chơi thật với bàn phím và tay cầm (không làm được trong container). Mới xem được ảnh chụp tĩnh của phòng thử dưới xvfb: Lam đứng trên sàn, bốn bệ và khoảng trống đúng vị trí |
