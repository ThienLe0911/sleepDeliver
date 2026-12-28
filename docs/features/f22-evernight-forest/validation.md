# Validation F22

| Mã | AC | Kết quả |
| --- | --- | --- |
| F22-TC-01 | AC1 | ✅ Vitest `tests/unit/visuals/adventure.test.ts`: mọi trạng thái quái có clip đúng |
| F22-TC-02 | AC1 | ✅ Vitest: Thạch Vệ chạm đất đúng lúc nhịp đồng hồ |
| F22-TC-03 | AC2 | ✅ Vitest: `atmosphere.json` đủ 7 phòng, sai thì báo tên trường |
| F22-TC-04 | AC2 | ✅ Vitest: `captions.json` đủ phòng, sai thì báo tên trường |
| F22-TC-05 | AC3 | ✅ Vitest: `StoryDirector` đúng vị trí, đúng một lần, xếp hàng, tự tắt |
| F22-TC-06 | AC4 | ✅ Vitest: `Squash` trở về 1, luôn trong giới hạn |
| F22-TC-07 | AC5 | ✅ Vitest: mọi key văn bản có thật, không còn chữ giữ chỗ |
| F22-TC-08 | AC6 | ✅ e2e `tests/e2e/evernight.test.ts`: 7 phòng, mỗi phòng một ca, không lỗi trang, không tài nguyên 404 |
| F22-TC-09 | AC7 | ✅ e2e: tên phòng và lời dẫn hiện ở Cửa Rừng |
| F22-TC-10 | AC7 | ✅ e2e: khu ngủ xong thì đoạn kết hiện |
| F22-TC-11 | AC8 | ✅ e2e: `?plain=1` không yêu cầu ảnh F22 nào |
| F22-TC-30 | AC9 | ⏳ Kiểm tay: chờ người chơi (`docs/playtest_checklist.md` §C3) |

F0W-TC-01 (ngân sách `dist` 10 MB gzip) và F2A-TC-08 (cặp albedo/normal cùng tỉ lệ khung) cập nhật theo ADR 012.

## QC bằng Chromium (tự rà, 2026-12-28)

Chụp và soi: màn tiêu đề, bảy phòng, ba đòn chém, đỡ, vung đèn, trúng đòn, ba loại quái lúc báo và lúc đánh, ngủ thiếp, ngồi trại lửa, trùm hai pha, vật cản, đoạn kết. Đã tìm và sửa trước khi phát hành:

| Lỗi thấy trên ảnh | Sửa |
| --- | --- |
| Lớp nền bị cắt ngang giữa màn, tán lá treo lơ lửng | Neo chân lớp vào mặt đất, chỉ trôi dọc rất nhẹ; tán lá bám mép trên |
| Hạt phim và lệch màu quá mạnh, hình rỗ | Giảm trong `postfx_tuning.json` |
| Đèn, Bơ, ma trơi, chiêu đèn cháy thành cục trắng | Hạ quầng sáng, hòa kiểu SCREEN |
| Lời dẫn đè lên nhân vật | Chuyển xuống dải đất ở đáy màn |
| Vệt chém bị cụt, tia va chạm hình ngôi sao | Bỏ hai sheet đó, tự vẽ lưỡi chém và tia va chạm |
| Quái trúng đòn thành khối trắng | Nháy kiểu cộng sáng, vẫn thấy nét |
| Vệt kẻ ngang mảnh trên trời | Bớt hàng điểm ảnh ở mép các lớp lặp |
| Điện thoại: lời dẫn nhỏ, nằm dưới nút; nút và menu lạc tông | Lời dẫn lên trên và to hơn khi có nút cảm ứng; vẽ lại nút và menu |
| Ma Trơi báo đòn cháy trắng hoặc thành quả bóng | Sheet lửa cam riêng, giữ dáng ngọn lửa |
| Tia sáng Đường Tán Cao xanh gắt | Dịu màu và giảm độ đậm |
| Pha 2: chân rừng cụt giữa các đảo | Thêm biển sương |
| Ngồi nghỉ: máy lùi ra lộ dải trời dưới đất | Vẽ thêm nền đất, tăng cỡ các lớp cây |

## Hiệu năng

Vẽ bằng phần mềm (không GPU), 1920×1080, phòng Đồng Ma Trơi: khoảng 460 ms/khung, trong đó 320 ms là hậu kỳ đã có từ F2B; tranh và khí quyển của F22 thêm khoảng 130 ms. Chưa đo trên GPU thật hay iPhone; máy chậm dựa vào bộ tự giảm hiệu ứng (F16).
