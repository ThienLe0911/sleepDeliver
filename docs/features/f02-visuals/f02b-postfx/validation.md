# F2b — Validation

- Trạng thái: **Chờ duyệt** (chưa chạy ca nào).
- Spec: [spec.md](spec.md). Tasks: [tasks.md](tasks.md).
- Cột "Loại": **Tự động** = Vitest hoặc Playwright; **Kiểm tay** = người chạy theo bước và ghi kết quả. Ca kiểm tay không được coi là đạt khi chưa chạy.
- Mã ca: `F2B-TC-NN`; tên test chứa mã. Ca so điểm ảnh dùng cảnh nền phẳng/đơn giản dựng cho test và dung sai ghi trong cột kết quả.

## Ca kiểm thử

| Mã | AC / BR | Điều kiện / input | Kết quả mong đợi | Loại | Task |
| --- | --- | --- | --- | --- | --- |
| F2B-TC-01 | AC1, BR3 | `?fx=-lut,-grain,-vignette,-chromaticAberration,-bloom` | Camera không còn filter; ảnh chụp giống ảnh gốc (trung bình ≤ 1/255) | Tự động | T3 |
| F2B-TC-02 | AC1 | Tắt từng cờ một | Chỉ filter đó biến mất, bốn cái kia còn | Tự động | T3 |
| F2B-TC-03 | AC3, BR5 | Nền xám phẳng, grain bật, hai tick cố định | Trung bình lệch ≤ 1/255; độ lệch chuẩn trong ±20% `grainAmplitude`; cùng tick cùng ảnh; khác tick khác ảnh | Tự động | T4 |
| F2B-TC-04 | AC3 | `grainAmplitude = 0` | Ảnh không đổi | Tự động | T4 |
| F2B-TC-05 | AC4 | Nền trắng phẳng, vignette bật | Tâm không đổi; góc tối hơn tâm đúng `vignetteStrength` (±5%); đổi `vignetteRadius` đổi chỗ bắt đầu tối | Tự động | T4 |
| F2B-TC-06 | AC5 | Đường kẻ trắng thẳng đứng gần mép, CA bật | Kênh đỏ và lam lệch nhau `chromaticAberrationPx` (±0,5 px) | Tự động | T4 |
| F2B-TC-07 | AC5 (biên) | Đường kẻ ở giữa màn hình | Lệch 0 | Tự động | T4 |
| F2B-TC-08 | BR6 | Nạp `postfx_tuning.json` thật | Hợp lệ | Tự động | T2 |
| F2B-TC-09 | BR6 (ca sai) | Mỗi lần một lỗi: `lutBlend` 1,2; `grainAmplitude` âm; `grainSpeedHz` 0; `vignetteRadius` 0; `chromaticAberrationPx` âm; `bloomRadiusPx` 0; `lutA` không có trong manifest | Báo lỗi nêu đúng tên trường | Tự động | T2 |
| F2B-TC-10 | AC2 | `applyLut` với LUT định danh trên lưới màu | Không đổi (±2/255) | Tự động | T2 |
| F2B-TC-11 | AC2, BR4 | `blendLut(A, B, t)` t = −1, 0, 0.5, 1, 2; chạy công cụ LUT hai lần | t kẹp [0,1]; 0 = A, 1 = B, 0.5 = trung bình; hai lần sinh cùng byte | Tự động | T2 |
| F2B-TC-12 | AC2 | Ảnh chụp với `lutBlend` 0 | Khớp `applyLut(·, lutA)` (±3/255) | Tự động | T3 |
| F2B-TC-13 | AC2 | `lutBlend` 1 | Khớp `applyLut(·, lutB)` (±3/255) | Tự động | T3 |
| F2B-TC-14 | AC2 | `lutBlend` 0.5; và `?lut=` ngoài [0,1] | Khớp trung bình hai LUT; giá trị ngoài bị kẹp | Tự động | T3 |
| F2B-TC-15 | AC6 | Nguồn sáng nhỏ trên nền tối, bloom bật so với tắt | Điểm ảnh gần nguồn sáng hơn bản tắt; điểm xa nguồn không đổi | Tự động | T5 |
| F2B-TC-16 | AC6 | `bloomStrength = 0` | Ảnh không đổi | Tự động | T5 |
| F2B-TC-17 | AC7 | Bật hết, letterbox 21:9 đã ra đủ | Thanh đen là `#000` thuần ở mọi điểm; không có grain trong thanh | Tự động | T6 |
| F2B-TC-18 | AC7, BR2 | Lam chạy cùng một chuỗi input, bật rồi tắt hết hậu kỳ | Vị trí Lam và camera giống hệt | Tự động | T6 |
| F2B-TC-19 | AC7 | Chạy toàn bộ test F0W, F1a, F1b, F2a; build | Xanh; gzip dưới 3 MB | Tự động | T6 |
| F2B-TC-30 | Spike (T1) | Filter tùy chỉnh tối thiểu trên `camera.filters.external` | Ghi lại chạy được hay không, cách đăng ký | Tự động | T1 |
| F2B-TC-31 | NFR3 | **Kiểm tay** trên iPhone 17.5 và máy tính: mở Pages, thử `?lut=0`, `?lut=0.5`, `?lut=1`, rồi tắt từng hiệu ứng bằng `?fx=` | Tông màu có hợp "xám lạnh ↔ xanh ấm" không; grain/CA có quá tay không; FPS; số nào cần chỉnh | Kiểm tay | T6 |

## Spike (T1)
Chưa chạy.

## Kết quả kiểm tay
Chưa chạy.
