# F2b — Tasks

- Trạng thái: **Đã duyệt** (2026-12-15, mặc định Q1–Q6).
- Spec: [spec.md](spec.md). Ca kiểm thử: [validation.md](validation.md). Chia lát: [overview](../overview.md).
- Làm tuần tự T1 → T6. Mỗi task: viết test → **đỏ** → code → **xanh** → `npm run lint` → `npm test` (và `npm run e2e` ở T1, T3–T6).
- Test hành vi dùng tuning dựng trong test; so điểm ảnh trên canvas thật bằng Playwright (chụp bằng `page.screenshot`, đọc điểm ảnh trong Node).
- Blast radius: thêm file mới; sửa `main_scene.ts` (gắn `PostFx`), `src/data_types/room.ts` không đổi, `eslint.config.js` không đổi (đã có `src/visuals/` từ F2a), `glossary.md`, `architecture.md` §9. Test F0W, F1a, F1b, F2a phải vẫn xanh.

## T1. Spike: filter tùy chỉnh trên Phaser 4.3.0 — **xong** (2026-12-15)
- **Làm:** thử viết một filter shader tối thiểu (đảo màu) gắn vào `camera.filters.external`; thử tổ hợp filter có sẵn (`addVignette`, `addColorMatrix`, `addBlur`) trong Chromium headless; đọc mã Phaser để biết cách đăng ký filter mới. Ghi phát hiện vào `validation.md` mục Spike và chốt cách làm cho T2–T4 theo Q1.
- **Test:** `tests/e2e/postfx_spike.test.ts` (F2B-TC-30).
- **Xong khi:** biết chắc có chạy hay không; nếu phải rơi xuống đường lui thứ hai hay cần ADR, dừng và báo bạn.

## T2. Dữ liệu, validator, LUT placeholder, hàm CPU tham chiếu — **xong** (2026-12-15)
- **Làm:** `src/data_types/postfx_tuning.ts`, `data/visuals/postfx_tuning.json`; `tools/make_placeholder_luts.mjs` (3 LUT tất định) và thêm vào manifest; `src/visuals/lut.ts` (`applyLut`, `blendLut`, kẹp t); glossary.
- **Test:** `tests/unit/data_types/postfx_tuning.test.ts`, `tests/unit/visuals/lut.test.ts`.
- **Ca:** F2B-TC-08, 09, 10, 11.
- **Xong khi:** JSON thật hợp lệ; mỗi trường sai một ca fail nêu tên trường; LUT định danh không đổi màu; ba LUT tất định.

## T3. LUT filter và `PostFx` — **xong** (2026-12-15)
- **Làm:** filter LUT (hai LUT, trộn) theo kết quả T1; lớp `PostFx` (`src/visuals/post_fx.ts`) gắn/gỡ filter theo cờ, `setLutBlend`, đọc `?lut=`; gắn vào `MainScene`.
- **Test:** `tests/unit/visuals/post_fx_flags.test.ts` (logic cờ, filter giả), `tests/e2e/postfx_lut.test.ts`.
- **Ca:** F2B-TC-01, 02, 12, 13, 14.
- **Xong khi:** shader khớp hàm CPU ở t = 0, 0.5, 1; tắt `lut` thì filter biến mất.

## T4. Grain, vignette, chromatic aberration — **xong** (2026-12-16)
- **Làm:** ba hiệu ứng theo T1 (có sẵn hay tự viết); grain tất định theo tick.
- **Test:** `tests/e2e/postfx_basic.test.ts`.
- **Ca:** F2B-TC-03, 04, 05, 06, 07.
- **Xong khi:** các ca xanh; đột biến: dùng `Math.random` cho grain, đặt độ mạnh 0 thay vì gỡ filter khi tắt cờ.

## T5. Bloom — **xong** (2026-12-16)
- **Làm:** ngưỡng + blur + cộng theo T1; thứ tự chuỗi FR7.
- **Test:** `tests/e2e/postfx_bloom.test.ts`.
- **Ca:** F2B-TC-15, 16.
- **Xong khi:** quanh nguồn sáng sáng hơn bản không bloom; vùng tối xa không đổi.

## T6. Cách ly letterbox/UI, tích hợp, kiểm tay — **xong phần tự động** (2026-12-16); chờ kiểm tay TC-31
- **Làm:** kiểm `LetterboxScene` và UI không có filter; cờ tắt hết = không filter; cập nhật `architecture.md` §9 và glossary; ảnh chụp `test-results/f2b-*.png`.
- **Test:** `tests/e2e/postfx_scope.test.ts`.
- **Ca:** F2B-TC-17, 18, 19; F2B-TC-31 (kiểm tay).
- **Xong khi:** các ca xanh; build dưới 3 MB; đợi người dùng chạy TC-31.
