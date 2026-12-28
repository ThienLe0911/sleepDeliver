# Validation F19

| Mã | AC | Kết quả |
| --- | --- | --- |
| F19-TC-01 | AC1 | ✅ Vitest `tests/unit/docs/docs.test.ts`: 5 tài liệu tồn tại, liên kết tương đối hợp lệ |
| F19-TC-02 | AC2 | ✅ Vitest: mọi đường dẫn trong dấu huyền tồn tại |
| F19-TC-03 | AC3 | ✅ Vitest: dòng `slice-facts` của `status_slice.md` khớp `data/` (7 phòng, 5 thư, 2 ghế, 3 loại quái, 1 trùm) |
| F19-TC-04 | AC4 | ✅ Vitest: mọi TC-30 còn chờ trong validation có trong `playtest_checklist.md` |
| F19-TC-05 | AC5 | ✅ Vitest: `architecture.md` có ghi chú và §12 |
| F19-TC-06 | AC6 | ⏳ chạy trên CI của PR F19 (xem mục dưới) |
| F19-TC-07 | AC7 | ⏳ typecheck, lint, 769 Vitest xanh cục bộ; e2e và CI chờ |
| F19-TC-30 | — | ⏳ Kiểm tay: người dùng chơi theo `docs/playtest_checklist.md` |

## F19-TC-06 (F17-TC-03)

Chưa chạy.
