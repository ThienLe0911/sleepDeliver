# F2a — Tasks

- Trạng thái: **Đã duyệt** (người dùng duyệt 2026-12-15, kèm mặc định Q1–Q9).
- Spec: [spec.md](spec.md). Ca kiểm thử: [validation.md](validation.md). Chia lát: [overview](../overview.md).
- Làm tuần tự T1 → T6. Mỗi task: viết test → chạy thấy **đỏ** → code → **xanh** → `npm run lint` → chạy lại toàn bộ test (`npm test`, và `npm run e2e` ở T1 và T6).
- Test hành vi dùng tuning dựng trong test (số cố định, không đọc JSON thật) để chỉnh số trong `data/` không làm vỡ test. Chỉ T2 đọc JSON thật.
- Blast radius: thêm file mới; sửa `main_scene.ts` (T1 spike rồi T6), `src/data_types/room.ts` (thêm `lights`, `visual`, tùy chọn, tương thích ngược), `eslint.config.js` (thêm `src/visuals/` vào `no-magic-numbers`), `src/main.ts` (đọc `?fx=`, `maxLights` vào config), `glossary.md`, `architecture.md` §2. Test F0W, F1a, F1b phải vẫn xanh.

## T1. Spike: một sprite có normal map sáng theo đèn — **xong** (2026-12-15; còn kiểm tay trên iPhone)
- **Làm:** `tools/make_placeholder_art.mjs` (tối thiểu một cặp), nạp `load.image(key, [albedo, normal])`, `lights.enable()`, một `Light` theo Lam, sprite `setLighting(true)`. Chụp ảnh bằng Playwright ở hai vị trí đèn. Ghi kết quả (chạy được/không, vấn đề thấy được) vào `validation.md` mục Spike. Kiểm tay trên iPhone nếu được.
- **Test:** `tests/e2e/lighting_spike.test.ts` (ca F2A-TC-35).
- **Xong khi:** điểm ảnh cạnh đèn sáng hơn điểm ảnh xa đèn trên cùng sprite; nếu không chạy, dừng và báo bạn theo Q9 (cần ADR mới), không tự đổi hướng.

## T2. Kiểu dữ liệu, validator, danh mục sprite, công cụ placeholder — **xong** (2026-12-15)
- **Làm:** `src/data_types/{parallax_tuning,light_tuning,rain_tuning}.ts` và `data/visuals/{parallax_rain_station,light_tuning,rain_tuning,sprite_manifest}.json` với số theo Q2–Q4; nạp danh mục kiểm đủ cặp (BR4); hoàn thiện `tools/make_placeholder_art.mjs` sinh bộ lớp nền, sàn, bệ, tường, cột đèn (tất định); `eslint.config.js` thêm `src/visuals/`; thêm glossary.
- **Test:** `tests/unit/data_types/{parallax_tuning,light_tuning,rain_tuning}.test.ts`, `tests/unit/tools/placeholder_art.test.ts`, `tests/unit/visuals/sprite_manifest.test.ts`.
- **Ca:** F2A-TC-04, 05, 06, 07, 08.
- **Xong khi:** JSON thật hợp lệ; mỗi trường sai một ca fail nêu tên trường; thiếu một file trong cặp thì báo đúng id và file.

## T3. Parallax thuần — **xong** (2026-12-15)
- **Làm:** `src/visuals/parallax.ts` (`parallaxOffset`, lặp ngang, tự cuộn).
- **Test:** `tests/unit/visuals/parallax.test.ts`.
- **Ca:** F2A-TC-01, 02, 03.
- **Xong khi:** các ca xanh; đột biến: đổi `1 − s` thành `s`, bỏ lặp ngang, bỏ tự cuộn.

## T4. Đèn lồng và ngân sách đèn — **xong** (2026-12-15)
- **Làm:** `src/visuals/lantern.ts` (`lanternState`), `src/visuals/light_budget.ts` (`selectLights`).
- **Test:** `tests/unit/visuals/lantern.test.ts`, `tests/unit/visuals/light_budget.test.ts`.
- **Ca:** F2A-TC-09, 10, 11, 12, 13, 14.
- **Xong khi:** các ca xanh; đột biến: bỏ đảo offset theo facing, giữ đèn xa thay vì gần, cắt mất đèn lồng.

## T5. Mưa tất định — **xong** (2026-12-15)
- **Làm:** `src/visuals/rain_field.ts` (bộ sinh số có seed; bước theo tick; quay vòng theo khung nhìn).
- **Test:** `tests/unit/visuals/rain_field.test.ts`.
- **Ca:** F2A-TC-15, 16, 17, 18.
- **Xong khi:** các ca xanh; đột biến: dùng `Math.random`, hạt không quay vòng, số hạt đổi theo thời gian.

## T6. Nối vào `MainScene`: lớp nền, đèn, mưa, cờ tắt, phòng thử — **xong** (2026-12-15; còn kiểm tay TC-30)
- **Làm:** `data/rooms/f02a_test_room.json`; `MainScene` dựng lớp nền (sprite hoặc `TileSprite` với `Blur` filter theo FR3), sàn và bệ bằng sprite có normal, đèn từ `lanternState` và `selectLights` mỗi tick, mưa vẽ từ `RainField`; cờ `parallaxBlur`/`lighting`/`rain` và tham số `?fx=`; đặt `window.__game.visuals` để test đọc trạng thái; cập nhật `architecture.md` §2 (`visuals/`) và glossary; lưu ảnh chụp `test-results/f2a-*.png`.
- **Test:** `tests/e2e/visuals.test.ts`.
- **Ca:** F2A-TC-19, 20, 21, 22, 23, 24 (tự động); F2A-TC-30 (kiểm tay).
- **Xong khi:** các ca xanh; ảnh chụp xem bằng mắt thấy đủ các lớp, đèn, mưa; bản build dưới 3 MB; đợi người dùng chạy TC-30.
