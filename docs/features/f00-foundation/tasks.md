# F0 — Tasks

- Trạng thái: **Đã duyệt** (2026-12-15)
- Spec: [spec.md](spec.md). Ca kiểm thử: [validation.md](validation.md).
- Điều kiện chặn: đã cài Godot đúng phiên bản và git-lfs (spec Q6).
- Làm tuần tự T1 → T6, vì T1 dựng công cụ test mà các task sau cần. T4 và T5 không chung file nhưng đều nhỏ, nên làm luôn, không tách subagent.
- Mỗi task đi đúng vòng: viết test cho các ca → chạy thấy **đỏ** → code → **xanh** → lint file đã sửa → chạy lại toàn bộ test.

## T1. Khung project + gdUnit4 + kiểm runner (spike Q1)

- **Làm:**
  - Tạo `.godot-version`, `project.godot` tối thiểu, `addons/gdUnit4/` (v6.2.3), `tests/unit/`, `tests/integration/`.
  - Tạo `tests/unit/test_smoke.gd`.
  - Tạo `tools/fixtures/failing_test/test_always_fails.gd`, nằm ngoài `tests/` nên không chạy trong lần chạy thường.
  - Tạo script `tools/check_test_runner.sh`: chạy runner trên thư mục fixture và mong đợi mã thoát khác 0.
  - Cập nhật `.gitignore` (`reports/`).
- **Spike Q1:**
  1. Chạy smoke test và một test scene runner tối thiểu (giả lập nhấn `ui_accept`) trên Godot 4.8.
  2. Nếu không đạt sau tối đa nửa ngày: DỪNG, báo người dùng, soạn ADR 011 (Proposed) để lùi về 4.7.2.
- **Đỏ trước:** chạy runner khi chưa có smoke test thì không có test nào và runner phải báo lỗi; chạy fixture thì phải ra mã khác 0.
- **Ca:** F0-TC-22, F0-TC-23, F0-TC-29, F0-TC-30.
- **Xong khi:** các ca trên xanh và ghi được kết luận spike (giữ 4.8 hay lùi).
- **Kết quả (2026-12-15): GIỮ Godot 4.8, không cần ADR 011.** gdUnit4 v6.2.3 chạy smoke test và test scene runner mô phỏng `ui_accept` đạt trên Godot 4.8-stable (Linux x86_64, cả headless lẫn xvfb). Phát hiện khi làm:
  - `runtest.sh` từ chối chạy headless nếu thiếu `--ignoreHeadlessMode`. Test mô phỏng input vẫn đạt vì scene runner đẩy sự kiện thẳng vào cây node.
  - Runner trả mã 0 khi không tìm thấy test nào. Vì vậy `tools/run_tests.sh` bọc runner và trả mã 2 nếu JUnit XML không có test.
  - Thời gian tổng trong JUnit XML luôn là 0.000, nên `tools/check_timing.sh` cộng thời gian từng testsuite.
  - Lệnh test chuẩn thành `./tools/run_tests.sh [res://thu_muc]`; T6 cập nhật AGENTS.md.

## T2. Lint

- **Làm:**
  - Tạo `requirements-dev.txt` (`gdtoolkit==4.8.*`) và `gdlintrc` (loại `addons/`).
  - Tạo `tools/fixtures/lint_bad.gd` (tên hàm sai quy ước).
  - Tạo script `tools/check_lint.sh`: lint `src/` và `tests/` phải sạch, lint fixture phải ra mã khác 0.
  - Tạo `.venv` bằng `python3.11`.
- **Đỏ trước:** chạy `tools/check_lint.sh` khi chưa cài gdtoolkit thì thất bại.
- **Ca:** F0-TC-24, F0-TC-25.
- **Xong khi:** các ca xanh; smoke test của T1 qua lint.

## T3. Cấu hình project, InputMap, scene gốc, bản địa hóa

- **Làm:**
  - Hoàn thiện `project.godot` theo FR1 và FR2.
  - Tạo `src/main/main.tscn` và `main.gd`.
  - Tạo `localization/text.csv` với key `ui.boot.title`.
  - Tạo script `tools/check_versions.sh` (BR6).
- **Test:**
  - `tests/unit/project/test_project_settings.gd`
  - `tests/unit/project/test_input_map.gd`
  - `tests/integration/main/test_main_scene.gd`
- **Ca:** F0-TC-01 → F0-TC-08, F0-TC-31.
- **Xong khi:** các ca tự động xanh. Ca kiểm tay F0-TC-05 đã chạy và ghi kết quả.

## T4. Autoload + EventBus

- **Làm:**
  - Tạo `src/autoload/event_bus.gd` (11 signal), `settings.gd`, `content_db.gd`, `game_state.gd` (khung rỗng).
  - Đăng ký autoload theo thứ tự trong `project.godot`.
- **Test:** `tests/unit/autoload/test_autoloads.gd`, `tests/unit/autoload/test_event_bus.gd`.
- **Ca:** F0-TC-09 → F0-TC-11.
- **Xong khi:** các ca xanh.

## T5. StateMachine + State

- **Làm:** tạo `src/core/state_machine/state_machine.gd` và `state.gd`.
- **Test:**
  - `tests/unit/core/test_state_machine.gd`
  - State giả trong `tests/unit/core/fakes/` để ghi lại thứ tự gọi hàm.
- **Ca:** F0-TC-12 → F0-TC-21.
- **Xong khi:** các ca xanh.

## T6. CI + cập nhật AGENTS.md

- **Làm:**
  - Tạo `.github/workflows/ci.yml` theo FR7, đọc phiên bản từ `.godot-version` và có cache.
  - Sửa mục "Lệnh" trong `AGENTS.md` theo lệnh đã chạy thật ở T1–T3.
- **Ca:**
  - F0-TC-26, F0-TC-28: kiểm tay trên tab Actions của PR F0.
  - F0-TC-27: kiểm tay trên nhánh tạm `ci-check/f00-red`, xóa sau khi kiểm, không merge.
- **Xong khi:** CI xanh trên PR F0 và đã thấy CI đỏ trên nhánh tạm.
