# Validation F31

| Mã | AC | Cách kiểm |
| --- | --- | --- |
| F31-TC-01 | AC1 | Vitest `tests/unit/bosses/mother_root.test.ts` |
| F31-TC-02 | AC2 | Vitest cùng file |
| F31-TC-03 | AC3 | Vitest cùng file |
| F31-TC-04 | AC4 | Vitest cùng file: đo thời gian báo trước của mọi rễ trong 40 giây, đo khe hở |
| F31-TC-05 | AC5 | Vitest cùng file |
| F31-TC-06 | AC6 | Vitest cùng file; Playwright `tests/e2e/lantern_moss.test.ts` |
| F31-TC-30 | AC7 | Kiểm tay, chờ người chơi (`docs/playtest_checklist.md` §C9) |

Lỗi tìm thấy khi kiểm: Sóng Rễ và Răng Lược bắt đầu giữa nhịp nên chỉ báo trước 0,82 giây; nay chờ đúng nhịp mới nứt, lời báo luôn trọn 1,3 giây.
