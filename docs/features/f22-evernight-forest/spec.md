# F22: Rừng Vĩnh Dạ (bản cập nhật fantasy thám hiểm)

**Trạng thái:** Đã duyệt (người dùng ủy quyền PM duyệt spec và tasks, 2026-12-28). Nền: ADR 012. Thay thế phạm vi "bản thử" của F21.

## 1. Mục tiêu

Người chơi thấy một chuyến thám hiểm fantasy trọn vẹn: màn tiêu đề, khu rừng có chiều sâu và chuyển động, nhân vật hoạt họa mượt, câu chuyện kể dọc đường, trận trùm hoành tráng và một cái kết. Không còn hình chữ nhật tạm ở phòng thường.

## 2. Ngoài phạm vi

Không đổi hitbox, sát thương, nhịp trùm, bố cục bệ, luật nhặt thư, luật lưu. Không thêm Khu 2.

## 3. Yêu cầu

| Mã | Nội dung |
| --- | --- |
| FR1 | Nhân vật vẽ bằng sprite ở mọi phòng thường. Đối chiếu: Lam = nhà thám hiểm; quạ = Ma Trơi; Bầy Vé = Nấm Dù; Hành Khách = Yêu Tinh; trùm = Thạch Vệ. |
| FR2 | Clip khớp trạng thái mô phỏng: Yêu Tinh **hóa đá** khi bị nhìn, giơ chùy khi báo đòn, vung khi đánh; Nấm Dù xoáy bào tử vào khi báo, bung ra khi đánh; Thạch Vệ nện đất đúng nhịp vòng sát thương nổ. |
| FR3 | Chuyển động có đà: Lam nén/giãn khi nhảy và chạm đất, bụi khi chạy và đáp, bóng mờ khi Bước Sương, vệt chém khác nhau cho ba đòn, khiên và chiêu đèn là ánh sáng chứ không phải ô chữ nhật. |
| FR4 | Nền 7 lớp vẽ tay kiểu sương mù, cộng sương trôi, tia sáng, đom đóm, lá rơi. Mỗi phòng một sắc thái riêng (`data/visuals/atmosphere.json`). |
| FR5 | Khối chơi: đất, bệ, vách, đảo trôi phủ rêu nhận ánh sáng; trụ tinh thể thay cột đèn; cổng đá phát sáng ở lối sang phòng; trại lửa thay ghế đá; trang nhật ký thay phong bì; suối ở phòng nước. |
| FR6 | Nhân vật phụ chỉ để ngắm: Bà Rêu giữ lửa trại, Kiếm khách gác đền, slime nhỏ nhảy trong rừng. Không va chạm, không ảnh hưởng mô phỏng. |
| FR7 | Lời dẫn: `data/story/captions.json` đặt câu theo phòng và vị trí; mỗi câu ở lại tới khi bấm E hoặc rời xa (F39), xếp hàng, không khóa điều khiển. Vào phòng hiện tên phòng. |
| FR8 | Màn tiêu đề có tranh, tên game và thanh tải. Sau khi thắng trùm và rừng ngủ, hiện đoạn kết cùng số trang nhật ký đã tìm. |
| FR9 | HUD: tim, thanh dầu khung đồng, thanh máu trùm có tên, giấy da cho trang nhật ký. |
| FR10 | Năm trang nhật ký viết lại thành một mạch truyện, không còn `[PLACEHOLDER]`. |
| FR11 | `dist` ≤ 10 MB gzip; `?plain=1` không tải sprite nhân vật và nền. |

## 4. Tiêu chí nghiệm thu

| AC | Nội dung | Ca |
| --- | --- | --- |
| AC1 | Mọi trạng thái của ba loại quái và trùm ánh xạ đúng clip; pha nện của trùm chạm đất đúng lúc nhịp đồng hồ | F22-TC-01, TC-02 |
| AC2 | Dữ liệu sprite, khí quyển, lời dẫn sai thì validator nêu tên trường; phòng nào cũng có sắc thái và lời dẫn | F22-TC-03, TC-04 |
| AC3 | Lời dẫn hiện đúng vị trí, xếp hàng, bấm E thì không nói lại (F39) | F22-TC-05 |
| AC4 | Nén/giãn trở về 1 và luôn trong giới hạn | F22-TC-06 |
| AC5 | Văn bản: mọi khóa có thật, không còn chữ giữ chỗ | F22-TC-07 |
| AC6 | Game thật: 7 phòng dựng bằng sprite, không lỗi, hình tạm ẩn | F22-TC-08, F10B-TC-03 |
| AC7 | Lời dẫn, tên phòng, đoạn kết hiện trong game thật | F22-TC-09, TC-10 |
| AC8 | `?plain=1` không tải sprite; `dist` trong ngân sách | F22-TC-11, F0W-TC-01 |
| AC9 | Đẹp, mượt, đúng không khí | F22-TC-30 (kiểm tay) |

## 5. Rủi ro

- Máy yếu: bộ tự giảm hiệu ứng (F16) vẫn chạy; khí quyển dùng ít vật thể, không có shader mới.
- Hoạt họa lệch hitbox: sprite chỉ đọc trạng thái, thời lượng clip lấy theo tuning, soi ảnh chụp từng đòn.
