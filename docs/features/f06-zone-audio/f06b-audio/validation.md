# Validation F6b

| Mã | AC | Ca | Kỳ vọng | Loại | Task |
| --- | --- | --- | --- | --- | --- |
| F6B-TC-01 | — | `MusicSetData` thật hợp lệ; trường sai/thiếu; thiếu lớp | Báo đúng tên trường | Tự động | T1 |
| F6B-TC-02 | AC1 | `nextBoundary` beat/bar, giữa/đúng mốc | Đúng mốc kế tiếp sau `nowS` | Tự động | T2 |
| F6B-TC-03 | AC2 | Bảng lớp, mọi tổ hợp | Đúng bảng FR3 | Tự động | T3 |
| F6B-TC-04 | AC3 | Đổi lớp giữa phách | Lệnh hẹn tại phách kế, `fadeS` đúng | Tự động | T3 |
| F6B-TC-05 | AC4 | Ngồi rồi đứng dậy | Chỉ BASE + master × duck; trả lại sau đó | Tự động | T3 |
| F6B-TC-06 | AC3 | Khu vào TRANSITIONING | `switchSet('asleep')` đúng ô nhịp kế; không phát lại | Tự động | T3 |
| F6B-TC-07 | AC5 | Khởi tạo khi khu đã ASLEEP | `switchSet('asleep')` ngay, TENSION tắt | Tự động | T3 |
| F6B-TC-08 | AC6 | Spike: `AudioContext` chạy, có nốt, lệnh đúng mốc phách | Đạt trên Chromium | Tự động (e2e) | T5 |
| F6B-TC-09 | AC6 | `?audio=0` | Không tạo `AudioContext` | Tự động (e2e) | T5 |
| F6B-TC-30 | — | Nghe thật trên iPhone | Có nhạc sau cú chạm đầu, lớp vào/ra đúng nhịp, ngồi ghế nhạc nhỏ và chỉ còn nền, chuyển khu đổi bộ nhạc | Kiểm tay | T5 |
