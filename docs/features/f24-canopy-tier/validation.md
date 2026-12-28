# Validation F24

| Mã | AC | Cách kiểm |
| --- | --- | --- |
| F24-TC-01 | AC1 | Vitest `trail_rooms_low.test.ts`, `trail_rooms_high.test.ts`: từ mặt đất leo lên mọi cành; Cửa Rừng và Đồng Ma Trơi không cần kỹ năng |
| F24-TC-02 | AC2 | Vitest `tests/unit/world/canopy.test.ts`: rơi xuống đất không mất tim, rơi hố thì mất và về cành |
| F24-TC-03 | AC4 | Vitest: cổng đóng khi khu thức, mở khi ngủ; từ cả bốn đảo đều tới được cổng |
| F24-TC-04 | AC5 | Vitest: dòng nhắc theo hạt, trang, Bước Sương, đã tìm hết |
| F24-TC-05 | AC6 | Vitest: lời dẫn theo tầng, theo trạng thái ngủ |
| F24-TC-06 | AC7 | e2e `tests/e2e/trail.test.ts`: rơi vực sau trùm về đảo, Cổng Nguyệt về trại, tán cây và cửa trên cao |
| F24-TC-07 | AC9 | Vitest `tests/unit/visuals/frame_monitor.test.ts`: mọi khung trên 1 giây vẫn giảm hiệu ứng |
| F24-TC-30 | AC8 | Kiểm tay, chờ người chơi (`docs/playtest_checklist.md` §C5) |

AC3 kiểm bằng F23-TC-09 (60 hạt, bốn hạt cần Bước Sương). Đoạn kết trọn vẹn (FR8) mới kiểm phần dữ liệu và chữ; chưa có ca tự động chạy hết đoạn này trong game thật.

## CI trước F24

Lần chạy CI của `main` ở F22 đỏ năm ca và của F23 đỏ hai ca, đều do hết giờ chờ. Đo trên Chromium vẽ bằng CPU: khoảng 200 ms mỗi khung, gần hết là tám lớp nền toàn màn; F23 không nặng hơn F22. Cách xử lý:

| Nguyên nhân | Sửa |
| --- | --- |
| Bộ tự giảm hiệu ứng bỏ mọi khung trên 1 giây nên không bao giờ kích hoạt trên máy CI | Sửa lỗi trong game (FR9) |
| Ca F2A khởi động game hai lần trong giới hạn 90 giây đặt từ thời nền đơn giản | Giới hạn 240 giây |
| Ca F22, F23, F24 bật cả hậu kỳ dù không kiểm hậu kỳ | Tắt hậu kỳ trong các ca đó; F2B, F10B, F19 vẫn kiểm |
| Mỗi runner gánh quá nhiều ca | 6 shard thay cho 4 |
