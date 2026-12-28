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
| F19-TC-08 | Lỗi nóng | ✅ e2e `tests/e2e/khu1.test.ts`: qua cửa ở phòng nghệ thuật (hậu kỳ bật), không `pageerror`, dựng được phòng kề (đỏ trước khi sửa, xanh sau) |
| F19-TC-30 | — | ⏳ Kiểm tay: người dùng chơi theo `docs/playtest_checklist.md` |

## F19-TC-06 (F17-TC-03)

Commit tạm `6cd8491` (test e2e `expect(1).toBe(2)`, đã hoàn lại) trên PR #31:

- `check` xanh (Vitest không chạm e2e).
- e2e shard 1, 2, 3 chạy xong và xanh (khoảng 2–4 phút); shard 4 chứa ca đỏ, đỏ sau ~5 phút.
- Job tổng hợp `test` đỏ (đúng tên check cũ), chỉ vài giây sau khi shard cuối xong.
- Artifact `e2e-results-4` có mặt; các shard xanh không tạo artifact.

Kết luận: thất bại một shard làm `test` đỏ, không hủy các shard khác, và để lại artifact để xem lỗi. Đây cũng là bằng chứng F17-TC-03.

## Lỗi nóng: màn đen khi qua cửa (phát hiện khi người dùng chơi thử)

Người dùng báo: chạy tới rìa phòng thì còn màn hình đen. Tái hiện trên bản Pages bằng trình duyệt headless: `pageerror` "node constructor FilterLutBlend already exists". Nguyên nhân gốc: mỗi phòng dựng lại scene và `createPostFxFactories` gọi `addNodeConstructor` lần nữa; Phaser ném lỗi khi trùng tên (hàm `registerLutNode` ghi "idempotent" nhưng không phải). Các e2e đổi phòng trước đó đều chạy `?plain=1` (không hậu kỳ) nên bỏ sót. Sửa: đăng ký không lặp ở `src/visuals/lut_filter.ts` và `src/visuals/basic_filters.ts`; thêm F19-TC-08 chạy đường vẽ đầy đủ.

## Phản hồi chơi thử đầu tiên (2026-12-28)

- Chơi trọn ~6 phút, mất máu 3–4 lần; hạ trùm. Ảnh chụp cho thấy khu đã chìm vào giấc ngủ (đèn ấm, mưa thưa).
- **Trùm chết trước khi ra đòn:** `maxHealth` 20 quá thấp. Đổi thành 80 (xem `docs/features/f10-khu1-assembly/playtest.md`). Test đơn vị đọc `maxHealth` từ dữ liệu nên không đổi.
- **Không nghe âm thanh:** engine chạy được trên bản Pages (kiểm bằng trình duyệt headless: `AudioContext` `running`, đang lên lịch nốt; e2e F6B/F12 xanh). Ảnh chụp có biểu tượng loa gạch chéo của Chrome ở thanh địa chỉ, nên nhiều khả năng tab hoặc trang đang bị tắt tiếng. Chờ người dùng xác nhận sau khi bật tiếng.
- **Nhân vật và quái là khối chữ nhật:** placeholder theo thiết kế (`tools/make_placeholder_art.mjs`); cần tài nguyên hình ảnh thật, xem đề xuất trong trò chuyện.
