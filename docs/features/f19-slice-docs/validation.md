# Validation F19

| Mã | AC | Kết quả |
| --- | --- | --- |
| F19-TC-01 | AC1 | ✅ Vitest `tests/unit/docs/docs.test.ts`: 5 tài liệu tồn tại, liên kết tương đối hợp lệ |
| F19-TC-02 | AC2 | ✅ Vitest: mọi đường dẫn trong dấu huyền tồn tại |
| F19-TC-03 | AC3 | ✅ Vitest: dòng `slice-facts` của `status_slice.md` khớp `data/` (7 phòng, 5 thư, 2 ghế, 3 loại quái, 1 trùm) |
| F19-TC-04 | AC4 | ✅ Vitest: mọi TC-30 còn chờ trong validation có trong `playtest_checklist.md` |
| F19-TC-05 | AC5 | ✅ Vitest: `architecture.md` có ghi chú và §12 |
| F19-TC-06 | AC6 | ✅ CI thật (xem mục dưới) |
| F19-TC-07 | AC7 | ⏳ typecheck, lint, 769 Vitest xanh cục bộ; CI xanh chờ lần chạy cuối trên PR |
| F19-TC-30 | — | ⏳ Kiểm tay: người dùng chơi theo `docs/playtest_checklist.md` |

## F19-TC-06 (F17-TC-03)

Commit tạm `6cd8491` (test e2e `expect(1).toBe(2)`, đã hoàn lại) trên PR #31:

- `check` xanh (Vitest không chạm e2e).
- e2e shard 1, 2, 3 chạy xong và xanh (khoảng 2–4 phút); shard 4 chứa ca đỏ, đỏ sau ~5 phút.
- Job tổng hợp `test` đỏ (đúng tên check cũ), chỉ vài giây sau khi shard cuối xong.
- Artifact `e2e-results-4` có mặt; các shard xanh không tạo artifact.

Kết luận: thất bại một shard làm `test` đỏ, không hủy các shard khác, và để lại artifact để xem lỗi. Đây cũng là bằng chứng F17-TC-03.
