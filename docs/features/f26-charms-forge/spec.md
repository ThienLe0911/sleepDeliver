# F26 — Bùa Rừng và Rèn

Trạng thái: Accepted (người dùng ủy quyền duyệt, 2026-12-28)

## Bối cảnh

Người chơi muốn "làm tiếp phần nâng cấp nhân vật". GDD §Hệ thống chiến đấu có "Tem thư: gắn tối đa 4 con, mỗi con một hiệu ứng" và ông chủ trạm nghỉ đổi thư lấy nâng cấp. F26 đưa cả hai vào bối cảnh mới: tem thư thành **bùa rừng**, chủ trạm thành **Bà Rêu**.

## Yêu cầu

- **FR1 Bùa:** tám bùa, mỗi bùa một ô. Bắt đầu 2 ô, cứ 2 trang nhật ký thêm một ô, tối đa 4.

| Bùa | Tác dụng | Chỗ lấy |
| --- | --- | --- |
| Gai Hồng | tầm chém xa hơn | Cửa Rừng |
| Lửa Ma Trơi | mỗi đòn trúng hồi nhiều dầu hơn | Đồng Ma Trơi |
| Mèo Ngủ | đứng yên một lúc thì hồi 1 tim, có hồi chiêu | Bà Rêu tặng khi ngồi trại lần đầu |
| Gió Lá | chạy nhanh hơn | Trại Cổ Mộc |
| Gương Suối | đỡ đúng nhịp thì dội sát thương và hồi dầu | Suối Rêu |
| Vỏ Cây | thỉnh thoảng chặn một lần mất tim do hố hoặc gai | Đường Tán Cao |
| Trăng Khuyết | đầy tim thì đòn thứ ba phóng lưỡi trăng | Cổng Đền Nguyệt |
| Đom Đóm Mẹ | hạt mơ tự bay về từ xa | hạ Thạch Vệ |

- **FR2 Nhặt bùa:** tới gần là nhặt. Còn ô trống thì tự gắn ngay. Hiện tên và tác dụng.
- **FR3 Bụi mơ:** quái ngủ thiếp, hạt mơ, trang nhật ký và trùm cho bụi mơ. Hết tim không mất bụi.
- **FR4 Rèn:** ngồi bên trại lửa thì tiêu bụi mơ nâng ba món, mỗi món ba cấp: Kiếm (sát thương), Đèn (rẻ dầu, mạnh, xa), Áo Rêu (thêm tim, bất tử lâu hơn sau khi trúng đòn).
- **FR5 Sổ tay:** một bảng duy nhất cho bùa và rèn. Mở từ menu tạm dừng (chỉ đổi bùa) hoặc bằng nút chém khi ngồi trại (đổi bùa và rèn). Dùng được bằng chuột, chạm, bàn phím và tay cầm.
- **FR6 Hiện hình:** vệt chém đổi màu theo cấp kiếm và to theo tầm; bụi mơ hiện cạnh số hạt mơ.
- **FR7 Lưu:** bản lưu phiên bản 3. Bản cũ được bù bụi mơ cho hạt và trang đã nhặt; ai đã hạ trùm được Đom Đóm Mẹ.
- **FR8 Cân bằng:** trùm từ 80 lên 100 máu để kiếm cấp 1–2 vẫn "vừa phải".

## Quy tắc

- **BR1:** mọi con số nằm trong `data/player/growth.json`.
- **BR2:** chỉ số đang dùng luôn tính lại từ chỉ số gốc, không cộng dồn lên giá trị đã đổi.
- **BR3:** không thêm sự kiện EventBus (ADR 009). Cách tổ chức ở ADR 014.
- **BR4:** như hạt mơ, tiến trình chỉ ghi đĩa khi ngồi trại; rèn và đổi bùa khi đang ngồi thì ghi ngay.

## Tiêu chí nghiệm thu

- **AC1:** số ô theo số trang: 2, 3, 4; không gắn quá số ô, không gắn bùa chưa có.
- **AC2:** gắn rồi tháo thì chỉ số về đúng gốc; từng bùa và từng cấp rèn đổi đúng chỉ số của nó.
- **AC3:** Mèo Ngủ, Vỏ Cây, Gương Suối, Trăng Khuyết chạy đúng điều kiện và hồi chiêu.
- **AC4:** bụi mơ cộng đúng nguồn; thiếu bụi, hết cấp hoặc không ngồi trại thì không rèn được.
- **AC5:** bản lưu 2 lên 3 giữ tiến trình và được bù; bản lưu 3 đi vòng không mất gì.
- **AC6:** tổng bụi mơ của một lượt chơi đủ 3–6 cấp trước trùm và đủ gần hết bảng rèn khi tìm hết: kiểm bằng phép cộng trên dữ liệu thật.
- **AC7:** trong game thật: nhặt bùa, gắn, tháo, ngồi trại, rèn, tải lại vẫn còn.
- **AC8:** thấy mạnh lên rõ mà trùm vẫn vừa phải (kiểm tay).

## Ngoài phạm vi

Bùa có cấp, bùa tốn nhiều ô, cửa hàng, hội thoại với Bà Rêu.
