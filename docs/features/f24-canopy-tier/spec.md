# F24: Tầng Tán Cây và đường đi sau trùm

**Trạng thái:** Đã duyệt (người dùng ủy quyền PM duyệt; góp ý 2026-12-28). Nền: F23, ADR 013.

## 1. Vấn đề

Hai góp ý của người chơi:

1. Muốn rừng có nhiều tầng, leo được lên tầng trên thay vì chỉ đi ngang. Ở F23 chỉ Đường Tán Cao là phòng leo dọc.
2. Hạ trùm, có Bước Sương rồi không biết đi đâu; rơi xuống vực thì không chết mà cũng không kết thúc.

Nguyên nhân của điểm 2 (đọc mã bản F22): khi trùm bị hạ, `BossFight` chuyển sang `defeated` và thôi kiểm tra rơi, nên Lam rơi mãi. Lam còn đứng trên các đảo của pha 2, cách sân đền 600 px, không có đường về rõ ràng. F23 đã làm rơi hố có hậu quả ở mọi phòng; F24 làm nốt đường về và chỉ dẫn.

## 2. Mục tiêu

Mỗi phòng đi ngang có một con đường thứ hai trên tán cây, thấp thoáng từ dưới đất, tự chọn lên hay không. Sau trùm luôn có câu trả lời cho "giờ đi đâu".

## 3. Ngoài phạm vi

Khu 2. Dây leo bám được (cần thêm phím lên/xuống trên cảm ứng). Quái mới.

## 4. Yêu cầu

| Mã | Nội dung |
| --- | --- |
| FR1 | Năm phòng Cửa Rừng, Đồng Ma Trơi, Trại Cổ Mộc, Suối Rêu, Cổng Đền Nguyệt cao thêm 1100 px và có tầng tán cây gồm các **cành lớn** (đứng được, nhảy xuyên từ dưới lên). Đường chính dưới đất giữ nguyên. |
| FR2 | Mỗi phòng một cách leo: nấm nảy hoặc bệ bậc thang. Tán cây Cửa Rừng và Đồng Ma Trơi lên được khi chưa có Cánh Đom Đóm; các phòng sau cần kỹ năng này. |
| FR3 | Có **cửa trên cao** nối tán cây Cửa Rừng ↔ Đồng Ma Trơi và Trại Cổ Mộc ↔ Suối Rêu. |
| FR4 | Rơi khỏi tán cây mà bên dưới có đất thì chỉ rơi xuống tầng dưới, không mất tim. Rơi trúng hố vẫn mất 1 tim và về cành vừa đứng. |
| FR5 | Thêm 24 hạt mơ trên tán, tổng 60, vẫn 12 hạt một tim. Vẫn đúng bốn hạt và một trang cần Bước Sương; ba hạt cần Bước Sương ở phòng nhiều tầng dời lên trên tán. Id hạt cũ giữ nguyên. |
| FR6 | **Cổng Nguyệt:** hạ trùm và rừng đã ngủ thì một cổng mở trên đảo cuối, đưa Lam về Trại Cổ Mộc. |
| FR7 | **Chỉ dẫn:** đoạn kết và lời dẫn nói rõ đi về Cổng Nguyệt rồi đi đâu tiếp. Vào phòng nào, dưới tên phòng hiện số hạt mơ đã nhặt trong phòng, trang nhật ký còn thiếu và có gì cần Bước Sương. |
| FR9 | **Tự giảm hiệu ứng trên máy rất yếu:** khung dài hơn 1 giây chỉ bị bỏ qua khi lẻ tẻ; ba khung liên tiếp như vậy thì tính là máy chậm (trước đây máy càng yếu càng không được giảm, CI phát hiện). |
| FR8 | **Kết trọn vẹn:** rừng đã ngủ, đủ 5 trang và 60 hạt thì hiện đoạn kết thứ hai, một lần mỗi phiên. |

## 5. Tiêu chí nghiệm thu

| AC | Nội dung | Ca |
| --- | --- | --- |
| AC1 | Người máy lên được tán cây, tới mọi cành, hạt và cửa của mỗi phòng; hai phòng đầu không cần kỹ năng | F24-TC-01 |
| AC2 | Rơi từ tán xuống đất không mất tim; rơi xuống hố thì mất | F24-TC-02 |
| AC3 | 60 hạt, đúng bốn hạt cần Bước Sương | F23-TC-09 (sửa số) |
| AC4 | Cổng Nguyệt đóng khi trùm còn thức, mở khi rừng ngủ; từ đảo nào cũng tới được | F24-TC-03 |
| AC5 | Dòng chỉ dẫn dưới tên phòng đúng theo tiến độ | F24-TC-04 |
| AC6 | Lời dẫn theo tầng và theo trạng thái ngủ; đoạn kết trọn vẹn chỉ khi đủ | F24-TC-05 |
| AC7 | Game thật: hạ trùm, rơi vực không kẹt, qua Cổng Nguyệt về trại; đứng trên tán cây | F24-TC-06 |
| AC9 | Máy vẽ mỗi khung trên 1 giây vẫn được tắt bớt hiệu ứng | F24-TC-07 |
| AC8 | Vui, đọc được | F24-TC-30 (kiểm tay) |
