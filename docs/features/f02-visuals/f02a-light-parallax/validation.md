# F2a — Validation

- Trạng thái: **Đã duyệt**; T1–T5 xong (TC-01..18, TC-35 đạt); TC-19 trở đi và kiểm tay chưa chạy.
- Spec: [spec.md](spec.md). Tasks: [tasks.md](tasks.md).
- Cột "Loại": **Tự động** = Vitest hoặc Playwright; **Kiểm tay** = người chạy theo bước và ghi kết quả. Ca kiểm tay không được coi là đạt khi chưa chạy.
- Mã ca: `F2A-TC-NN`; tên test chứa mã. 1 tick = 1/60 s. Test dùng tuning dựng trong test, khung nhìn 1920×1080.

## Ca kiểm thử

| Mã | AC / BR | Điều kiện / input | Kết quả mong đợi | Loại | Task |
| --- | --- | --- | --- | --- | --- |
| F2A-TC-01 | AC1 | Lớp `scrollScale` 0.5, camera dịch 400 px | Vị trí lớp trên màn hình dịch 200 px (±0,01) | Tự động | T3 |
| F2A-TC-02 | AC1 (biên) | `scrollScale` 1 và 0 | 1: đứng yên so với thế giới (dịch bằng camera); 0: đứng yên so với màn hình | Tự động | T3 |
| F2A-TC-03 | AC1 | `autoScrollPxPerS` 60, 120 tick; lớp `repeatX`; camera ở nhiều vị trí | Cộng thêm đúng 120 px; không có khoảng trống ở mép khung nhìn | Tự động | T3 |
| F2A-TC-04 | AC2, BR7 | Nạp `parallax_rain_station.json`, `light_tuning.json`, `rain_tuning.json` thật | Hợp lệ; bảy lớp, `depth` −5…+1 không trùng | Tự động | T2 |
| F2A-TC-05 | AC2, BR7 (ca sai) | Mỗi lần một lỗi: `depth` trùng, `scrollScale` âm, `blurLevel` không có trong bảng, `texture` không có trong manifest | Báo lỗi nêu đúng tên trường | Tự động | T2 |
| F2A-TC-06 | BR7 (ca sai) | `maxLights` 0, bán kính 0, `flickerAmplitude` 1, `flickerPeriodS` 0, `dropCount` âm, `alpha` 1,5 | Mỗi lỗi báo đúng tên trường | Tự động | T2 |
| F2A-TC-07 | AC4, BR4 | Danh mục thật | Mọi id có albedo + normal trên đĩa, cùng kích thước | Tự động | T2 |
| F2A-TC-08 | AC4, NFR4 | Thiếu một normal; chạy công cụ placeholder hai lần | Nạp danh mục báo lỗi nêu id và file thiếu; hai lần sinh cùng byte | Tự động | T2 |
| F2A-TC-09 | AC5 | Lam ở (1000, 500), facing +1 | Đèn ở `(1000 + offsetX, 500 + offsetY)`; facing −1 đổi dấu offsetX | Tự động | T4 |
| F2A-TC-10 | AC5 | `flickerAmplitude` 0.05, tick 0 … 400 | Cường độ đúng công thức, trong `[1−a, 1+a] × intensity`; cùng tick cùng giá trị | Tự động | T4 |
| F2A-TC-11 | AC6, BR6 | 10 đèn ga + đèn lồng, `maxLights` 8 | Chọn đúng 8, có đèn lồng | Tự động | T4 |
| F2A-TC-12 | AC6 | Đèn lồng xa tâm khung nhìn nhất | Vẫn được giữ; các đèn ga gần tâm nhất lấp phần còn lại | Tự động | T4 |
| F2A-TC-13 | AC6 (biên) | Hai đèn cách đều tâm | Đèn khai báo trước thắng | Tự động | T4 |
| F2A-TC-14 | AC6 (biên) | 3 đèn, `maxLights` 8 | Giữ hết cả 3 | Tự động | T4 |
| F2A-TC-15 | AC7 | Cùng seed, chạy 600 tick hai lần | Vị trí hạt giống hệt | Tự động | T5 |
| F2A-TC-16 | AC7 | Chạy 3000 tick | Số hạt không đổi; mọi hạt ở trong khung nhìn mở rộng một vòng | Tự động | T5 |
| F2A-TC-17 | AC7 | Chia khung nhìn thành lưới 4×4 | Mỗi ô có ít nhất một hạt ở mọi thời điểm kiểm | Tự động | T5 |
| F2A-TC-18 | AC7 | Zoom 0.8, 1.0, 1.25 | Khung nhìn vẫn được lấp đầy; tốc độ rơi theo px màn hình đúng dữ liệu | Tự động | T5 |
| F2A-TC-19 | AC2, AC3 | Mở game, đọc `__game.visuals` | Bảy lớp theo thứ tự `depth`; lớp −5…−2 và +1 có blur đúng bảng; lớp 0 và −1 không blur | Tự động | T6 |
| F2A-TC-20 | AC3, AC8 | `?fx=-parallaxBlur` | Không còn filter blur nào; vị trí lớp không đổi | Tự động | T6 |
| F2A-TC-21 | AC8 | Lam đứng cạnh một tường, đèn bật; chụp ảnh | Điểm ảnh gần đèn lồng sáng hơn điểm xa đèn ≥ ngưỡng đặt ở T6; tường và sàn sáng khác nhau (normal) | Tự động | T6 |
| F2A-TC-22 | AC8 | `?fx=-lighting` | Không còn gradient đèn; vị trí Lam và camera không đổi | Tự động | T6 |
| F2A-TC-23 | AC8 | `?fx=-rain` | Không có lớp mưa; mô phỏng Lam/camera không đổi (BR5) | Tự động | T6 |
| F2A-TC-24 | AC8, NFR2 | Chạy toàn bộ test F0W, F1a, F1b; build | Xanh; gzip dưới 3 MB | Tự động | T6 |
| F2A-TC-30 | NFR3 | **Kiểm tay** trên iPhone 17.5 và trên máy tính: mở Pages, chạy dọc phòng, thêm `?fx=-lighting`, `-rain`, `-parallaxBlur` từng cái | Cảm giác chiều sâu, đèn, mưa đẹp hay không; ghi FPS gần đúng; số nào cần chỉnh | Kiểm tay | T6 |
| F2A-TC-35 | Spike (T1) | Sprite có normal map, đèn ở hai vị trí; chụp ảnh | Phần gần đèn sáng hơn; ghi lại phát hiện | Tự động | T1 |

## Spike (T1)
Chạy 2026-12-15 trong Chromium headless (WebGL phần mềm swiftshader): **đạt** (F2A-TC-35).
- Cách làm: `load.image(key, [albedo, normal])`, `this.lights.enable()`, `lights.addLight(x, y, bán_kính, màu, cường độ)`, `image.setLighting(true)`. Scene spike ở `src/scenes/lighting_spike_scene.ts`, mở bằng `/?scene=lighting_spike`.
- Kết quả đo (tổng RGB tại điểm cách tâm ≈ 0,5 bán kính quả cầu): đèn bên trái cho nửa trái 611, nửa phải 89; đèn bên phải cho nửa phải 631, nửa trái 87; đèn xa 5000 px cho 87 (chỉ còn ambient). Ảnh chụp: quả cầu sáng một bên, bên kia tối theo khối, đúng hướng đèn.
- Phát hiện: lights của Phaser 4 chạy được ngay, không cần cấu hình thêm; `maxLights` mặc định 10 đọc từ config game (`render.maxLights`), khớp FR4. `normal` placeholder quả cầu nặng 114 KB vì gradient mịn (> 100 KB của NFR2): T2 phải giảm (lượng tử hóa hoặc ảnh nhỏ hơn).
- **Chưa kiểm trên iPhone 17.5** (kiểm tay): mở `…/sleepDeliver/?scene=lighting_spike` sau khi merge, thấy quả cầu sáng một bên thì đạt, ghi vào đây.

## Kết quả kiểm tay
Chưa chạy.

## Ghi chú T2 (2026-12-15)
- Danh mục sprite: 6 nền không sáng (chỉ albedo, `lit: false`) và 4 sprite sáng (`ground_tile`, `platform_tile`, `wall_tile`, `lamp_post`, có normal). Đường dẫn nền theo `assets/backgrounds/rain_station/<id>_albedo.png` (đơn giản hơn mẫu `layer_<n>` của architecture §2; thay đổi nhỏ, chưa sửa architecture). BR4 áp dụng cho sprite `lit`; nền không sáng không cần normal.
- Mọi file placeholder ≤ 5 KB (quả cầu spike thu về 128×128, normal 28 KB) nên dưới mức 100 KB của NFR2.
- Đã sửa thiếu sót cũ: ESLint `no-magic-numbers` chưa từng áp lên `src/camera/`, `src/companion/` dù F1b-T1 ghi là đã làm. Lần này mới thêm `src/visuals/`; chưa bật cho hai thư mục kia vì sẽ làm lint đỏ cả mã F1b (ghi nhận, xử lý riêng nếu bạn muốn).
- Đột biến đã thử và bị bắt: bỏ kiểm `depth` trùng, bỏ báo thiếu file normal, nới `flickerAmplitude` lên 1.

## Ghi chú T5 (2026-12-15)
- `RainField` lưu hạt theo tọa độ chuẩn hóa của khung nhìn nên mưa vẽ theo px màn hình, độc lập zoom; `setView(w, h)` đổi kích thước khung. Hạt ban đầu chia lưới có nhiễu (xáo theo seed) để TC-17 luôn đạt, không phụ thuộc may rủi.
- Hướng nghiêng: sang phải (góc đo từ phương thẳng đứng); đổi dấu là chỉnh thẩm mỹ khi kiểm tay TC-30.
- Đột biến đã thử và bị bắt: hạt không rơi dọc, không quay vòng, dùng `Math.random`, bỏ lưới ban đầu.
