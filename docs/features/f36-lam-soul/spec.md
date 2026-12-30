# F36 — Hồn nhân vật: Lam là Cáo Rêu

Trạng thái: Accepted (người dùng chọn mẫu "B Cáo Rêu" ngày 2026-12-30; spec và tasks ủy quyền duyệt)

## Bối cảnh

Hình Lam ở F27 cắt từ một bức tranh tĩnh: mặt không đổi, tai và thân không uốn được, màu nâu rêu dễ chìm vào cảnh. Người chơi đã so ba mẫu mới trong cảnh thật của ba khu và chọn Cáo Rêu. Đợt này còn làm lại Ma Trơi (chỉ có 2 khung mỗi động tác) và nụ hoa đu dây (dễ lẫn với dây leo trang trí).

## Yêu cầu

- **FR1 Hình:** Lam vẫn là Mộc Linh, nay mang dáng Cáo Rêu: lông bạc hà sáng, tai nhọn có mầm, đuôi lá phát sáng ở chóp, khăn hổ phách, áo choàng rêu. Vẽ hoàn toàn bằng mã, sinh lại được bằng `tools/make_moss_fox.py`.
- **FR2 Đủ động tác cũ:** 13 clip của F27 giữ nguyên tên và thời lượng.
- **FR3 Động tác nối:** thêm xoay người, đáp đất, phanh, lộn vòng khi nhảy lần hai, đu dây, lướt nước, ngồi thức bên lửa. Tai, khăn, đuôi trễ nhịp theo đà.
- **FR4 Biểu cảm:** khi đứng yên, Lam ngước nhìn đèn vừa thắp, vui khi nhặt trang nhật ký hoặc bùa, co mình khi trùm sắp ra mặt, và thỉnh thoảng ngó quanh.
- **FR5 Ma Trơi:** ngọn lửa có mặt và tay; lơ lửng xanh và ngơ ngác, sắp lao thì đỏ và cau mày, khu ngủ thì nhắm mắt, ngủ thiếp thì tan thành đốm.
- **FR6 Nụ hoa đu dây:** hoa hồng phát sáng, nở khi tới gần, có vòng sáng và chữ nhắc nút theo phím đang đặt (điện thoại: ✋). Chưa có Dây Leo Đom Đóm thì chữ nhắc nói đang cần kỹ năng đó.
- **FR7 Tiêu đề:** tranh màn tiêu đề vẽ Cáo Rêu.

## Quy tắc

- **BR1:** không đổi khung va chạm, tầm đánh, thời lượng đòn, chỉ số, tầm đu dây.
- **BR2:** động tác nối và biểu cảm chỉ là hình. Mọi hành động của người chơi cắt ngang chúng ngay.
- **BR3:** lớp vẽ chỉ đọc mô phỏng.

## Tiêu chí nghiệm thu

- **AC1:** mọi clip của Lam và Ma Trơi trỏ tới sheet mới có thật; 13 clip cũ giữ thời lượng; đứng từ 32 khung, chạy từ 16 khung, Ma Trơi từ 8 khung mỗi động tác.
- **AC2:** bộ chọn clip trả đúng động tác nối, và nhường ngay khi trạng thái đổi.
- **AC3:** biểu cảm chỉ hiện lúc đứng yên, hết giờ thì về dáng đứng.
- **AC4:** chữ nhắc ở nụ hoa đúng ba trường hợp: chưa có kỹ năng, bàn phím, cảm ứng; đổi phím thì chữ đổi theo.
- **AC5:** mỗi khu vẫn tải dưới 10 MB.
- **AC6:** người chơi duyệt trước khi lên trang (kiểm tay).

## Ngoài phạm vi

Đổi quái khác, trùm, nhân vật phụ; chọn nhân vật; cơ chế mới.
