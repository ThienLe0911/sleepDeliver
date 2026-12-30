# F27 — Mộc Linh

Trạng thái: Accepted (người dùng ủy quyền duyệt, 2026-12-29). Hình (FR1, FR3, FR5) được [F36](../f36-lam-soul/spec.md) thay; FR2, FR4, BR1 vẫn hiệu lực.

## Bối cảnh

Người chơi muốn nhân vật chính là "1 sinh vật huyền huyễn không có thật để tạo 1 thế giới ảo". Lam nay là một Mộc Linh: linh thú rêu và gỗ, tai mèo, sừng xoắn, mắt phát sáng, tay chân cành cây, áo choàng lá vàng, cầm kiếm mầm.

## Yêu cầu

- **FR1 Hình:** mọi trạng thái của Lam (đứng, chạy, nhảy, rơi, ba đòn chém, đỡ, chiêu đèn, ngồi, lướt sương, trúng đòn, ngã) dùng bộ Mộc Linh, có albedo và normal.
- **FR2 Chuyển động:** các trạng thái lặp nối vòng liền; chạy tối thiểu 16 khung mỗi vòng, đứng 32 khung.
- **FR3 Nguồn:** đầu, tai, thân lấy từ tranh "Forest spirit" (PepperRacoon, CC-BY 3.0); ghi công trong `LICENSE.txt` cạnh ảnh và trong README. Bộ ảnh sinh lại được bằng `tools/make_wood_spirit.py`.
- **FR4 Cốt truyện:** lời dẫn gọi Lam là Mộc Linh ở màn đầu và dòng tiêu đề.
- **FR5 Tiêu đề:** tranh màn tiêu đề vẽ Mộc Linh, sinh từ cùng công cụ.

## Quy tắc

- **BR1:** không đổi khung va chạm, tầm đánh, thời lượng đòn, chỉ số.

## Tiêu chí nghiệm thu

- **AC1:** mỗi trạng thái của Lam có clip hợp lệ trỏ tới sheet Mộc Linh, đủ số khung FR2.
- **AC2:** thời lượng các clip một lần bằng thời lượng trước F27.
- **AC3:** ảnh và giấy phép có trong bản dựng; README ghi công; bản dựng vẫn dưới 10 MB.
- **AC4:** lời dẫn đầu và dòng tiêu đề nhắc tới Mộc Linh.
- **AC5:** người chơi thấy nhân vật đẹp, có hồn, đọc rõ động tác (kiểm tay).

## Ngoài phạm vi

Chọn nhân vật; đổi quái, trùm, nhân vật phụ.
