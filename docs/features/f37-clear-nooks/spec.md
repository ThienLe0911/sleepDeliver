# F37 — Hốc bùa rõ lối vào

Trạng thái: Accepted (người chơi yêu cầu "Làm rõ lối vào", 2026-12-31)

## Bối cảnh

Người chơi đứng trên cành cao Trại Cổ Mộc, thấy bùa Gió Lá và nhảy thẳng vào từ bên phải, bị chặn nhiều lần: "tôi cứ nghĩ lối vào nằm bên phải vật phẩm, chỗ bụi cây". Vách kín của hốc vẽ cùng kiểu lá với bụi trang trí đi xuyên được, còn khe vào bên trái không có gì gợi ý. Rà cả ba khu: năm hốc có vách mỏng dễ nhầm như vậy (Cửa Rừng, Đồng Ma Trơi, Trại Cổ Mộc, Suối Rêu, sân Đền).

## Yêu cầu

- **FR1 Nhận hốc:** `nookOf` đọc khối rậm quanh bùa, cho biết phía nào là vách kín, phía nào là cửa. Hốc hở cả hai bên hoặc không có trần thì không phải hốc kín.
- **FR2 Vách rễ:** vách kín mỏng phủ một mảng rễ và thân gỗ đan dày, màu gỗ ấm khác hẳn lá, phủ trọn bề cao của lối nhìn vào bùa.
- **FR3 Cửa sáng:** cửa hốc hắt ánh sáng ấm và có vài đom đóm bay từ ngoài vào tới bùa. Nhặt bùa rồi thì ánh sáng và đom đóm tắt, vách rễ vẫn còn.
- **FR4 Không đổi:** địa hình, vị trí bùa, va chạm, độ khó.

## Tiêu chí nghiệm thu

- **AC1:** bảy hốc kín nhận đúng phía vách và phía cửa; hốc hở hai bên (bùa Vảy Mặc Cả) không bị gắn vách.
- **AC2:** đúng năm vách mỏng có mảng rễ, mảng phủ kín bề cao lòng hốc và không lấn quá mép cửa.
- **AC3:** ánh sáng và đom đóm hiện khi chưa có bùa, tắt sau khi nhặt.
- **AC4:** không sửa file nào trong `data/rooms/`; mỗi khu vẫn dưới 10 MB.
- **AC5:** người chơi nhìn là biết vào từ phía nào (kiểm tay).

## Ngoài phạm vi

Đổi hình các khối rậm khác; thêm chữ hướng dẫn hay mũi tên.
