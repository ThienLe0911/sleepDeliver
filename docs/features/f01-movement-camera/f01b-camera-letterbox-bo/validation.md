# F1b — Validation

- Trạng thái: **Đã duyệt** (2026-12-15); ca tự động đạt, TC-31 (kiểm tay) chưa chạy.
- Spec: [spec.md](spec.md). Tasks: [tasks.md](tasks.md).
- Cột "Loại": **Tự động** = Vitest hoặc Playwright; **Kiểm tay** = người chạy theo bước và ghi kết quả. Ca kiểm tay không được coi là đạt khi chưa chạy.
- Mã ca: `F1B-TC-NN`; tên test chứa mã. 1 tick = 1/60 s. Test dùng tuning dựng trong test (ví dụ `followSmoothTimeS = 0.35`, `lookAheadPx = 180`, `zoomSmoothTimeS = 0.6`, `letterboxDurationS = 0.8`), khung nhìn 1920×1080.

## Ca kiểm thử

| Mã | AC / BR | Điều kiện / input | Kết quả mong đợi | Loại | Task |
| --- | --- | --- | --- | --- | --- |
| F1B-TC-01 | AC1, BR3 | Camera đứng ở 0, Lam đứng yên ở 1000 | Sau `6 × followSmoothTimeS` camera trong ±1 px của đích; không bao giờ vượt đích quá 1 px | Tự động | T2 |
| F1B-TC-02 | AC1 | Như TC-01 | Vận tốc camera tăng rồi giảm (không đổi dấu); mức đổi giữa hai tick kề nhau không vượt 30% vận tốc đỉnh (không giật cục) | Tự động | T2 |
| F1B-TC-03 | AC1 | Lam chạy đều 380 px/s | Camera đuổi theo, khoảng cách ổn định ≈ `vận tốc × followSmoothTimeS`, chậm hơn Lam nhưng không tụt vô hạn | Tự động | T2 |
| F1B-TC-04 | AC2 | Lam quay phải, đứng yên đủ lâu | Camera x ≈ `Lam.x + lookAheadPx` (±1 px) | Tự động | T3 |
| F1B-TC-05 | AC2 (ca biên) | Đang nhìn trước phải, Lam quay trái | Camera chuyển dần sang `Lam.x − lookAheadPx` trong ≈ `6 × lookAheadSmoothTimeS`, không nhảy ở tick đầu | Tự động | T3 |
| F1B-TC-06 | AC2 | `verticalOffsetPx = −80` | Camera y ≈ `Lam.y − thân/2 − 80`; đổi dấu thì đổi phía | Tự động | T3 |
| F1B-TC-10 | AC3, BR2 | Lam sát mép trái, phải, trên, dưới phòng, zoom 1 | Khung nhìn nằm trong phòng ở mọi tick | Tự động | T2 |
| F1B-TC-11 | AC3 (ca biên) | `bounds` rộng 1500 < khung nhìn 1920 | Tâm x đặt giữa `bounds`, không dao động | Tự động | T2 |
| F1B-TC-12 | BR4 | Dựng `CameraRig` không có `ActionInput` | Chạy được; không import input (kiểm bằng ESLint ở T6) | Tự động | T2 |
| F1B-TC-13 | AC4 | Lam vào vùng `zoom: 1.25` | Zoom hội tụ về 1.25 trong ≈ `6 × zoomSmoothTimeS`, không vượt quá 1.25 | Tự động | T3 |
| F1B-TC-14 | AC4 | Lam rời vùng | Zoom về `defaultZoom` | Tự động | T3 |
| F1B-TC-15 | AC4, BR5 | Hai vùng chồng nhau, nhỏ nằm trong lớn | Ở chỗ chồng, thắng vùng nhỏ; ở ngoài vùng nhỏ, thắng vùng lớn; diện tích bằng nhau thì vùng khai báo sau | Tự động | T3 |
| F1B-TC-16 | AC4, BR2 | Vùng có `bounds` riêng, zoom thay đổi giữa chừng | Khung nhìn luôn trong `bounds` đang áp dụng ở mọi tick, kể cả lúc chuyển | Tự động | T3 |
| F1B-TC-17 | AC5 | `set(true)` | `ratio` tăng tuyến tính 0→1 trong 0.8 s (±1 tick), đơn điệu, dừng ở 1 | Tự động | T4 |
| F1B-TC-18 | AC5 (ca biên) | `set(true)` rồi `set(false)` ở nửa đường | `ratio` quay lại từ giá trị hiện tại, không nhảy | Tự động | T4 |
| F1B-TC-19 | AC5 | `ratio = 1`, khung 1920×1080, aspect 21/9 | Mỗi thanh đen cao `(1080 − 1920/(21/9))/2 ≈ 128,57 px` (±0,5) | Tự động | T4 |
| F1B-TC-20 | AC1..AC5, BR6 | Nạp `camera_tuning.json`, `companion_bo.json` thật | Hợp lệ; `validate` trả mảng rỗng | Tự động | T1 |
| F1B-TC-21 | BR6 (ca sai) | Mỗi lần đặt một trường sai: `defaultZoom` 0, `followSmoothTimeS` âm, `letterboxAspect` = 16/9, `lookAheadPx` âm, `viewWidthPx` 0; vùng có `w` 0 hoặc `zoom` 0 | Báo lỗi nêu đúng tên trường | Tự động | T1 |
| F1B-TC-22 | AC5 | Lam vào vùng `letterbox: true`, ở trong 120 tick, rồi ra | Phát `letterboxRequested(true)` đúng một lần và `(false)` đúng một lần; không phát lặp mỗi tick | Tự động | T4 |
| F1B-TC-23 | AC6 | Lam đứng yên quay phải, 300 tick | Bơ ở quanh `Lam + (−70, −190)` trong ±`bobAmplitudePx`; nhấp nhô đúng chu kỳ 2.4 s (±1 tick) | Tự động | T5 |
| F1B-TC-24 | AC6 | Lam quay trái | Bơ chuyển sang bên đối diện (đi theo lò xo, không nhảy) | Tự động | T5 |
| F1B-TC-25 | AC6 (ca biên) | Lam bị dịch tức thời 2000 px | Khoảng cách Lam–Bơ không vượt `maxDistancePx` ở tick sau đó | Tự động | T5 |
| F1B-TC-26 | AC6 | Lam sát tường, Bơ phải ở sau tường | Bơ xuyên tường (không bị chặn bởi `SolidWorld`) | Tự động | T5 |
| F1B-TC-27 | AC7 | Nạp `f01b_test_room.json` | Hợp lệ; mọi vùng nằm trong phòng; phòng 5760×1350; Lam đi hết phòng được | Tự động | T6 |
| F1B-TC-28 | AC7 | Playwright: chạy sang phải qua từng vùng | `window.__camera.zoom` đổi đúng ở `wide`, `cave`; letterbox `ratio` về 1 ở `cinema`; khung nhìn không vượt phòng | Tự động | T6 |
| F1B-TC-29 | AC7 | Ảnh chụp ở mỗi vùng | Thấy Bơ, thấy hai thanh đen ở `cinema` | Tự động (ảnh) | T6 |
| F1B-TC-30 | AC7, NFR3 | `npm test`, `npm run lint`, `npm run build`; kiểm dung lượng; test F0W, F1a | Xanh; < 3 MB gzip; test cũ không hỏng | Tự động | T6 |
| F1B-TC-31 | AC1..AC7, cảm giác | Chơi bản web (iPhone hoặc máy tính) theo [Tiêu chí cảm giác](#tiêu-chí-cảm-giác) | Đạt các tiêu chí; ghi kết quả vào "Kết quả chạy" | Kiểm tay | T6 |
| F1B-TC-32 | NFR1 | Đo thời gian `npm test` | < 60 s | Tự động | T6 |

## Ma trận phủ AC

| AC | Ca |
| --- | --- |
| AC1 | TC-01, 02, 03 |
| AC2 | TC-04, 05, 06 |
| AC3 | TC-10, 11 |
| AC4 | TC-13, 14, 15, 16 |
| AC5 | TC-17, 18, 19, 22 |
| AC6 | TC-23, 24, 25, 26 |
| AC7 | TC-27, 28, 29, 30, 31 |

BR1 → TC-20 và ESLint; BR2 → TC-10, 16; BR3 → TC-01; BR4 → TC-12; BR5 → TC-15; BR6 → TC-21. NFR1 → TC-32; NFR3 → TC-30.

## Tiêu chí cảm giác

Chạy theo các bước sau cho ca F1B-TC-31 và ghi đạt hay không từng mục, kèm giá trị tuning đã sửa nếu có:
1. Chạy qua lại trong phòng: camera theo Lam chậm hơn một chút nhưng không có cảm giác bị kéo lê hay giật; dừng lại thì dừng êm, không nảy.
2. Đổi hướng liên tục: tầm nhìn trước đổi từ từ, không giật hình.
3. Vào vùng rộng (`wide`): zoom ra thấy rộng hơn, cảm giác "mở". Vào hang (`cave`): zoom vào, cảm giác "ôm". Chuyển zoom mượt, không chóng mặt.
4. Vào `cinema`: khung 21:9 trượt ra vừa phải; ra khỏi thì trượt về.
5. Bơ bay theo, không bám cứng vào Lam, không bị bỏ lại khi chạy nhanh, nhấp nhô dễ chịu.

## Kết quả chạy (2026-12-15)

| Ca | Kết quả | Ghi chú |
| --- | --- | --- |
| TC-01..03, 10..12 | Đạt | `camera_rig_follow.test.ts`, `smooth_damp.test.ts`. TC-01 dùng 6×smoothTime thay vì 4× (xem spec, mục Ghi chú khi làm) |
| TC-04..06, 13..16 | Đạt | `camera_rig_zones.test.ts` |
| TC-17..19, 22 | Đạt | `letterbox.test.ts` |
| TC-20, 21 | Đạt | `camera_tuning.test.ts` |
| TC-23..26 | Đạt | `companion_bo.test.ts` |
| TC-27 | Đạt | `tests/unit/main/room_f01b.test.ts` (Lam chạy hết phòng 5760 px, đi qua cả bốn vùng, camera luôn trong phòng) |
| TC-28, 29 | Đạt | `tests/e2e/camera.test.ts` + ảnh chụp `test-results/f1b-{wide,cave,cinema}.png` (thấy Bơ, mái hang zoom 1.25, hai thanh đen 21:9) |
| TC-30, 32 | Đạt | 151 test Vitest (< 1 giây) + 8 test Playwright, lint và build xanh |
| TC-31 | **Chưa chạy** | Kiểm tay: chơi bản web theo mục "Tiêu chí cảm giác" |

Đột biến đã chạy và bị bắt: bỏ kẹp bounds; nhìn trước không theo facing; vùng lớn thắng thay vì nhỏ; bỏ zoom theo vùng; bỏ chống vượt đích (ca cần vận tốc ban đầu rất lớn mới thấy); phát sự kiện letterbox mỗi tick; đảo chiều letterbox nhảy giá trị; letterbox chạy nửa tốc độ; Bơ không giới hạn khoảng cách; Bơ không đổi bên; Bơ không nhấp nhô.

Phát hiện khi làm: bounds của vùng (hang) nhỏ hơn khung nhìn lúc zoom chưa tới có thể đẩy khung ra ngoài phòng; đã thêm kẹp thứ hai theo bounds của phòng (phòng là giới hạn ngoài cứng) và ca kiểm.
