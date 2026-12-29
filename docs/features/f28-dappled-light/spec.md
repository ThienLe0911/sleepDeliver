# F28 — Nắng Loang

Trạng thái: Accepted (người dùng ủy quyền duyệt, 2026-12-29)

## Bối cảnh

Người chơi: "Tạo cho ánh sáng lập lờ hơn chút để mang vibe rừng rậm, có mảng sáng tối đan xen chứ không chỉ sáng trưng như hiện tại."

## Yêu cầu

- **FR1 Bóng tán lá:** hai lớp bóng loang phủ cảnh, trôi lệch nhau nên mảng sáng tối đổi hình liên tục. Lớp đậm nằm sau nhân vật, lớp nhạt phủ lên nhân vật để Lam đi qua sáng rồi tối.
- **FR2 Cột nắng:** từ khe tán rọi xuống mặt đi, có vũng sáng dưới chân, mỗi cột tỏ mờ theo nhịp riêng.
- **FR3 Đèn của Lam:** quầng ấm quanh Lam, lung linh nhẹ, đủ thấy đường trong vùng tối.
- **FR4 Theo phòng:** độ đậm và màu bóng, độ sáng cột nắng khai trong `data/visuals/atmosphere.json`; ánh nền hạ xuống.
- **FR5 Cờ:** tất cả tắt cùng cờ "Ánh sáng" trong menu; bộ tự giảm hiệu ứng (F16) vì vậy cũng tắt được.

## Quy tắc

- **BR1:** nhân vật, quái, vật cản chỉ bị phủ lớp nhạt: tối nhất vẫn giữ ít nhất 60% độ sáng.
- **BR2:** cột nắng không mọc trong khối đặc.
- **BR3:** chỉ vẽ, không đổi mô phỏng.

## Tiêu chí nghiệm thu

- **AC1:** thông số từng phòng hợp lệ, sai thì báo tên trường; lớp phủ lên nhân vật đạt BR1 ở mọi phòng.
- **AC2:** cột nắng đứng trên mặt đi thật, đỉnh chạm trần hoặc khối phía trên, tất định theo phòng.
- **AC3:** độ sáng mỗi cột thay đổi theo thời gian và lệch pha nhau, luôn trong [0, 1].
- **AC4:** tắt cờ Ánh sáng thì bóng, cột nắng, quầng đèn đều ẩn.
- **AC5:** người chơi thấy rừng lập lờ sáng tối mà vẫn rõ quái, hố, gai (kiểm tay).
