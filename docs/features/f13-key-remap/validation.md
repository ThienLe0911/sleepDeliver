# Validation F13

| Mã | AC | Kiểm gì | Kết quả |
| --- | --- | --- | --- |
| F13-TC-01 | AC1 | `remap_tuning.json` hợp lệ; `validate()` bắt từng lỗi | ✅ Vitest |
| F13-TC-02 | AC2 | `applyKeyBindings`: giống gốc khi rỗng, không sửa gốc, phím phụ, mục xấu bị bỏ | ✅ Vitest |
| F13-TC-03 | AC3 | `rebind`: hoán đổi, từ chối phím cấm/action cố định, không đổi | ✅ Vitest |
| F13-TC-04 | AC4 | `Settings` lưu/nạp, lọc dữ liệu xấu, save cũ nạp được | ✅ Vitest |
| F13-TC-05 | AC5 | `ActionInput.setMap` hiệu lực ngay, không kẹt phím | ✅ Vitest |
| F13-TC-06 | AC6 | `KeyCapture`: một phím, Esc hủy, phím cấm, lặp phím, gỡ người nghe, chặn lan | ✅ Vitest (target giả) |
| F13-TC-07 | AC7 | `keyLabel` | ✅ Vitest |
| F13-TC-08 | AC8, AC9 | Menu thật: đổi Đánh sang N, J hết tác dụng, tải lại vẫn giữ, đặt lại về J; Esc khi bắt phím chỉ hủy; F5 bị từ chối | ✅ Playwright |
| F13-TC-30 | AC10 | Chơi thử bàn phím (đổi vài phím, hoán đổi) và iPhone (menu bình thường, nút cảm ứng không đổi) | ⏳ Kiểm tay |

## Ghi chú

- Phím bắt được chặn ở pha bắt của `window` bằng `stopImmediatePropagation`, nên `ActionInput` (nghe ở pha nổi) không thấy; Esc không mở/đóng tạm dừng khi đang gán.
- Chưa kiểm trên bàn phím không phải QWERTY (phím lưu theo `event.code`, vị trí vật lý).
