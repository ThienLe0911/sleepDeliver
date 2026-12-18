# Validation F8

| Mã | AC | Ca | Kỳ vọng | Loại | Task |
| --- | --- | --- | --- | --- | --- |
| F8-TC-01 | AC1 | Dữ liệu thật; `id` trùng; `pickupId` trùng; key thiếu; `zoneId` rỗng; thiếu trường | Hợp lệ / báo đúng tên trường | Tự động | T1 |
| F8-TC-02 | AC1 | 5 lá, mỗi lá 3–5 câu, có `[PLACEHOLDER]` | Đúng | Tự động | T1 |
| F8-TC-03 | AC2 | Duyệt mọi phòng | Mỗi lá được đặt đúng 1 lần; không `pickupId` lạ | Tự động | T2 |
| F8-TC-04 | AC3 | Lam đi vào tầm | Nhặt một lần, `letterCollected`, ghi `GameState`, mở đọc | Tự động | T3 |
| F8-TC-05 | AC3,AC5 | Thư đã nhặt (nạp từ save) | Không nhặt lại | Tự động | T3 |
| F8-TC-06 | AC4 | `interact` đóng; tự đóng sau `autoCloseS`; nhặt tiếp thay nội dung | Đúng; không khóa input | Tự động | T3 |
| F8-TC-07 | AC6 | Bơ gần thư / xa / sau khi nhặt | Glow lên dần rồi xuống dần | Tự động | T4 |
| F8-TC-08 | AC3–AC5 | e2e: đi tới thư, bảng đọc hiện, `interact` đóng, ngồi ghế lưu, nạp lại thư mất | Đạt | Tự động (e2e) | T5 |
| F8-TC-30 | — | Chơi trên iPhone | Phong bì dễ thấy, Bơ sáng báo trước, chữ đọc được, đóng bằng ✋ | Kiểm tay | T5 |
