# Validation F26

| Mã | AC | Cách kiểm |
| --- | --- | --- |
| F26-TC-01 | AC1 | Vitest `tests/unit/growth/growth.test.ts`: số ô theo trang; tự gắn khi còn ô; không gắn bùa chưa có |
| F26-TC-02 | AC2 | Vitest `growth.test.ts`: từng bùa đổi đúng chỉ số, tháo hết về đúng gốc; mọi cấp rèn hợp lệ và chỉ mạnh lên; dữ liệu sai bị báo tên trường |
| F26-TC-03 | AC3 | Vitest `tests/unit/growth/charm_effects.test.ts`: Mèo Ngủ, Trăng Khuyết, Gương Suối, Vỏ Cây đúng điều kiện và hồi chiêu |
| F26-TC-04 | AC4 | Vitest `growth.test.ts`: thiếu bụi hoặc hết cấp thì không rèn, trừ đúng giá; không ngồi trại thì nút rèn khóa (F26-TC-07, F26-TC-08) |
| F26-TC-05 | AC5 | Vitest `tests/unit/save/save.test.ts`: bản lưu 2 lên 3 được bù; bản lưu 3 đi vòng; trường sai kiểu bị từ chối |
| F26-TC-06 | AC6 | Vitest `growth.test.ts`: cộng bụi mơ trên dữ liệu thật, 3–6 cấp trước trùm, tìm hết được trên 85% bảng rèn |
| F26-TC-07 | FR1, FR5 | Vitest `growth.test.ts`: mỗi bùa đúng một chỗ lấy; sổ tay khóa đúng chỗ; mọi câu chữ có trong bảng văn bản |
| F26-TC-08 | AC7 | e2e `tests/e2e/growth.test.ts`: nhặt bùa, tháo, gắn lại từ menu; ngồi trại, rèn, tải lại vẫn còn |
| F26-TC-30 | AC8 | Kiểm tay, chờ người chơi (`docs/playtest_checklist.md` §C7) |

Blast radius: bản lưu lên phiên bản 3 (bản cũ tự nâng); `CombatWorld`, `TrailWorld`, `DreamSeeds` thêm cổng tùy chọn, không gắn gì thì chạy như trước; máu Thạch Vệ 80 lên 100.
