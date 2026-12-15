# F0 — Nền tảng dự án

> **Bản Godot, đã thay bởi ADR 011 (2026-12-15).** Nội dung giữ làm tài liệu; hành vi và AC còn đúng, phần thuật ngữ engine sẽ viết lại cho TypeScript (F0 → F0W; F1 → M1/M2).

- Trạng thái: **Đã duyệt** (người dùng duyệt 2026-12-15; mặc định Q1–Q5 được chấp nhận)
- Ngày: 2026-12-15
- Backlog: [F0](../../product/backlog.md). Kiến trúc: [architecture.md](../../architecture/architecture.md) §2–4. ADR liên quan: 001, 004, 005, 007, 008, 009, 010.
- Feature nhỏ (7 AC, 6 task): không chia lát.

## Goal

Có một dự án Godot chạy được, kèm test, lint và CI, để từ F1 trở đi mọi task đi đúng vòng test đỏ → code → xanh. Đồng thời dựng sẵn khung dùng chung: autoload `EventBus` và mẫu `StateMachine` (ADR 010).

## Business Context

Đây là feature hạ tầng, người chơi không thấy. Nếu không có nó, F1 không viết được test đầu tiên, và mỗi feature sau sẽ tự dựng cấu hình riêng, gây lệch. Mọi hành vi game nằm ở F1 trở đi.

## User Stories

- **US1.** Là dev, tôi mở repo bằng Godot 4.8 và chạy được scene gốc, có cấu hình hiển thị, vật lý, collision layer và input đúng kiến trúc.
- **US2.** Là dev hoặc agent, tôi chạy một lệnh để chạy toàn bộ test headless và nhận mã thoát khác 0 khi có test hỏng.
- **US3.** Là dev hoặc agent, tôi chạy lệnh lint và format trên file đã sửa.
- **US4.** Là reviewer, mỗi PR tự chạy import, test và lint trên GitHub.
- **US5.** Là dev viết player, quái hay boss, tôi dùng sẵn `StateMachine` + `State` thay vì tự viết.

## Functional Requirements

**FR1. Project và scene gốc**

- `project.godot` có tên "Nguoi Dua Thu Cua Giac Ngu". Phiên bản engine theo Q1.
- Hiển thị: 1920×1080, stretch `canvas_items`, aspect `keep` (ADR 005). Bật `rendering/viewport/hdr_2d`. Texture filter mặc định linear.
- Vật lý: 60 tick/giây.
- Cảnh báo GDScript "Untyped Declaration" ở mức Error.
- Collision layer 1–8 đặt tên đúng architecture.md §3.
- Scene gốc `src/main/main.tscn` có các node rỗng theo architecture.md §3: `WorldEnvironment`, `World`, `CameraRig` (Camera2D), `PostFX` (CanvasLayer 50), `Letterbox` (CanvasLayer 60), `UI` (CanvasLayer 100). `UI` hiện một nhãn lấy từ key `ui.boot.title`.
- `localization/text.csv` (cột `keys,vi`) được đăng ký làm translation; locale mặc định `vi`.

**FR2. InputMap** (ADR 004). Khai báo đủ 11 action, mỗi action có ít nhất một phím và một nút tay cầm (bảng mặc định ở Q2):

| Action                     | Bàn phím     | Tay cầm                       |
| -------------------------- | ------------ | ----------------------------- |
| `move_left` / `move_right` | A / D, ← / → | stick trái X, D-pad trái/phải |
| `move_up` / `move_down`    | W / S, ↑ / ↓ | stick trái Y, D-pad lên/xuống |
| `jump`                     | Space        | A (bottom)                    |
| `attack`                   | J            | X (left)                      |
| `guard`                    | K            | LB                            |
| `lantern`                  | L            | Y (top)                       |
| `interact`                 | E            | B (right)                     |
| `hint`                     | H            | RB                            |
| `pause`                    | Esc          | Start                         |

Deadzone stick mặc định 0.2.

**FR3. Autoload.** Đăng ký đúng thứ tự: `EventBus`, `Settings`, `ContentDB`, `GameState`.

- `EventBus` khai báo đủ 11 signal của ADR 009 với tham số có kiểu:
  - `boss_defeated(boss_id: StringName)`
  - `bench_sat(bench_id: StringName)`
  - `zone_state_changed(zone_id: StringName, from_state: int, to_state: int)`
  - `zone_blend_changed(zone_id: StringName, blend: float)`
  - `parry_succeeded(attacker: Node)`
  - `player_died()`
  - `letter_collected(letter_id: StringName)`
  - `enemy_aggro_changed(enemy: Node, aggro: bool)`
  - `cinematic_requested(shot_id: StringName)`
  - `letterbox_requested(enabled: bool)`
  - `camera_shake_requested(strength: float, duration_s: float)`

  `EventBus` không có logic nào khác.

- `Settings`, `ContentDB`, `GameState` là khung rỗng có ghi chú trách nhiệm; hành vi do F5, F8, F9 thêm vào (Q5).

**FR4. StateMachine** (`src/core/state_machine/`, ADR 010)

- `State` (extends `Node`) có các hàm: `enter(previous: StringName, data: Dictionary)`, `exit()`, `handle_input(event: InputEvent)`, `update(delta: float)`, `physics_update(delta: float)`. Có thuộc tính `machine` trỏ về `StateMachine` cha.
- `StateMachine` (extends `Node`):
  - `@export initial_state: NodePath`; tự gom các `State` con theo tên node.
  - `transition_to(state_name: StringName, data: Dictionary = {})`.
  - Thuộc tính `current_state`, signal `state_changed(from: StringName, to: StringName)`.
  - Chuyển tiếp `_unhandled_input`, `_process`, `_physics_process` xuống state hiện tại.
  - Lưu lịch sử 32 lần chuyển gần nhất (`get_history()`) để debug và test.
  - Lần vào `initial_state` lúc `_ready` cũng tính là một lần chuyển: `enter(&"", {})`, phát `state_changed(&"", initial)` và ghi vào lịch sử (làm rõ khi viết T5, spec trước đó không nói).
  - `get_history()` trả mảng bản sao các Dictionary `{"from": StringName, "to": StringName}`, cũ nhất ở đầu.

**FR5. Test** (ADR 007)

- gdUnit4 cài ở `addons/gdUnit4/` (phiên bản theo Q1). Thư mục `tests/unit/` và `tests/integration/`.
- Lệnh chạy toàn bộ test headless trả mã thoát 0 khi xanh, khác 0 khi có test hỏng, và xuất báo cáo JUnit XML vào `reports/`.

**FR6. Lint** (ADR 008)

- `requirements-dev.txt` ghim `gdtoolkit==4.8.*`. `.venv` tạo bằng Python ≥ 3.11.
- `gdlintrc` ở gốc repo.
- `gdlint` và `gdformat --check` chạy trên `src/` và `tests/` (không quét `addons/`).

**FR7. CI và tài liệu**

- `.github/workflows/ci.yml` chạy khi có PR và khi push vào `main`, trên Ubuntu. Các bước:
  1. Checkout có LFS.
  2. Tải Godot từ GitHub release đúng phiên bản ghim, kiểm SHA512, có cache.
  3. Import headless.
  4. Chạy test.
  5. Chạy lint.
  6. Tải báo cáo JUnit lên artifact.
- `AGENTS.md` cập nhật lệnh đã chạy thử thật trên máy dev.

## Business Rules

- **BR1.** Gọi `transition_to` với tên không tồn tại: báo lỗi (`push_error`), giữ nguyên state, không phát `state_changed`.
- **BR2.** Gọi `transition_to` với chính state hiện tại: không làm gì, trừ khi truyền `data` có khóa `"force_reenter": true`. Khi đó state gọi `exit` rồi `enter` lại (Q3).
- **BR3.** Gọi `transition_to` ngay trong `enter` hoặc `exit` của một lần chuyển khác: lần chuyển mới được xếp hàng và chạy sau khi lần hiện tại xong, giữ thứ tự gọi. Không có đệ quy.
- **BR4.** Thứ tự một lần chuyển: `exit()` của state cũ → cập nhật `current_state` → `enter()` của state mới → phát `state_changed`.
- **BR5.** `initial_state` rỗng hoặc trỏ sai: báo lỗi khi `_ready`; máy không chạy state nào cho tới lần `transition_to` hợp lệ đầu tiên.
- **BR6.** Mỗi công cụ được ghim phiên bản chính xác ở đúng một chỗ: Godot ở file `.godot-version` (ví dụ `4.8-stable`), gdUnit4 ở `addons/gdUnit4/plugin.cfg`, gdtoolkit ở `requirements-dev.txt`. CI đọc từ chính các file đó. `config/features` trong `project.godot` phải khớp major.minor với `.godot-version`.

## Permissions

Không áp dụng: game chơi đơn, không có tài khoản hay phân quyền. CI chỉ dùng `GITHUB_TOKEN` mặc định, chỉ có quyền đọc.

## Integrations

- **gdUnit4:** plugin trong repo.
- **gdtoolkit:** PyPI, cài trong `.venv`.
- **Git LFS.**
- **GitHub Actions:** repo public nên phút chạy miễn phí. Godot tải từ `github.com/godotengine/godot/releases`.

## Non Functional Requirements

- **NFR1.** Toàn bộ test của F0 chạy headless dưới 60 giây trên máy dev.
- **NFR2.** CI xong dưới 10 phút khi đã có cache.
- **NFR3.** Import headless không có lỗi. Các cảnh báo từ `addons/` (bên thứ ba) được liệt kê riêng, không tính là lỗi.
- **NFR4.** Không commit `.godot/`, `.venv/`, `reports/`.

## Acceptance Criteria

- **AC1.** Import headless bằng đúng phiên bản Godot đã ghim không có lỗi. Chạy `main.tscn` hiện nhãn có văn bản tiếng Việt lấy từ key `ui.boot.title`. Các project setting ở FR1 đọc ra đúng giá trị.
- **AC2.** InputMap có đúng 11 action ở FR2; mỗi action có ít nhất 1 sự kiện bàn phím và 1 sự kiện tay cầm.
- **AC3.** Bốn autoload tồn tại đúng thứ tự FR3; `EventBus` có đúng 11 signal với tên và số tham số như FR3.
- **AC4.** `StateMachine` thỏa FR4 và BR1–BR5.
- **AC5.** Lệnh test trả mã 0 khi mọi test xanh, khác 0 khi có ít nhất một test hỏng, và sinh file JUnit XML.
- **AC6.** `gdlint` và `gdformat --check` sạch trên `src/` và `tests/`. Một file vi phạm quy ước đặt tên làm `gdlint` trả mã khác 0.
- **AC7.** Workflow CI chạy trên PR của F0 và xanh. Một commit thử làm hỏng test thì CI đỏ (commit thử không được merge).

## Out Of Scope

- Hành vi của `Settings`, `ContentDB`, `GameState` (F5, F8, F9).
- Các autoload còn lại: `ZoneStateMachine`, `AudioDirector`, `FeedbackDirector`, `SaveSystem` (F3, F5, F6).
- Remap phím trong game. Hiển thị icon nút theo thiết bị.
- Export bản build (Windows/macOS/Linux) và ký app.
- Mọi asset hình hay âm thanh, trừ font mặc định của Godot.

## Câu hỏi chờ duyệt (đều có mặc định)

**Q1. gdUnit4 với Godot 4.8 (ảnh hưởng ADR 001 và 007).**
Hiện trạng đã kiểm ngày 15/12/2026:

- Theo bảng tương thích trong README của gdUnit4 (repo đã chuyển sang `godot-gdunit-labs/gdUnit4`), bản ổn định **v6.2.3** chỉ hỗ trợ tới **Godot 4.7.1**.
- Bản **v7.0.0** đang ở nhánh master, ghi hỗ trợ "4.7, 4.7.1, 4.8.dev7", nhưng chưa phát hành.

Phương án:

- (a) Godot 4.8 + gdUnit4 v6.2.3, chưa được xác nhận tương thích.
- (b) Godot 4.8 + gdUnit4 master, ghim theo commit; không ổn định.
- (c) Godot **4.7.2** + gdUnit4 v6.2.3, khớp bảng tương thích. Đây là đường lui đã ghi trong ADR 001.
- (d) Đổi sang GUT 9.7.1.

_Mặc định:_ T1 thử (a) trong tối đa nửa ngày, bằng smoke test và một test có scene runner giả lập input. Đạt thì giữ (a). Không đạt thì chuyển sang (c) và viết ADR 011 "Ghim Godot 4.7.2", thay thế phần phiên bản của ADR 001. Khi gdUnit4 v7 phát hành thì nâng lên 4.8.

**Q2. Gán phím mặc định.** _Mặc định:_ theo bảng FR2.

**Q3. Ngữ nghĩa StateMachine.** _Mặc định:_ theo BR1–BR5. Chuyển sang chính state hiện tại thì không làm gì, trừ khi có `force_reenter`; chuyển trong lúc `enter`/`exit` thì xếp hàng.

**Q4. CI chạy trên Ubuntu, dev chạy trên macOS.** _Mặc định:_ CI chỉ dùng Linux. Cảnh báo riêng của macOS kiểm tay ở máy dev.

**Q5. `Settings`, `ContentDB`, `GameState` là khung rỗng.** _Mặc định:_ đúng vậy; F0 chỉ đăng ký thứ tự nạp.

**Q6. Điều kiện chặn trước khi code.** Bạn cần cài:

```bash
brew install --cask godot
```

```bash
brew install git-lfs && git lfs install
```

Lưu ý: cask `godot` có thể cài bản mới nhất chứ không đúng bản đã ghim. _Mặc định:_ tải đúng `Godot_v4.8-stable_macos` (hoặc 4.7.2 nếu Q1 rơi vào phương án c) từ GitHub release của Godot vào `/Applications`, rồi đặt biến `GODOT_BIN`.
