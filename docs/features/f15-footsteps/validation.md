# Validation F15

| Mã | AC | Kiểm gì | Kết quả |
| --- | --- | --- | --- |
| F15-TC-01 | AC1 | `RoomData.surfaces` đọc đúng; lỗi báo đúng tên trường; phòng cũ hợp lệ | ✅ Vitest |
| F15-TC-02 | AC2 | `surfaceAt`: trong/ngoài vùng, dung sai y, vùng sau thắng | ✅ Vitest |
| F15-TC-03 | AC3 | `FootstepTracker`: nhịp theo quãng đường, im lặng khi không chạy/trên không, phần dư, đặt lại | ✅ Vitest |
| F15-TC-04 | AC3 | Loại tiếng khớp mặt đất khi đi qua ranh giới vùng | ✅ Vitest |
| F15-TC-05 | AC4 | `FootstepTuning` hợp lệ; bank đủ 14 cue; cue của mỗi loại mặt đất có trong bank | ✅ Vitest |
| F15-TC-06 | AC5 | R4 toàn sàn `puddle`, R2 có vũng, mọi vùng nằm trên khối đặc thật | ✅ Vitest |
| F15-TC-07 | AC6 | Chạy R1 → `footstepFloor`, R4 → `footstepPuddle`, đứng yên không phát thêm | ✅ Playwright |
| F15-TC-08 | AC7 | Toàn bộ test hiện có xanh; lint `no-magic-numbers` sạch | ✅ Vitest + lint + Playwright |
| F15-TC-30 | AC8 | Nghe thử bước chân: sàn ga khác vũng nước, không dồn, nhịp khớp tốc độ chạy | ⏳ Kiểm tay |

## Ghi chú

- Mô phỏng không đổi: tracker chỉ đọc vị trí và trạng thái của Lam.
- Bước chân phát lặp đều nên có thể mệt tai; nếu vậy thêm biến thiên nhỏ ở vòng sau (xem spec, Rủi ro). Giá trị cue và `stepDistancePx` là khởi đầu, chỉnh bằng dữ liệu sau khi nghe thử.
