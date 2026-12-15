# ADR 011: Chuyển sang công nghệ web (Phaser + TypeScript)

- Status: **Proposed** (chờ người dùng duyệt; người dùng đã đồng ý hướng đi ngày 2026-12-15, chưa duyệt văn bản này)
- Date: 2026-12-15
- Người đề xuất: PM (Claude)
- Thay thế: ADR 001 (engine), ADR 007 (test), ADR 008 (lint). Sửa một phần: ADR 002, 003, 004, 005, 006. Giữ nguyên: ADR 009, 010 (khái niệm, đổi cách viết).

## Context
Godot nặng với người dùng (cài đặt, editor, build wasm 30 MB). Người dùng muốn bản nhẹ, chơi ngay trên trình duyệt. ADR 001 đã xét phương án web và loại vì phải tự dựng đèn 2D, normal map và nhạc đồng bộ. Khảo sát lại 15/12/2026: **Phaser 4.3.0** (npm `latest`) có sẵn `LightsManager`/`Lighting` (đèn 2D, normal map), `filters/` (hậu kỳ theo node hoặc camera), Arcade Physics, Web Audio, gamepad, camera có follow và lerp. Các thứ phải tự viết còn lại: shader LUT/grain/chromatic aberration, nhạc 4 stem đổi lớp theo phách.
Phiên bản đã kiểm bằng `npm view`: phaser 4.3.0, vite 8.4.3, vitest 5.1.2, eslint 10.17.0, prettier 3.10.3, playwright 1.66.0, Node 22.

## Options
1. **Phaser 4 + TypeScript + Vite** (đề xuất): có sẵn đèn, normal map, filter, camera, input; kiểu tĩnh; test chạy Node.
2. **PixiJS + tự dựng**: nhẹ hơn nhưng phải tự viết camera, vật lý, âm thanh, đèn. Tốn thêm vài tuần.
3. **Giữ Godot, chỉ xuất web**: đã làm thử, file 30 MB, không giải quyết nhu cầu "nhẹ", vẫn phải cài editor.

## Decision
Phương án 1.
- **Engine:** Phaser `4.3.0` ghim chính xác trong `package.json` (không dùng `^`). Đường lui: Phaser 3.90.x nếu Phaser 4 có lỗi chặn trong 2 tuần đầu M0–M1.
- **Ngôn ngữ:** TypeScript `strict` bật hết (`noImplicitAny`, `noUncheckedIndexedAccess`). Phiên bản TypeScript chốt ở task đầu M0 theo bản chạy được với Vite.
- **Build/chạy:** Vite; `npm run dev`, `npm run build` ra `dist/` tĩnh, không cần server riêng.
- **Test:** Vitest cho logic thuần (tuning, state machine, ZoneStateMachine, boss timeline). Logic vật lý và mô phỏng viết tách khỏi Phaser để chạy tất định theo tick cố định 60 Hz trong Node. Playwright chạy game thật trong Chromium cho ca tích hợp, ca hình ảnh (ảnh chụp) và ca "kiểm tay" được tự động hóa một phần. Quy ước tên test giữ nguyên: tên chứa mã ca (`F1-TC-04`).
- **Lint/format:** ESLint (typescript-eslint, quy tắc `no-magic-numbers` cho thư mục gameplay) + Prettier. Đây là cách giữ luật "không magic number gameplay" thành lệnh tự động như `test_no_gameplay_literals.gd` cũ.
- **Dữ liệu (sửa ADR 006):** JSON trong `data/` (tuning, enemy, boss, zone, letters), có kiểu TypeScript tương ứng trong `src/data_types/` và hàm `validate()` kiểm khi nạp. Không còn `.tres`.
- **Input (sửa ADR 004):** bảng `action → [phím, nút tay cầm, trục]` trong `data/input_map.json`; gameplay chỉ đọc action qua lớp `Input` của dự án, vẫn có `InputBuffer`. Cấm đọc phím trực tiếp ngoài lớp này (kiểm bằng ESLint).
- **Độ phân giải (sửa ADR 005):** thế giới 1920×1080, `Scale.FIT` giữ tỉ lệ 16:9, letterbox khi cửa sổ khác tỉ lệ.
- **Ánh sáng và hậu kỳ (sửa ADR 003):** sprite vẫn theo cặp `<name>_albedo.png` + `<name>_normal.png`; dùng `LightsManager` của Phaser cho đèn lồng và đèn ga; hậu kỳ (LUT, grain, vignette, chromatic aberration, bloom) bằng filter/shader tự viết, mỗi hiệu ứng có cờ tắt.
- **Nhạc (sửa ADR 002):** Web Audio: 4 stem chạy đồng bộ theo `AudioContext.currentTime`, đổi lớp bằng gain ramp, lượng tử hóa theo phách/ô nhịp. API ngữ nghĩa của `AudioDirector` ở architecture.md §6 giữ nguyên. Rủi ro là trình duyệt chặn phát tới khi có thao tác người dùng, nên cần màn "bấm để bắt đầu".
- **Lưu game:** `localStorage` (key `sleepdeliver.save.0`), JSON có `version`, thay `user://save_0.json`.
- **Giao tiếp và thực thể (ADR 009, 010):** `EventBus` là một `EventEmitter` có kiểu (danh sách sự kiện giữ nguyên 11 cái); `StateMachine` + `State` là lớp TypeScript; component là lớp thuần gắn vào thực thể.
- **Văn bản:** `localization/text.csv` giữ nguyên, nạp lúc chạy.
- **Đóng gói:** `dist/` đẩy lên artifact để chơi thử; CI (GitHub Actions) chạy lint, type-check, Vitest, build, Playwright.

## Consequences
- Code F0 và F1a bằng GDScript (68 test) bị thay bằng bản TypeScript. Công thức nhảy, coyote, buffer và các ca TC trong `f01a-lam-movement/spec.md` giữ nguyên; spec chỉ đổi phần thuật ngữ engine (xem task M0-T1).
- Người dùng không cần cài gì để chơi. Người dùng cần Node 22 chỉ khi muốn tự chạy `npm run dev`.
- Phải tự viết LUT/grain/CA và hệ nhạc stem; thêm spike rủi ro ở đầu F2 (hậu kỳ) và F6 (nhạc).
- Port console không còn là đường lui; đóng gói desktop sau này qua Electron/Tauri (ngoài slice).
- Khi ADR này được duyệt, ADR 001, 007, 008 chuyển thành "Superseded by 011"; ADR 002–006 thêm dòng "Amended by 011".
