# F1b — Tasks

- Trạng thái: **Đã duyệt** (2026-12-15).
- Spec: [spec.md](spec.md). Ca kiểm thử: [validation.md](validation.md). Chia lát: [overview](../overview.md).
- Làm tuần tự T1 → T6. Mỗi task: viết test → chạy thấy **đỏ** → code → **xanh** → `npm run lint` → chạy lại toàn bộ test (`npm test`, và `npm run e2e` ở T6).
- Test hành vi dùng tuning dựng trong test với số cố định (không đọc JSON thật), để chỉnh cảm giác trong `data/` không làm vỡ test. Chỉ T1 và T6 đọc JSON thật.
- Blast radius: thêm file mới; sửa `main_scene.ts` (T6), `src/data_types/room.ts` (thêm `cameraZones`, tương thích ngược: trường tùy chọn, phòng F1a không đổi), `eslint.config.js` (thêm `src/camera/`, `src/companion/` vào luật `no-magic-numbers`), `glossary.md`, `architecture.md` §2. Test F0W, F1a phải vẫn xanh.

## T1. `CameraTuning`, `CompanionBoTuning`, dữ liệu vùng camera, validator
- **Làm:** `src/data_types/camera_tuning.ts` và `data/camera/camera_tuning.json`; `src/data_types/companion_tuning.ts` và `data/companion/companion_bo.json`; thêm `cameraZones` vào `room.ts` (có `validate` cho rect và zoom); ESLint cho `src/camera/`, `src/companion/`; thêm vào glossary: `camera_rig`, `camera_zone`, `letterbox`, `look_ahead`, `smooth_damp`, `companion_bo`.
- **Test:** `tests/unit/data_types/camera_tuning.test.ts`.
- **Ca:** F1B-TC-20, F1B-TC-21.
- **Xong khi:** JSON thật pass validator; mỗi trường sai có một ca fail riêng nêu đúng tên trường.

## T2. `smoothDamp` và `CameraRig` theo Lam, giới hạn phòng
- **Làm:** `src/core/math/smooth_damp.ts` (công thức Q3, không magic number gameplay: hằng của công thức là hằng toán học đặt tên); `src/camera/camera_rig.ts` theo FR2 và FR4 (chưa có nhìn trước, vùng, zoom).
- **Test:** `tests/unit/camera/smooth_damp.test.ts`, `tests/unit/camera/camera_rig_follow.test.ts`.
- **Ca:** F1B-TC-01, 02, 03, 10, 11, 12.
- **Xong khi:** hội tụ không nảy qua đích; kẹp `bounds` đúng ở mọi vị trí Lam, kể cả `bounds` nhỏ hơn khung nhìn; không phụ thuộc FPS (cùng kết quả khi chia một tick thành hai nửa trong sai số cho phép là KHÔNG yêu cầu; chỉ yêu cầu tất định ở tick cố định).

## T3. Nhìn trước, `CameraZones`, zoom
- **Làm:** nhìn trước (FR3) trong `CameraRig`; `src/camera/camera_zones.ts` (`at(point)`, vùng nhỏ nhất thắng, BR5); `CameraRig` truy vấn vùng mỗi tick, áp `zoom` và `bounds` của vùng; kẹp `bounds` theo khung nhìn đã chia zoom.
- **Test:** `tests/unit/camera/camera_rig_look_ahead.test.ts`, `camera_zones.test.ts`, `camera_rig_zoom.test.ts`.
- **Ca:** F1B-TC-04, 05, 06, 13, 14, 15, 16.
- **Xong khi:** các ca xanh, kể cả vùng chồng nhau và ra/vào vùng liên tục.

## T4. `Letterbox` và sự kiện
- **Làm:** `src/camera/letterbox.ts` (FR6, tuyến tính, đảo chiều giữa chừng); `Letterbox` nghe `eventBus.letterboxRequested`; bộ phát sự kiện khi Lam vào/ra vùng `letterbox` (một lần mỗi lần).
- **Test:** `tests/unit/camera/letterbox.test.ts`, `tests/unit/camera/letterbox_zone_events.test.ts`.
- **Ca:** F1B-TC-17, 18, 19, 22.
- **Xong khi:** các ca xanh; kiểm đột biến: bắn sự kiện mỗi tick, bỏ đảo chiều giữa chừng.

## T5. `CompanionBo`
- **Làm:** `src/companion/companion_bo.ts` (FR7): `smoothDamp` hai trục, nhấp nhô, đổi bên theo `facing`, kẹp `maxDistancePx`.
- **Test:** `tests/unit/companion/companion_bo.test.ts`.
- **Ca:** F1B-TC-23, 24, 25, 26.
- **Xong khi:** các ca xanh; Bơ không đọc `SolidWorld` (kiểm bằng ca đặt Lam sát tường, Bơ ra sau tường).

## T6. Phòng thử cuộn, nối vào `MainScene`, kiểm tay
- **Làm:** `data/rooms/f01b_test_room.json` (Q6); `MainScene` nạp phòng F1b, bước `CameraRig` và `CompanionBo` trong cùng vòng tick cố định, đặt camera Phaser (`centerOn`, `setZoom`) từ trạng thái mô phỏng; scene phủ `LetterboxScene` vẽ hai thanh đen từ `Letterbox.ratio`; cập nhật `architecture.md` §2 (`companion/`, `camera/`); publish bản build lên Pages (tự động khi merge) và artifact nếu cần.
- **Test:** `tests/e2e/camera.test.ts` (Playwright: chạy tới từng vùng, đọc `window.__camera`, kiểm zoom và letterbox, chụp ảnh); `tests/unit/main/room_f01b.test.ts` (nạp phòng, kiểm các vùng nằm trong phòng, Lam đi hết phòng).
- **Ca:** F1B-TC-27, 28, 29, 30, 31 (kiểm tay), 32.
- **Xong khi:** các ca tự động xanh; TC-31 đã chạy và ghi kết quả; chụp ảnh các vùng.
