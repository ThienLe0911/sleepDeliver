# Validation F10a

| Mã | AC | Ca | Kỳ vọng | Loại | Task |
| --- | --- | --- | --- | --- | --- |
| F10A-TC-01 | AC1 | Phòng có/không có `entries`, `exits`; `id` trùng, `rect` w ≤ 0, `facing` = 2 | Đọc đúng; phòng cũ hợp lệ; báo đúng tên trường | Tự động | T1 |
| F10A-TC-02 | AC2 | Bản đồ giả: cửa tới phòng lạ, tới điểm vào lạ, thiếu cửa ngược, id trùng, phòng mồ côi, thư thiếu/trùng | Mỗi lỗi bị báo đúng; bản đồ đúng hợp lệ | Tự động | T2 |
| F10A-TC-03 | AC3 | `RoomTravel`: chân vào cửa; đứng lại trong cửa; trong `graceS`; input khóa; đang đổi phòng | Yêu cầu đúng một lần; không yêu cầu lại trong các trường hợp còn lại | Tự động | T4 |
| F10A-TC-04 | AC4 | `SessionState`: nhặt thư, mở kỹ năng, boss thua, đổi phòng hai lần | Mọi thứ còn nguyên; `localStorage` không đổi | Tự động | T3 |
| F10A-TC-05 | AC5 | Save có ghế ở phòng B; chết ở phòng A | Vào game ở phòng B; hồi sinh ở ghế phòng B, máu và dầu đầy | Tự động | T4 |
| F10A-TC-06 | AC6 | Backend âm thanh qua hai lần đổi phòng | Cùng một `AudioContext`, `originS` không đổi | Tự động | T5 |
| F10A-TC-07 | AC7 | `?room=<id>`, `plain`, `boss`, không tham số, `?entry=` | Vào đúng phòng và điểm vào | Tự động | T5 |
| F10A-TC-08 | AC4–AC7 | e2e: qua cửa sang phòng kề và quay lại; chết; tải lại trang sau khi ngồi ghế; chạy toàn bộ e2e cũ | Đạt | Tự động (e2e) | T6 |
| F10A-TC-30 | — | Chơi trên iPhone: qua cửa nhiều lần | Mờ ngắn, không giật rõ, nhạc liền mạch, không rơi trạng thái | Kiểm tay | T6 |
