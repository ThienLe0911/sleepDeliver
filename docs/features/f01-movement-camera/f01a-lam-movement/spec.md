# F1a — Lam di chuyển

> **Bản Godot đã thay bởi ADR 011 (2026-12-15). Mục "Bản TypeScript (M1)" bên dưới là phần chuyển đổi; hành vi, AC, Q1–Q6 và số liệu giữ nguyên như đã duyệt.** Chỉ thuật ngữ engine đổi.

## Bản TypeScript (M1)

Người dùng đã duyệt F1a (2026-12-15) và duyệt chuyển web ("chạy thẳng luôn", 2026-12-15); hành vi không đổi nên không mở vòng duyệt mới. Ánh xạ:

| Bản Godot | Bản TypeScript |
| --- | --- |
| `PlayerTuning` `.tres` | `src/data_types/player_tuning.ts` + `data/player/player_tuning.json`; khóa camelCase (`runSpeedPxS`…); `validatePlayerTuning()` trả mảng lỗi nêu tên trường |
| `CharacterBody2D` + `move_and_slide` | Mô phỏng AABB tất định ở `src/core/physics/solid_world.ts` (bệ đặc, không dùng Arcade Physics); gốc Lam ở chân, tick 1/60 s |
| `Player` + `StateMachine` | `src/player/player.ts` + `states/{idle,run,jump,fall}.ts` (ADR 010); `Player.step()` chạy một tick, không phụ thuộc Phaser |
| Phòng thử `.tscn` | `data/rooms/f01a_test_room.json` (cùng bố cục) + `src/scenes/` chỉ vẽ và nối input |
| `Main.start_room` | `MainScene` nạp phòng bắt đầu; nhãn tiêu đề ẩn khi có phòng |
| Test gdUnit4 theo tick | Vitest gọi `step()` N lần; ca hiển thị thật bằng Playwright |
| TC-27, TC-29 (script Godot) | `npm test`, `npm run lint`, `npm run build` xanh; thời gian < 60 s |
| TC-22 (quét số thô) | ESLint `no-magic-numbers` trên `src/player/` (chạy trong Vitest) |
| TC-26 (kiểm tay) | Chơi bản web bằng link, theo mục Tiêu chí cảm giác |

- Trạng thái: **Đã duyệt** (người dùng duyệt 2026-12-15; mặc định Q1–Q6 được chấp nhận)
- Ngày: 2026-12-15
- Backlog: [F1](../../../product/backlog.md); chia lát xem [overview](../overview.md). Kiến trúc: [architecture.md](../../../architecture/architecture.md) §2, §3, §7 (Player). ADR liên quan: 004, 005, 006, 010.
- GDD: "Gameplay cốt lõi > Khám phá" và "Nhân vật > Lam". GDD không nói số liệu nhảy hay chạy; mọi con số dưới đây là mặc định khởi đầu để chỉnh bằng kiểm tay.
- 7 AC, 6 task: không chia thêm.

## Goal
Người chơi điều khiển Lam chạy và nhảy trong một phòng thử, và cảm giác nhảy đủ tốt (nhảy cao thấp theo thời gian giữ, coyote time, jump buffer) để các feature sau đặt chiến đấu và platform lên trên.

## Business Context
Slice phải chứng minh "chậm mà đã" (xem business overview §3): di chuyển là thứ người chơi chạm vào đầu tiên và liên tục nhất. Nếu cảm giác nhảy kém thì mọi phòng sau đều khó chịu, nên làm kỹ ở đây khi chưa có quái hay boss làm nhiễu.

## User Stories
- **US1.** Là người chơi, tôi giữ trái/phải thì Lam chạy mượt, thả ra thì dừng gọn, Lam quay mặt theo hướng tôi bấm.
- **US2.** Là người chơi, tôi bấm nhanh thì Lam nhảy thấp, giữ lâu thì nhảy cao hơn.
- **US3.** Là người chơi, tôi bấm nhảy hơi trễ sau khi bước khỏi mép, hoặc hơi sớm trước khi chạm đất, mà vẫn nhảy được.
- **US4.** Là dev, tôi chỉnh mọi con số cảm giác trong một file `.tres` mà không sửa code.

## Functional Requirements

**FR1. `PlayerTuning`** (ADR 006). Class `PlayerTuning extends Resource` ở `src/data_types/player_tuning.gd`; bản thể `data/player/player_tuning.tres`. Trường (đơn vị trong tên; giá trị mặc định khởi đầu ở Q2):
- `run_speed_px_s`, `ground_accel_time_s`, `ground_decel_time_s`, `air_control_factor`
- `jump_apex_height_px`, `jump_time_to_apex_s`, `jump_cut_factor`, `jump_min_hold_s`
- `fall_gravity_multiplier`, `max_fall_speed_px_s`
- `coyote_time_s`, `jump_buffer_s`

Trọng lực và vận tốc nhảy suy ra từ chiều cao và thời gian lên tới đỉnh (`g = 2h/t²`, `v0 = 2h/t`), không lưu riêng.

**FR2. `Player`** (`src/player/player.tscn`, `player.gd`). `CharacterBody2D` ở collision layer 2 (`player`), mask layer 1 (`world`). Có `StateMachine` (ADR 010) với bốn state tên đúng `idle`, `run`, `jump`, `fall` ở `src/player/states/`. Chỉ đọc input qua action của InputMap (`move_left`, `move_right`, `jump`; ADR 004). Hình ảnh là hình khối tạm (Q3).

**FR3. Chạy.** Vận tốc ngang tiến tới `±run_speed_px_s` theo thời gian `ground_accel_time_s` khi giữ hướng, về 0 theo `ground_decel_time_s` khi thả. Giữ cả trái lẫn phải thì không di chuyển. Lam quay mặt (`facing` = -1 hoặc 1) theo hướng bấm gần nhất, kể cả khi đang trên không. Trên không, gia tốc nhân với `air_control_factor`.

**FR4. Nhảy cao thấp.** Bấm `jump` khi đứng đất: vận tốc dọc = `-v0`. Nếu thả `jump` khi đang đi lên và đã giữ tối thiểu `jump_min_hold_s`, vận tốc dọc nhân với `jump_cut_factor` (một lần cho mỗi cú nhảy). Giữ tới đỉnh thì đạt đúng `jump_apex_height_px`.

**FR5. Rơi.** Khi đi xuống, trọng lực nhân `fall_gravity_multiplier`. Vận tốc rơi bị chặn ở `max_fall_speed_px_s`. Chạm đất chuyển sang `idle` (hoặc `run` nếu đang giữ hướng).

**FR6. Coyote time.** Sau khi rời mép (không phải do nhảy), trong `coyote_time_s` Lam vẫn nhảy được như đang đứng đất.

**FR7. Jump buffer.** Bấm `jump` khi không nhảy được thì lệnh được nhớ `jump_buffer_s`; nếu Lam chạm đất (hoặc còn coyote) trong thời gian đó thì nhảy ngay. Một lần bấm chỉ dùng cho một cú nhảy.

**FR8. Phòng thử và nạp vào `Main`.** `src/world/test_room/f01a_test_room.tscn`: một phòng đúng 1920×1080 (vừa một màn hình) có sàn, tường hai bên, vài bệ ở độ cao khác nhau và một khoảng trống giữa hai bệ để thử coyote. `Main` có `@export var start_room: PackedScene` nạp vào node `World`; khi có phòng thì nhãn `UI/BootTitle` ẩn. Camera cố định ở giữa phòng (camera cuộn là F1b).

## Business Rules
- **BR1.** Mọi con số gameplay của FR1–FR7 lấy từ `PlayerTuning`; không có hằng số cảm giác trong code (AGENTS.md, ADR 006). Hằng số kỹ thuật không phải gameplay (ví dụ epsilon so sánh) được phép.
- **BR2.** Cú nhảy dùng hết coyote và jump buffer: sau khi nhảy, coyote về 0; sau khi dùng buffer, buffer về 0. Không nhảy đôi.
- **BR3.** Coyote chỉ tính khi rời mép, không tính sau khi nhảy.
- **BR4.** `jump_cut_factor` chỉ áp dụng khi đang đi lên (vận tốc dọc < 0) và chưa cắt trong cú nhảy này.
- **BR5.** Khi chạm đầu vào trần, vận tốc dọc về 0 và Lam chuyển sang `fall`.
- **BR6.** `PlayerTuning.validate()` báo lỗi (nêu tên trường) khi: tốc độ, chiều cao, thời gian, `fall_gravity_multiplier` ≤ 0; `jump_cut_factor` ngoài (0, 1); `air_control_factor` ngoài (0, 1]; `jump_min_hold_s` ≥ `jump_time_to_apex_s`. (Hai quy tắc cuối làm rõ khi bắt đầu T1.)

## Permissions
Không áp dụng (game chơi đơn).

## Integrations
- `StateMachine`, `State` (F0). InputMap (F0). Chưa dùng `EventBus` (chưa có sự kiện nào cho F1a).

## Non Functional Requirements
- **NFR1.** Toàn bộ test F1a chạy headless dưới 60 giây.
- **NFR2.** Tick vật lý 60 Hz (đã đặt ở F0). Hành vi nhảy không phụ thuộc FPS hiển thị.
- **NFR3.** Độ trễ input: bấm `jump` ở frame N thì vận tốc dọc đổi ngay trong tick vật lý kế tiếp, không thêm frame đệm.

## Acceptance Criteria
- **AC1.** Chạy theo FR3: tới tốc độ tối đa trong `ground_accel_time_s` (sai số ±1 tick), dừng trong `ground_decel_time_s`, `facing` đúng, giữ cả hai hướng thì đứng yên.
- **AC2.** Nhảy theo FR4: giữ tới đỉnh thì độ cao đỉnh bằng `jump_apex_height_px` ±8% (sai số do tích phân rời rạc); bấm nhanh thì đỉnh thấp hơn rõ rệt và lớn hơn 0; cắt chỉ một lần mỗi cú nhảy.
- **AC3.** Rơi theo FR5: trọng lực khi rơi lớn hơn khi lên đúng `fall_gravity_multiplier`; vận tốc rơi không vượt `max_fall_speed_px_s`; chạm đất về `idle` hoặc `run`; chạm trần thì rơi xuống.
- **AC4.** Coyote theo FR6 và BR3: bấm trong cửa sổ thì nhảy; bấm ngay sau cửa sổ thì không; sau cú nhảy không có coyote.
- **AC5.** Jump buffer theo FR7 và BR2: bấm sớm trong cửa sổ thì nhảy ngay khi chạm đất; bấm sớm hơn cửa sổ thì không; không nhảy đôi.
- **AC6.** `PlayerTuning` theo FR1 và BR1, BR6: `.tres` nạp được, validator pass với bản thật và fail với bản sai; không còn hằng số gameplay trong `src/player/`.
- **AC7.** Phòng thử theo FR8: `Main` chạy lên, Lam đứng được trên sàn (không rơi xuyên), chạy và nhảy lên được các bệ, không ra khỏi phòng; nhãn boot bị ẩn. Test F0 vẫn xanh.

## Out Of Scope
- Tấn công, đỡ đòn, đèn lồng, máu (F3). Ghế đá (F5). Bước Sương (sau slice).
- Cúi, leo, bám tường, lướt. `move_up` và `move_down` chưa dùng trong F1a.
- Camera cuộn, `CameraZone`, letterbox, Bơ (F1b).
- Sprite thật, animation, ánh sáng, âm thanh bước chân (F2 trở đi).
- Rung tay cầm.

## Câu hỏi chờ duyệt (đều có mặc định)

**Q1. Chia F1 thành F1a và F1b** (xem [overview](../overview.md)). *Mặc định:* chia, làm F1a trước, dừng chờ duyệt rồi mới viết spec F1b. Phương án khác: giữ F1 một khối với 9 AC (trái quy tắc SPDD).

**Q2. Số liệu khởi đầu của `PlayerTuning`.** GDD không nói. Game "chill, đủ chậm để ngắm", nên thiên về chậm và tha thứ. *Mặc định* (chỉnh bằng kiểm tay ở F1a, rồi tinh chỉnh khi lắp Khu 1 ở F10):

| Trường | Giá trị | Ghi chú |
| --- | --- | --- |
| `run_speed_px_s` | 380 | vượt 1920 px màn hình trong khoảng 5 giây |
| `ground_accel_time_s` / `ground_decel_time_s` | 0.10 / 0.08 | |
| `air_control_factor` | 0.8 | |
| `jump_apex_height_px` | 260 | khoảng 1.6 lần chiều cao Lam |
| `jump_time_to_apex_s` | 0.40 | |
| `jump_cut_factor` | 0.45 | |
| `jump_min_hold_s` | 0.06 | tránh nhảy cực thấp khi chạm phím quá nhanh |
| `fall_gravity_multiplier` | 1.5 | |
| `max_fall_speed_px_s` | 1100 | |
| `coyote_time_s` / `jump_buffer_s` | 0.10 / 0.12 | |

Kích thước Lam khi chơi: cao 160 px, rộng 64 px (khoảng 15% chiều cao màn hình 1080). Con số này ảnh hưởng thiết kế phòng, nên cần chốt trước F10.

**Q3. Hình ảnh tạm.** *Mặc định:* Lam là hình hộp vàng (`Polygon2D`, màu áo mưa) và phòng thử dùng khối xám, không có file ảnh. Quy tắc cặp albedo + normal (ADR 003) áp dụng từ khi có sprite thật ở F2. Phương án khác: vẽ sẵn sprite đơn giản có normal map ngay bây giờ (tốn thêm việc, chưa có lợi vì F1 chưa có ánh sáng).

**Q4. Cách cắt độ cao nhảy.** Hai cách phổ biến: (a) nhả phím thì nhân vận tốc dọc với hệ số; (b) khi không giữ phím thì trọng lực tăng. *Mặc định:* (a), vì đơn giản và dễ kiểm bằng số. Phương án khác: (b) cho đường nhảy tròn hơn nhưng độ cao thấp khó đoán hơn.

**Q5. Quay mặt khi đang trên không.** *Mặc định:* Lam quay mặt theo hướng bấm cả khi đang nhảy (phù hợp tư thế quay lưng lại với Hành Khách Đợi Mãi ở F4). Phương án khác: khóa hướng trong lúc nhảy.

**Q6. Phòng thử.** *Mặc định:* phòng nhỏ vừa một màn hình ở `src/world/test_room/` (đặt trong `world/` cho khớp kiến trúc §2), cố định camera; F1b mở rộng thành phòng cuộn. Sẽ cập nhật `architecture.md` §2 một dòng cho thư mục `test_room/`. Phương án khác: dựng ngay phòng cuộn trong F1a (thành làm lẫn hai lát).
