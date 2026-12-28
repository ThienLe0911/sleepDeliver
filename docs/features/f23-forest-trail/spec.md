# F23: Đường Xuyên Rừng (vượt chướng ngại, góc nhìn rộng, lý do ở lại)

**Trạng thái:** Đã duyệt (người dùng ủy quyền PM duyệt spec và tasks; góp ý chơi thử 2026-12-28). Nền: F22, ADR 013.

## 1. Vấn đề

Góp ý của người chơi: đi ngang nhiều, ít nhảy; nhân vật to, muốn nhìn rộng hơn; đẹp nhưng chưa có lý do ở lại lâu.

Đối chiếu dữ liệu: sàn cả sáu phòng rừng là **một khối phẳng dài hết phòng**, không có hố hay bẫy, nên mọi bệ đều bỏ qua được. Kỹ năng duy nhất (Bước Sương) nhận sau trận trùm, khi không còn gì để dùng. Ngoài năm trang nhật ký không có gì để tìm, và tìm được cũng không mạnh lên.

## 2. Mục tiêu

Đi qua rừng là một chuỗi quyết định bằng chân: nhìn, tính, nhảy, sửa sai trên không. Giữa đường có một kỹ năng mới làm đổi cách đi. Lệch đường thì được thưởng.

## 3. Ngoài phạm vi

Khu 2. Bám tường, móc dây. Đổi nhịp hay máu của trùm và quái. Thêm sự kiện EventBus.

## 4. Yêu cầu

| Mã | Nội dung |
| --- | --- |
| FR1 | **Góc nhìn:** phòng rừng dùng zoom 0,64 (trước 0,85), trùm 0,66/0,62 (trước 0,8/0,7), ngồi nghỉ 0,58. Hình Lam, quái, trùm nhỏ lại 14% so với thế giới; **hitbox giữ nguyên**. Lam trên màn hình nhỏ hơn khoảng 35%. |
| FR2 | **Tốc độ:** chạy 450 px/s (trước 380) để cảm giác trên màn hình không chậm đi khi máy lùi ra. |
| FR3 | **Bệ một chiều:** bệ mỏng nhảy xuyên từ dưới lên, đáp được từ trên xuống. |
| FR4 | **Hố và bụi gai:** rơi xuống hố hoặc chạm gai mất 1 tim rồi về chỗ đứng an toàn gần nhất (không phải về trại). Rơi sâu hơn `fallLimitPx` so với chỗ an toàn cũng tính là hố. Hết tim thì về trại như cũ. |
| FR5 | **Đảo trôi:** bệ đi qua lại giữa hai điểm, chở theo người đứng trên. **Bệ mục:** rung rồi sụp sau khi bị giẫm, mọc lại sau vài giây. **Nấm nảy:** bật Lam lên cao và trả lại lượt nhảy trên không. |
| FR6 | **Cánh Đom Đóm:** nhảy thêm một lần trên không, nhận ở miếu nhỏ giữa Trại Cổ Mộc. Từ Suối Rêu trở đi đường chính cần kỹ năng này. Bước Sương vẫn là phần thưởng của trùm, mở các chỗ xa. |
| FR7 | **Hạt mơ:** 36 hạt rải khắp sáu phòng rừng, phần lớn đặt trên đường nhảy hoặc chỗ lệch đường; bốn hạt chỉ tới được bằng Bước Sương. Cứ 12 hạt thêm 1 tim tối đa. HUD hiện số hạt; đoạn kết hiện tổng. |
| FR8 | **Bản đồ:** dựng lại sáu phòng rừng với cao độ thay đổi, mỗi phòng một trò chính: R1 hố và gai; R2 đảo trôi và bệ mục; R3 nấm nảy, vách đá, Cánh Đom Đóm; R4 thang nước và bãi gai; R5 **leo dọc** thân cây; R6 tổng hợp trước trùm. Đi được cả hai chiều. |
| FR9 | **Lưu:** hạt mơ và kỹ năng nằm trong bản lưu (version 2). Bản lưu cũ đã từng ngồi trại được cấp sẵn Cánh Đom Đóm để không kẹt. |
| FR10 | Lời dẫn dạy từng thứ ngay trước chỗ gặp lần đầu. Mọi vật mới có hình vẽ cùng phong cách F22 và có tiếng. |
| FR11 | Yêu Tinh không bước ra khỏi mặt đất nó đứng. |

Mọi thông số nằm trong `data/player/double_jump_tuning.json` và `data/world/trail_tuning.json`; vị trí nằm trong dữ liệu phòng.

## 5. Tiêu chí nghiệm thu

| AC | Nội dung | Ca |
| --- | --- | --- |
| AC1 | Bệ một chiều, đảo trôi, bệ mục, nấm nảy, hố và gai đúng FR3 đến FR5 | F23-TC-01 đến TC-05 |
| AC2 | Cánh Đom Đóm: đúng một lần mỗi lượt trên không, chỉ khi đã có kỹ năng, không ăn mất nhảy thường | F23-TC-06 |
| AC3 | Hạt mơ: nhặt một lần, đủ 12 thì thêm tim, lưu và nạp lại; bản lưu version 1 lên version 2 | F23-TC-07, TC-08 |
| AC4 | **Chơi được thật:** người máy dùng đúng vật lý của Lam đi hết từng phòng cả hai chiều với kỹ năng có ở thời điểm đó; mọi hạt và trang tới được; đúng bốn hạt và một trang cần Bước Sương | F23-TC-09 |
| AC5 | Không phòng rừng nào đi bộ thẳng qua được: phải nhảy mới tới cửa | F23-TC-10 |
| AC6 | Dữ liệu phòng sai thì lỗi nêu tên trường; Yêu Tinh ở yên trên đất của nó | F23-TC-11 |
| AC7 | Game thật: rơi hố, nhặt kỹ năng, nhặt hạt, zoom mới, không lỗi trang | F23-TC-12 |
| AC8 | Vui, đọc được, muốn quay lại | F23-TC-30 (kiểm tay) |

## 6. Rủi ro

- Phòng cao hơn khung nhìn nên lộ đất dưới chân: thêm lớp thân đất vẽ riêng, hố chìm trong sương.
- Lam nhỏ trên điện thoại: vẫn khoảng 11% chiều cao màn; hỏi lại ở lần chơi thử.
- Nhảy hai lần làm trùm dễ hơn: theo dõi ở F23-TC-30, chưa đổi máu trùm.
