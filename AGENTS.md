# Người Đưa Thư Của Giấc Ngủ — AGENTS.md

Game 2D action-exploration (metroidvania nhẹ), Godot 4.8. Đợt hiện tại: **vertical slice** Khu 1 Ga Tàu Mưa + boss Người Soát Vé Không Mặt.

File này chỉ ghi phần **riêng của dự án**. Quy trình Spec Driven Development (SPDD) chung vẫn áp dụng đầy đủ: Discovery → Spec → Tasks → Implementation → Validation, không bỏ giai đoạn; không code khi spec và tasks chưa được duyệt; mỗi AC có ca kiểm thử; test đỏ → code → xanh. Khi xung đột về đường dẫn hoặc quy ước kỹ thuật, file này thắng.

## Luôn làm
- Giao tiếp bằng tiếng Việt. Tên định danh trong code bằng tiếng Anh, tra theo [`docs/glossary.md`](docs/glossary.md); thuật ngữ mới phải thêm vào glossary trong cùng PR.
- Tham chiếu GDD theo heading (ví dụ "GDD §Các khu vực > 1. Ga Tàu Mưa"), không chép lại GDD.
- Trước khi sửa symbol đã có: grep nơi tham chiếu và báo blast radius.
- Cập nhật spec trước khi sửa code.

## Không bao giờ
- Thêm cơ chế, nhân vật hay khu vực ngoài GDD ([`docs/game_design.md`](docs/game_design.md)).
- Code phần ngoài phạm vi slice (Khu 2–6, trùm cuối, câu cá, máy hát, hậu game). Chỉ chừa chỗ theo architecture.md §10.
- Đặt magic number gameplay trong code: mọi thông số nằm trong `data/` (ADR 006).
- Đọc phím trực tiếp: chỉ đọc action của InputMap (ADR 004).
- Làm trái ADR đã Accepted; đổi quyết định thì viết ADR mới.

## Nguồn sự thật (theo thứ tự)
1. `docs/vision/` — [business_overview.md](docs/vision/business_overview.md); GDD gốc ở `docs/game_design.md`
2. `docs/architecture/` — [architecture.md](docs/architecture/architecture.md), [ADR](docs/architecture/decisions/README.md)
3. `docs/product/` — [backlog feature](docs/product/backlog.md)
4. `docs/features/<feature>/spec.md`; feature lớn thì `docs/features/<feature>/<lát>/spec.md`
5. `tasks.md`, 6. `validation.md` cùng thư mục

Đặt tên thư mục feature theo `fNN-<ten-ngan>`, ví dụ `docs/features/f01-movement-camera/`.

## Môi trường
| Công cụ | Phiên bản | Ghi chú |
| --- | --- | --- |
| Godot | **4.8-stable**, ghim cứng (ADR 001) | Đặt biến `GODOT_BIN`; macOS mặc định `/Applications/Godot.app/Contents/MacOS/Godot` |
| gdUnit4 | bản tương thích 4.8, cài trong `addons/gdUnit4/` (ADR 007) | Xác nhận ở task đầu F1 |
| gdtoolkit | `4.8.*` trong `.venv/` (ADR 008) | `python3 -m venv .venv && .venv/bin/pip install -r requirements-dev.txt` |
| Git LFS | bắt buộc cho ảnh, audio, font (`.gitattributes`) | `brew install git-lfs && git lfs install` |

## Lệnh
> Đã chạy thật trong F0 (Linux x86_64, Godot 4.8-stable). Lệnh nào khác thực tế thì sửa file này trong cùng PR.

```bash
# Chạy game / mở editor
"$GODOT_BIN" --path .
"$GODOT_BIN" --path . -e
# Import tài nguyên (headless); script kiểm log không có ERROR (bỏ qua addons/)
"$GODOT_BIN" --headless --path . --import
GODOT_BIN="$GODOT_BIN" ./tools/check_import.sh
# Toàn bộ test (gdUnit4, headless); thoát khác 0 nếu có test đỏ hoặc không có test nào chạy
GODOT_BIN="$GODOT_BIN" ./tools/run_tests.sh
# Một thư mục hoặc file test
GODOT_BIN="$GODOT_BIN" ./tools/run_tests.sh res://tests/unit/core
# Kiểm thời gian test, runner bắt được test đỏ, phiên bản công cụ
./tools/check_timing.sh
GODOT_BIN="$GODOT_BIN" ./tools/check_test_runner.sh
./tools/check_versions.sh
# Lint và format (cần .venv: python3.11 -m venv .venv && .venv/bin/pip install -r requirements-dev.txt)
./tools/check_lint.sh
.venv/bin/gdlint src tests
.venv/bin/gdformat --check src tests
```

Lưu ý: không dùng thẳng `addons/gdUnit4/runtest.sh`. Nó từ chối chạy headless nếu thiếu `--ignoreHeadlessMode` và trả mã 0 khi không tìm thấy test nào; `tools/run_tests.sh` đã xử lý hai điều đó và thêm `--fixed-fps 60` (mỗi frame đúng một tick vật lý, chạy nhanh và tất định; test vật lý đếm tick bằng `await get_tree().physics_frame`). Báo cáo JUnit nằm ở `reports/report_N/results.xml`.

## Quy ước code
- GDScript có kiểu đầy đủ; project setting "Untyped Declaration" = Error.
- File và thư mục `snake_case`; `class_name` `PascalCase`; hằng `UPPER_SNAKE`; signal ở thì quá khứ (`boss_defeated`), lệnh có đuôi `_requested`.
- Scene và script nằm cùng thư mục tính năng trong `src/` (architecture.md §2). Class Resource dữ liệu ở `src/data_types/`, bản thể `.tres` ở `data/`.
- Giao tiếp liên hệ thống qua `EventBus` (ADR 009). Thực thể dùng `StateMachine` + component (ADR 010).
- Sprite luôn đi cặp `<name>_albedo.png` + `<name>_normal.png` (ADR 003).
- Văn bản người chơi thấy luôn đi qua key trong `localization/text.csv`, không viết chuỗi cứng.

## Test
- Unit ở `tests/unit/`, tích hợp (scene runner) ở `tests/integration/`, cấu trúc giống `src/`. Tên file `test_<đối_tượng>.gd`.
- Mỗi ca trong `validation.md` có mã (ví dụ `F3-TC-04`); tên hàm test chứa mã ca: `test_f3_tc_04_parry_inside_window()`.
- Ca cảm giác (camera, nhạc, ánh sáng) ghi "kiểm tay" kèm bước làm; không coi là đạt khi chưa chạy.

## Git
- `main` là nhánh chính. Mỗi phase hoặc feature làm trên nhánh riêng (`phase-N/<tên>` hoặc `feature/fNN-<tên>`), merge qua PR sau khi người dùng duyệt.
- Không commit `.godot/`, `.venv/`, file export.
- Kiểm phạm vi ảnh hưởng trước khi commit.
