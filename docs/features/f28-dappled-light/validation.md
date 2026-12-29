# Validation F28

| Mã | AC | Cách kiểm |
| --- | --- | --- |
| F28-TC-01 | AC1 | Vitest `tests/unit/visuals/dapple.test.ts`: trường sai bị báo tên; mọi phòng đạt BR1 |
| F28-TC-02 | AC2 | Vitest cùng file: chân cột trên mặt đi, thân không xuyên khối đặc, gọi lại ra cùng kết quả |
| F28-TC-03 | AC3 | Vitest cùng file: nhịp lung linh trong [0, 1], hai cột khác pha |
| F28-TC-04 | AC4 | Playwright `tests/e2e/dapple.test.ts`: bật thì hiện, tắt cờ thì ẩn |
| F28-TC-30 | AC5 | Kiểm tay, chờ người chơi (`docs/playtest_checklist.md` §C8) |

## Khung hình

Đo xen kẽ ba lượt với bản trước trên cùng máy, Chromium vẽ bằng CPU (không GPU, tắt hậu kỳ), Cửa Rừng: trung bình khoảng 319 ms mỗi khung trước F27–F29, nay khoảng 363 ms (thêm chừng 14%, mỗi lượt dao động tới 100 ms). **Chưa đo trên điện thoại thật**; máy yếu thì F16 tắt Ánh sáng, kéo theo toàn bộ lớp nắng loang.
