# Validation F29

| Mã | AC | Cách kiểm |
| --- | --- | --- |
| F29-TC-01 | AC1 | Vitest `tests/unit/audio/forest_music.test.ts`: dữ liệu thật hợp lệ, trường sai báo tên, độ dài bè |
| F29-TC-02 | AC2 | Vitest cùng file: quét mọi cặp nốt cùng vang của các lớp |
| F29-TC-03 | AC3 | Vitest cùng file: dấu nối, dấu nghỉ, hợp âm |
| F29-TC-04 | AC4 | Playwright `tests/e2e/forest_music.test.ts`: kết xuất bằng `OfflineAudioContext`, đo đỉnh và khoảng im |
| F29-TC-05 | AC5 | F6B-TC-01…09, F9-TC-03 |
| F29-TC-30 | AC6 | Kiểm tay, chờ người chơi (`docs/playtest_checklist.md` §C8). Nhạc soạn theo luật hòa âm và đo bằng máy, chưa có tai người nghe thử |
