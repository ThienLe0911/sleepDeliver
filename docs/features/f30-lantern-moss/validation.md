# Validation F30

| Mã | AC | Cách kiểm |
| --- | --- | --- |
| F30-TC-01 | AC1 | Vitest `tests/unit/world/lantern.test.ts`; bản đồ hợp lệ ở F10B-TC-02 |
| F30-TC-02 | AC2 | Vitest `tests/unit/world/moss_rooms_*.test.ts`: người máy dò từng phòng từ mọi cửa vào |
| F30-TC-03 | AC3, AC6 | Vitest `lantern.test.ts`, `tests/unit/save/save.test.ts` |
| F30-TC-04 | AC4 | Vitest `tests/unit/enemies/moss_enemies.test.ts` |
| F30-TC-05 | AC5 | Vitest `tests/unit/audio/forest_music.test.ts` (không nửa cung), `lantern.test.ts`; Playwright kết xuất nhạc và dung lượng mỗi khu |
| F30-TC-06 | AC3 | Playwright `tests/e2e/lantern_moss.test.ts`: chém đèn, bắn dây trong game thật |
| F30-TC-07 | AC5 | Playwright cùng file: đi từ Khu 1 sang, nhạc đổi, Khu 1 vẫn ngủ |
| F30-TC-30 | AC7 | Kiểm tay, chờ người chơi (`docs/playtest_checklist.md` §C9) |

Lỗi tìm thấy khi kiểm: chưa ghi nhận lỗi nào còn mở.
