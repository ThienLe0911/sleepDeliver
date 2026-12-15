# F0 — Validation

- Trạng thái: **Đã duyệt**; F0 hoàn tất và được duyệt (2026-12-15)
- Spec: [spec.md](spec.md). Tasks: [tasks.md](tasks.md).
- Cột "Loại": **Tự động** = test gdUnit4 hoặc script trong `tools/`; **Kiểm tay** = người chạy theo bước và ghi kết quả. Ca kiểm tay không được coi là đạt khi chưa chạy.
- Tên hàm test chứa mã ca, ví dụ `test_f0_tc_13_transition_order()`.

## Ca kiểm thử

| Mã | AC / BR / NFR | Điều kiện / input | Kết quả mong đợi | Loại | Task |
| --- | --- | --- | --- | --- | --- |
| F0-TC-01 | AC1, NFR3 | `$GODOT_BIN --headless --path . --import` | Mã thoát 0; log không có dòng `ERROR` (cảnh báo từ `addons/` được liệt kê riêng) | Tự động (CI + script) | T3 |
| F0-TC-02 | AC1 | Đọc `ProjectSettings` | 1920×1080, `canvas_items`, `keep`, `hdr_2d = true`, physics 60, untyped declaration = Error, 8 tên collision layer đúng architecture.md §3 | Tự động | T3 |
| F0-TC-03 | AC1 | Scene runner nạp `main.tscn` | Có đủ node `WorldEnvironment`, `World`, `CameraRig`, `PostFX`(50), `Letterbox`(60), `UI`(100); nhãn boot có text khác chuỗi rỗng | Tự động | T3 |
| F0-TC-04 | AC1 (ca sai) | `tr("ui.boot.title")` với locale `vi`; thêm `tr("ui.boot.missing")` | Key có thật trả về văn bản tiếng Việt, **khác** chính key đó; key không tồn tại trả về nguyên key, chứng tỏ test phân biệt được | Tự động | T3 |
| F0-TC-05 | AC1 | Mở editor, chạy dự án (F5); kéo cửa sổ thành 1280×720 rồi 2560×1080 | Thấy nhãn tiếng Việt; giữ tỉ lệ 16:9, có viền đen ở 2560×1080, không méo | Kiểm tay | T3 |
| F0-TC-06 | AC2 | Liệt kê action không bắt đầu bằng `ui_` | Đúng 11 action, đúng tên FR2 | Tự động | T3 |
| F0-TC-07 | AC2 | Với mỗi action | Có ≥ 1 `InputEventKey` và ≥ 1 `InputEventJoypadButton` hoặc `InputEventJoypadMotion` | Tự động | T3 |
| F0-TC-08 | AC2 (ca sai) | Thêm action lạ `debug_x` vào bản sao danh sách mong đợi | Test so sánh tập hợp phát hiện chênh lệch (kiểm chính test, chạy một lần ở bước đỏ) | Tự động | T3 |
| F0-TC-09 | AC3 | Đọc các `autoload/*` trong ProjectSettings | Thứ tự đúng `EventBus`, `Settings`, `ContentDB`, `GameState`; cả bốn có trong cây khi chạy | Tự động | T4 |
| F0-TC-10 | AC3 | `EventBus.get_signal_list()` lọc signal tự khai báo | Đúng 11 signal, tên và số tham số khớp FR3 | Tự động | T4 |
| F0-TC-11 | AC3 (ca biên) | Liệt kê method do script `event_bus.gd` tự khai báo | Không có method nào (EventBus không có logic) | Tự động | T4 |
| F0-TC-12 | AC4 | Máy có state `a`, `b`; `initial_state = a`; thêm vào cây | `a.enter` được gọi một lần với `previous = &""`; `current_state == a` | Tự động | T5 |
| F0-TC-13 | AC4, BR4 | `transition_to(&"b")` | Thứ tự ghi nhận: `a.exit` → `current_state = b` → `b.enter(previous=&"a")` → `state_changed(a, b)` | Tự động | T5 |
| F0-TC-14 | AC4, BR1 (ca sai) | `transition_to(&"khong_co")` | Có lỗi được ghi (bắt bằng `assert_error`); `current_state` vẫn là `a`; không phát `state_changed` | Tự động | T5 |
| F0-TC-15 | AC4, BR2 | Đang ở `a`, gọi `transition_to(&"a")` | Không gọi `exit`/`enter`; không phát signal | Tự động | T5 |
| F0-TC-16 | AC4, BR2 | Đang ở `a`, gọi `transition_to(&"a", {"force_reenter": true})` | `a.exit` rồi `a.enter`; phát `state_changed(a, a)` một lần | Tự động | T5 |
| F0-TC-17 | AC4, BR3 | `b.enter` tự gọi `transition_to(&"c")`; từ `a` gọi `transition_to(&"b")` | Thứ tự: `a.exit`, `b.enter`, `state_changed(a,b)`, `b.exit`, `c.enter`, `state_changed(b,c)`; không có `enter` lồng nhau | Tự động | T5 |
| F0-TC-18 | AC4, BR5 (ca sai) | `initial_state` rỗng; rồi một máy khác có `initial_state` trỏ node không phải `State` | Có lỗi; `current_state == null`; `transition_to(&"a")` sau đó vẫn hoạt động | Tự động | T5 |
| F0-TC-19 | AC4, FR4 | Chạy 3 physics frame khi đang ở `a` | Chỉ `a.physics_update` được gọi, 3 lần; `b` không được gọi | Tự động | T5 |
| F0-TC-20 | AC4, FR4 (ca biên) | Thực hiện 33 lần chuyển | `get_history().size() == 32`; mục cũ nhất bị bỏ, mục mới nhất ở cuối | Tự động | T5 |
| F0-TC-21 | AC4, FR4 | `transition_to(&"b", {"x": 1})` | `b.enter` nhận đúng `data == {"x": 1}` | Tự động | T5 |
| F0-TC-22 | AC5 | Chạy lệnh test toàn bộ khi mọi test xanh | Mã thoát 0; có file JUnit XML trong `reports/` | Tự động (script) | T1 |
| F0-TC-23 | AC5 (ca sai) | `tools/check_test_runner.sh` chạy runner trên `tools/fixtures/failing_test/` | Runner trả mã khác 0; script trả 0 vì đúng mong đợi | Tự động (script) | T1 |
| F0-TC-24 | AC6 | `gdlint src tests` và `gdformat --check src tests` | Cả hai mã thoát 0 | Tự động (script) | T2 |
| F0-TC-25 | AC6 (ca sai) | `gdlint tools/fixtures/lint_bad.gd` | Mã thoát khác 0, báo lỗi quy ước đặt tên | Tự động (script) | T2 |
| F0-TC-26 | AC7 | Mở PR F0 | Workflow `ci` chạy đủ các bước FR7 và xanh | Kiểm tay | T6 |
| F0-TC-27 | AC7 (ca sai) | Nhánh tạm `ci-check/f00-red` sửa một assert cho sai, đẩy lên | Workflow đỏ ở bước test; xóa nhánh sau khi kiểm | Kiểm tay | T6 |
| F0-TC-28 | NFR2 | Chạy lại CI lần hai (đã có cache) | Tổng thời gian < 10 phút | Kiểm tay | T6 |
| F0-TC-29 | NFR1 | Đọc tổng thời gian trong JUnit XML | < 60 giây | Tự động (script) | T1 |
| F0-TC-30 | NFR4 | `git check-ignore .godot/x .venv/x reports/x` | Cả ba bị bỏ qua | Tự động (script) | T1 |
| F0-TC-31 | BR6 | `tools/check_versions.sh` | `config/features` trong `project.godot` khớp major.minor của `.godot-version`; CI tham chiếu `.godot-version`, không chép số phiên bản | Tự động (script) | T3 |

## Ma trận phủ AC

| AC | Ca |
| --- | --- |
| AC1 | TC-01, 02, 03, 04, 05 |
| AC2 | TC-06, 07, 08 |
| AC3 | TC-09, 10, 11 |
| AC4 | TC-12 → TC-21 |
| AC5 | TC-22, 23 |
| AC6 | TC-24, 25 |
| AC7 | TC-26, 27 |

## Tiêu chí "cảm giác"
Không áp dụng cho F0 (chưa có gameplay). Tiêu chí cảm giác bắt đầu từ F1: quán tính camera, độ nhạy nhảy.

## Kết quả chạy
Tổng kết: 30 test gdUnit4 xanh trong 0,24 giây; lint sạch; import sạch.

Môi trường chạy: container Linux x86_64, Godot 4.8-stable, gdUnit4 v6.2.3, gdtoolkit 4.8.0 (không phải máy macOS của người dùng).

| Ca | Kết quả | Ghi chú |
| --- | --- | --- |
| TC-22, 23, 29, 30 | Đạt (T1) | `tools/run_tests.sh`, `tools/check_test_runner.sh`, `tools/check_timing.sh`, `git check-ignore` |
| TC-24, 25 | Đạt (T2) | `tools/check_lint.sh`; kiểm cả nội dung lỗi `function-name` |
| TC-01 | Đạt (T3) | `tools/check_import.sh` |
| TC-02, 03, 04, 06, 07, 08 | Đạt (T3) | 13 test xanh |
| TC-09, 10, 11 | Đạt (T4) | Thứ tự autoload, 11 signal có kiểu, EventBus không có method |
| TC-12 → TC-21 | Đạt (T5) | Kiểm cả hai đột biến (bỏ `force_reenter`, bỏ hàng đợi): test đỏ đúng ca TC-16, TC-17 |
| TC-31 | Đạt (T6) | `tools/check_versions.sh` đạt; thử chép cứng số phiên bản vào `ci.yml` thì script đỏ |
| TC-26 | Đạt | PR #4, run 49503914379: mọi bước FR7 xanh, tổng 35 giây (cache lạnh) |
| TC-28 | Đạt | Run 49504549699 trúng cache Godot (`Cache hit for: godot-4.8-stable-linux-x86_64`), xanh trong 35 giây, xa dưới 10 phút. Trước đó cache chưa từng được lưu vì đường dẫn chứa `..`; đã sửa thành `~/godot-bin` |
| TC-27 | **Bỏ qua** (người dùng quyết định 2026-12-15) | Chưa thấy CI đỏ trên nhánh tạm. Bằng chứng gián tiếp: `tools/check_test_runner.sh` chạy trong CI và xác nhận runner trả mã khác 0 khi có test đỏ |
| TC-05 | **Kiểm tay: chạy trên Linux/xvfb, chưa chạy trên macOS** | Chạy `godot --rendering-driver opengl3 --resolution 1280x720` và `2560x1080` dưới xvfb, chụp màn hình: nhãn "Người Đưa Thư Của Giấc Ngủ" hiện đủ dấu; 1280×720 lấp đầy khung; 2560×1080 giữ 16:9 với viền đen hai bên (1920 px ở giữa), không méo. Người dùng nên chạy lại một lần trên máy thật (F5 trong editor) |
