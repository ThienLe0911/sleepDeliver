# F0W — Nền tảng web (mốc M0)

- Trạng thái: **Đã duyệt** (người dùng duyệt 2026-12-15, kèm mặc định Q1–Q3)
- Ngày: 2026-12-15
- Thay thế: [F0](../f00-foundation/spec.md) (bản Godot, đã xong, sẽ bị gỡ). Kiến trúc: [architecture.md](../../architecture/architecture.md) (cập nhật ở T1). ADR: 011 (chủ đạo), 004, 005, 006, 009, 010.
- Feature nhỏ (7 AC, 6 task): không chia lát.

## Goal
Có dự án web chạy được trên trình duyệt, kèm test, lint, CI và cách đưa bản build lên để người dùng chơi bằng link. Dựng sẵn khung dùng chung: `EventBus`, `StateMachine`, lớp `Input` theo action, nạp dữ liệu JSON có kiểm tra. Không có hành vi gameplay (Lam bắt đầu từ M1).

## Business Context
Hạ tầng, người chơi không thấy. Làm xong M0 thì M1 (Lam di chuyển) viết được test đỏ đầu tiên và người dùng chơi thử được ngay trên trình duyệt.

## Functional Requirements
**FR1. Project.** `package.json` ghim chính xác Phaser 4.3.0, Vite, TypeScript strict, Vitest, ESLint, Prettier, Playwright. Lệnh: `npm run dev | build | test | lint | typecheck | e2e`. Node 22 ghi trong `.nvmrc` và `engines`.
**FR2. Màn hình.** Canvas logic 1920×1080, `Scale.FIT`, canh giữa, nền đen ngoài vùng game. Màn "Bấm để bắt đầu" (cần cho Web Audio và focus phím) rồi vào scene `Main` hiện nhãn lấy từ key `ui.boot.title` trong `localization/text.csv` (locale `vi`).
**FR3. Input.** `data/input_map.json` khai báo 11 action như bảng của F0 FR2 (phím và nút tay cầm, deadzone 0,2). Lớp `src/core/input/actions.ts` cung cấp `isDown`, `justPressed`, `justReleased`, `axis` theo action và theo tick vật lý. Gameplay không đọc phím trực tiếp.
**FR4. EventBus.** `src/autoload/event_bus.ts`: emitter có kiểu với đúng 11 sự kiện của F0 FR3 (cùng tên và tham số, tên camelCase tương ứng).
**FR5. Dữ liệu.** `src/core/data/` nạp JSON từ `data/`, kiểm bằng `validate()` và báo lỗi có tên file và trường sai. `ContentDB` giữ chỗ cho tra cứu theo id. `Settings` và `GameState` là khung rỗng (`Settings` lưu `localStorage`).
**FR6. StateMachine.** `src/core/state_machine/`: `StateMachine` + `State` theo ADR 010; chuyển state gọi `exit` rồi `enter`, một lần mỗi tick, tự chuyển sang chính nó chỉ khi `forceReenter`; yêu cầu chuyển trong `enter` được xếp hàng và xử lý sau.
**FR7. Chất lượng.** ESLint cấm `no-magic-numbers` trong `src/player`, `src/combat`, `src/enemies`, `src/bosses` (hằng số gameplay phải đến từ `data/`), cấm `KeyboardEvent`/`keyboard.addKey` ngoài `src/core/input/`. CI (GitHub Actions) chạy typecheck, lint, Vitest, build, Playwright.
**FR8. Đưa lên chơi.** `npm run build` ra `dist/` tĩnh; `tools/publish_web.md` ghi cách đưa `dist/` lên artifact.

## Acceptance Criteria
- **AC1.** `npm ci && npm run build` thành công, `dist/` chạy bằng server tĩnh, tổng dung lượng gửi đi (gzip) dưới 10 MB (nâng từ 3 MB ở ADR 012).
- **AC2.** Mở trang trong Chromium: có màn "Bấm để bắt đầu"; bấm xong thấy nhãn `ui.boot.title` đúng tiếng Việt; canvas luôn 16:9 khi đổi kích thước cửa sổ.
- **AC3.** Với từng action trong bảng, phím và nút tay cầm giả lập cho `isDown` đúng; `justPressed` chỉ đúng một tick; deadzone 0,2 lọc trục nhỏ.
- **AC4.** `EventBus` phát đúng tham số cho cả 11 sự kiện; người nghe nhận đúng một lần; gỡ đăng ký thì không nhận nữa.
- **AC5.** `validate()` từ chối JSON sai kiểu hoặc thiếu trường và nêu tên file và trường; JSON đúng thì qua.
- **AC6.** `StateMachine` đúng thứ tự `exit` → `enter`, chuyển state trong `enter` được xếp hàng, `forceReenter` hoạt động; một tick không chuyển quá một lần.
- **AC7.** Lint đỏ khi có số thô trong thư mục gameplay hoặc đọc phím ngoài lớp input; xanh trên mã nền. CI xanh trên nhánh.

## Out of Scope
Lam, camera, phòng chơi (M1–M2); ánh sáng và hậu kỳ (M3); nhạc (M6); save thật (M5); deploy GitHub Pages (chỉ ghi cách dùng artifact).

## Câu hỏi chờ duyệt
- **Q1.** Gỡ toàn bộ code Godot (`src/**/*.gd`, `*.tscn`, `project.godot`, `addons/`, `tools/*.sh`, `.venv`) trong T1? *Mặc định:* gỡ, lịch sử git vẫn giữ.
- **Q2.** Giữ `docs/features/f00-foundation` và `f01-movement-camera` làm tài liệu? *Mặc định:* giữ, thêm dòng "bản Godot, đã thay bởi ADR 011"; spec F1a và F1b viết lại cho TypeScript ở M1 và M2.
- **Q3.** Đặt Phaser 4.3.0 làm mặc định, lui về 3.90.x nếu có lỗi chặn? *Mặc định:* đồng ý.
