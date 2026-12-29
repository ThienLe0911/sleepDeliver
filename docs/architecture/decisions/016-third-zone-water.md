# ADR 016: Mở phạm vi sang Khu 3; nước là dữ liệu đường rừng

- Trạng thái: Accepted (2026-12-29, người dùng yêu cầu: "làm tiếp Khu 3 đi")

## Bối cảnh

Khu 3 trong GDD là chợ nổi: phần lớn sàn là nước, trùm sống dưới nước, và kỹ năng thưởng cho phép lướt trên nước. Tới nay hố chỉ là "rơi quá sâu", chưa có mặt nước nào mà mô phỏng biết tới.

## Quyết định

- Mở phạm vi cho **Khu 3 – Chợ Nổi Hoàng Hôn** (F33–F35). Khu 4–6, trùm cuối, câu cá, máy hát, hậu game vẫn ngoài phạm vi.
- Mặt nước là trường `waters` của phòng, do `TrailWorld` xử lý như hố và gai. Chưa có Ghe Giấy thì chìm quá mức cho phép là ngã nước (1 tim, về chỗ an toàn). Có Ghe Giấy thì mặt nước là một `Solid` một chiều, nên mọi state của Lam dùng được ngay, không thêm state mới.
- Đà lướt là `Player.surfFactor`, nhân với `paceFactor` của bào tử. `TrailWorld` đặt khi Lam chạm mặt đỡ, nên nhảy từ mặt nước giữ được đà.
- Trùm lặn khai bằng `BossData.dives`. `Boss.depth` là `under`, `warning`, `rising` hoặc `up`; chỉ `up` mới nhận đòn. Đòn mới `surfacing` và `pageRain` là executor bình thường. Trùm vẫn thua theo cách `health` của ADR 015.
- Đòn cắn của Cá Mặc Cả mang `AttackInfo.oilPrice`: còn đủ dầu thì mất dầu thay cho tim. Phân xử nằm ở `Player.resolveHit`, cùng chỗ với đỡ và parry.
- Hình riêng từng khu cho cùng một loại vật (đảo trôi, bệ mục, nấm nảy, đèn) tra theo bảng `zoneSkin`; vắng thì dùng hình gốc.
- **Không tăng version bản lưu**: kỹ năng, hạt, trang, đèn đều là id trong các tập đã có.

## Hệ quả

- Khu nào cũng đặt được mặt nước mà không sửa mã.
- Người máy dò phòng phải biết nước: không có Ghe Giấy thì nước là hố, có thì là sàn.
