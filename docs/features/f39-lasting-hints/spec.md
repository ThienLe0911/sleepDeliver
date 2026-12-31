# F39 — Gợi ý ở lại tới khi đọc xong

Trạng thái: Accepted (người chơi, 2026-12-31: "các gợi ý đừng tắt nếu chưa nhấn E hoặc rời xa gợi ý, vì tôi nghĩ có lúc sẽ muốn đọc lại"; spec duyệt theo ủy quyền nền)

## Bối cảnh

Ba loại chữ tự tắt theo giờ dù người chơi chưa đọc xong: lời dẫn dọc đường (5,2 giây, mỗi phiên một lần), trang nhật ký (14 giây), đoạn kết kèm cách dùng kỹ năng mới (17 giây).

## Yêu cầu

- **FR1 Ở lại:** Lam còn ở gần chỗ gợi ý thì chữ còn nguyên, bao lâu cũng được.
- **FR2 Tắt bằng E:** bấm `interact` (✋ trên cảm ứng) thì chữ tắt và coi như đã đọc: lời dẫn đó không hiện lại trong phiên.
- **FR3 Tắt khi rời xa:** ra khỏi tầm gợi ý thì chữ tan, nhưng không sớm hơn thời gian hiện trước đây (chạy vụt qua vẫn kịp đọc).
- **FR4 Đọc lại:** quay lại chỗ cũ mà chưa bấm E thì lời dẫn hiện lại, kể cả khi đã sang phòng khác rồi về.
- **FR5 Nhiều gợi ý gần nhau:** hiện lần lượt; mỗi quãng đường thuộc về gợi ý vừa đi tới, nên gợi ý cảnh báo phía trước không bị câu cũ che.
- **FR6 Biết cách tắt:** dưới chữ có dòng nhỏ "E: đã đọc" theo phím đang gán, hoặc "✋ Đã đọc". Trên cảm ứng, trang nhật ký và đoạn kết không bị nút che.
- **FR7 Nhường chỗ:** đọc nhật ký, cú máy, đánh trùm, đoạn kết thì lời dẫn vẫn nhường chỗ như cũ và trở lại sau đó. Câu tả trùm đang thức không hiện sau khi khu đã ngủ.

## Tiêu chí nghiệm thu

- **AC1:** đứng yên cạnh lời dẫn một phút vẫn còn chữ; E tắt và không hiện lại.
- **AC2:** đi xa thì tắt, không sớm hơn trước; quay lại thì hiện lại.
- **AC3:** hai gợi ý sát nhau: đi tới gợi ý sau thì nó hiện và ở lại; quay về thì gợi ý trước trở lại.
- **AC4:** trang nhật ký và đoạn kết không tự tắt khi đứng yên; tắt bằng E hoặc khi đi xa.
- **AC5:** trong game thật, dòng nhắc cách tắt hiện đúng thiết bị và E tắt được chữ.
- **AC6:** chữ ở lại không làm vướng khi chơi (kiểm tay).

## Ngoài phạm vi

Tên phòng và tin nhặt bùa (tiêu đề ngắn; bùa đọc lại được trong sổ tay).
