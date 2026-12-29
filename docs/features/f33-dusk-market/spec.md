# F33 — Khu 3: Chợ Nổi Hoàng Hôn

Trạng thái: Accepted (người dùng yêu cầu làm Khu 3 và đã ủy quyền duyệt, 2026-12-29)

Nguồn: GDD §Các khu vực > 3. Chợ Nổi Hoàng Hôn, §Bản cập nhật Rừng Vĩnh Dạ > Khu 3; ADR 016.

## Yêu cầu

- **FR1 Khu:** `zone_dusk_market`, năm phòng nối nhau, vào từ sân Mẹ Rễ sau khi Khu 2 ngủ. Có nền, bảng màu và nhạc riêng.
- **FR2 Mặt nước:** ngã xuống nước mất 1 tim rồi đứng lại chỗ an toàn. Ghe chở Lam đi; bè lục bình đứng lâu thì chìm; hoa súng nảy.
- **FR3 Đèn ghe:** đèn trên ghe chợ thắp được như đèn lồng Khu 2. Thắp hết thì được bùa.
- **FR4 Cá Mặc Cả:** nổi bọt báo hiệu, phóng khỏi nước theo vòng cung về phía Lam. Cắn trúng thì lấy dầu; hết dầu mới mất tim.
- **FR5 Nón Lá Bay:** nghiêng mình lấy đà, bay thẳng, nảy giữa các vách rồi chao đảo nghỉ.
- **FR6 Ghe Không Người:** trôi lại gần, lùi lấy đà, đâm ngang trên mặt nước rồi trôi lờ đờ.
- **FR7 Bùa:** *Vảy Mặc Cả* (ngã nước không mất tim, cá không lấy được dầu), *Túi Bụi Mơ* (thêm một nửa bụi mơ), *Hạc Giấy* (ru ngủ một con quái thì hồi dầu).
- **FR8 Kể chuyện:** bốn trang nhật ký 10–13, lời dẫn từng phòng, đoạn kết khu.
- **FR9 Thu thập:** hạt mơ, trang và đèn đếm theo khu.

## Quy tắc

- **BR1:** không có Ghe Giấy vẫn đi trọn khu tới trùm; chỉ hạt và trang gắn cờ `boat` là phải quay lại.
- **BR2:** quái nào cũng báo hiệu ít nhất 0,45 giây trước khi gây đau.
- **BR3:** khu tải dưới 10 MB gzip.

## Ngoài phạm vi

Mua bán, câu cá, Khu 4–6.

## Tiêu chí nghiệm thu

- **AC1:** dữ liệu khu, phòng, quái, nhạc hợp lệ; cửa hai chiều khớp nhau.
- **AC2:** từ mọi cửa vào, với kỹ năng của người vừa xong Khu 2, tới được mọi cửa ra và mọi thứ không gắn cờ `boat`.
- **AC3:** ngã nước mất đúng 1 tim và về chỗ an toàn; đang mang Vảy Mặc Cả thì không mất.
- **AC4:** ba quái báo hiệu rồi mới đánh; cá lấy dầu trước, tim sau; nón nảy trong khoảng trống; ghe không ra khỏi mặt nước.
- **AC5:** thắp đủ đèn ghe thì có Túi Bụi Mơ; ba bùa có tác dụng đúng như lời tả.
- **AC6:** nhạc hai trạng thái, không nửa cung chồng nhau; khu tải dưới 10 MB.
- **AC7:** khu đẹp, chill, có nhịp nghỉ (kiểm tay).
