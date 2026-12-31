# F38 — Chuyện mở đầu

Trạng thái: Accepted (người chơi: "hiện tại chưa có cốt truyện dẫn dắt để người chơi vào game", 2026-12-31; duyệt theo ủy quyền nền)

## Bối cảnh

Bấm "Chạm để lên đường" là rơi thẳng vào Cửa Rừng. Chuyện chỉ nằm ở vài dòng mờ dưới đáy màn hình và trong trang nhật ký, nên người mới không biết Lam là ai, thầy An là ai, vì sao phải đi, đi tới đâu. Lời dẫn đầu còn nói Lam "vừa mở mắt", trái với nhật ký (thầy An nuôi Lam từ nhỏ, trang 12).

## Câu chuyện

Sáu cảnh, mỗi cảnh một tranh và một hai câu:

1. Ngày xưa rừng biết ngủ.
2. Một đêm ác mộng tràn qua; Thạch Vệ thề không nhắm mắt; cả rừng thức theo, đã một trăm năm.
3. Thầy An gặp Lam trong gốc cây rỗng: sinh linh duy nhất còn ngủ được. Thầy quấn khăn của mình cho Lam và nuôi lớn.
4. Mùa trăng trước thầy theo đoàn thám hiểm vào rừng, tìm cách ru nó ngủ, hẹn trăng tròn thì về.
5. Trăng tròn rồi khuyết; chỉ có Bơ bay ra, tha theo cái bìa nhật ký rỗng ruột: các trang rơi dọc đường.
6. Lam xách đèn và kiếm mầm bước vào rừng. Việc phải làm: lần theo những trang nhật ký, tới Đền Nguyệt.

## Yêu cầu

- **FR1 Lúc nào hiện:** bấm bắt đầu ở đường vào thường (không có `room`, `plain`, `scene`) và máy chưa từng xem, hoặc có `?newgame=1`. `?intro=0` tắt hẳn. Đã xem thì vào thẳng game.
- **FR2 Xem lại:** màn tiêu đề có nút "Xem chuyện mở đầu"; bấm là chiếu rồi vào game, không đụng bản lưu.
- **FR3 Tranh động:** mỗi cảnh hai lớp (nền, tiền cảnh) trôi lệch nhau chậm rãi, đom đóm bay, quầng sáng phập phồng; chuyển cảnh mờ chồng. Máy đặt giảm chuyển động thì tranh đứng yên.
- **FR4 Nhịp của người đọc:** không tự lật. Chạm, bấm chuột, hoặc phím bất kỳ: chữ hiện hết nếu đang hiện dở, nếu không thì sang cảnh. Nút "Bỏ qua" luôn có. Chấm nhỏ cho biết đang ở cảnh mấy.
- **FR5 Không phí thời gian:** game tải phía sau trong lúc chiếu; mô phỏng đứng yên tới khi chuyện khép. Nhạc khu rừng vào ngay khi tải xong, không đợi hết chuyện.
- **FR6 Nối vào game:** lời dẫn đầu ở Cửa Rừng nói tiếp câu chuyện và nhắc việc phải làm; bỏ câu mâu thuẫn.
- **FR7 Chữ** qua `localization/text.csv`, đọc phím qua `src/core/input/`.

## Tiêu chí nghiệm thu

- **AC1:** điều kiện hiện đúng FR1, kể cả khi trình duyệt không cho lưu.
- **AC2:** đi đủ sáu cảnh bằng chạm và bằng phím; bấm lúc chữ đang hiện thì hiện hết chữ trước.
- **AC3:** trong lúc chiếu mô phỏng không chạy tick nào; khép lại thì chạy tiếp.
- **AC4:** xem xong tải lại trang thì không hiện nữa; nút xem lại vẫn chiếu được và giữ bản lưu.
- **AC5:** chữ nằm gọn trong màn ở 1280×720 và điện thoại ngang; Khu 1 vẫn dưới 10 MB.
- **AC6:** xem xong biết Lam là ai, đi đâu, tìm gì (kiểm tay).

## Ngoài phạm vi

Lồng tiếng; phim cắt cảnh trong lúc chơi; tranh mở đầu cho Khu 2, Khu 3.
