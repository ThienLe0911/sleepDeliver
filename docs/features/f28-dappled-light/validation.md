# Validation F28

| Mã | AC | Cách kiểm |
| --- | --- | --- |
| F28-TC-01 | AC1 | Vitest `tests/unit/visuals/dapple.test.ts`: trường sai bị báo tên; mọi phòng đạt BR1 |
| F28-TC-02 | AC2 | Vitest cùng file: chân cột trên mặt đi, thân không xuyên khối đặc, gọi lại ra cùng kết quả |
| F28-TC-03 | AC3 | Vitest cùng file: nhịp lung linh trong [0, 1], hai cột khác pha |
| F28-TC-04 | AC4 | Playwright `tests/e2e/dapple.test.ts`: bật thì hiện, tắt cờ thì ẩn |
| F28-TC-30 | AC5 | Kiểm tay, chờ người chơi (`docs/playtest_checklist.md` §C8) |
