# ADR 007: Framework test tự động

- Status: Accepted (người dùng duyệt 2026-12-15)
- Date: 2026-12-15
- Người đề xuất: PM (Claude)

## Context
Quy trình SPDD yêu cầu mỗi task có test chạy được (đỏ → xanh) trước khi báo xong. Combat cần kiểm theo frame: cửa sổ parry, hit-stop 80–120 ms, combo buffer. Agent phải chạy test headless qua CLI. Phụ thuộc ADR 001.

## Options
1. **gdUnit4**: có scene runner giả lập input theo frame, đo được thời gian; chạy CLI headless; có báo cáo JUnit cho CI. Nhược điểm: nặng hơn GUT; phải theo phiên bản plugin mỗi lần nâng Godot.
2. **GUT**: lâu đời, đơn giản, cộng đồng lớn. Nhược điểm: giả lập input theo thời gian kém hơn.
3. **Chỉ test thủ công**: không tốn công. Nhược điểm: không bắt được hồi quy, trái quy trình SPDD.

## Decision
Chọn theo khuyến nghị: Phương án 1. Ca "cảm giác" (độ mượt camera, độ hay của nhạc) ghi là "kiểm tay" trong validation.md.

## Consequences
- Task đầu tiên của F1 là cài gdUnit4 và xác nhận chạy được trên Godot đã ghim. Nếu không chạy được thì lùi về GUT, kèm ADR mới.
- Lệnh test headless được ghi vào AGENTS.md ở Phase 1.
