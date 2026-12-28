# Validation F18

| Mã | AC | Kiểm gì | Kết quả |
| --- | --- | --- | --- |
| F18-TC-01 | AC2 | Số lạ (`1920 * 3`) bị bắt ở `core`, `hud`, `autoload`, `scenes`, `data_types`, `main.ts` | ✅ Vitest (ESLint API) |
| F18-TC-02 | AC2 | `0,5`, `2`, `0`, `1`, `-1` được ở các chỗ trên | ✅ Vitest |
| F18-TC-03 | AC3 | `2` và `0,5` vẫn bị bắt ở 10 thư mục gameplay | ✅ Vitest |
| F18-TC-04 | AC4 | Ba cảnh dev không bị bắt; `main_scene.ts` bị bắt | ✅ Vitest |
| F18-TC-05 | AC1 | Toàn bộ file mới được phủ không còn lỗi; `npm run lint` sạch | ✅ Vitest + lint |
| F18-TC-06 | AC5 | `MIN_CAR_COUNT`, `MAX_CAR_COUNT` = 3, 4; `TICK_S`, `SPARK` giữ giá trị (kiểm qua e2e/test cũ) | ✅ Vitest |
| F18-TC-07 | AC5 | Toàn bộ Vitest và e2e hiện có xanh | ✅ (xem lần chạy toàn bộ) |

## Ghi chú

- Ở `const x = 1920;` (gán trực tiếp) luật `enforceConst` đã cho phép sẵn, nên test dùng biểu thức (`1920 * 3`) để thử đúng luật.
- Test F11-TC-03 ("`core`, `hud`, `scenes`, `autoload` không bị bắt") bị gỡ vì giả định đã hết đúng.
- Hằng thị giác (kích thước panel HUD, màu, khoảng cách) vẫn ở trong mã dưới dạng hằng có tên, không chuyển vào `data/` (ngoài phạm vi, xem spec).
