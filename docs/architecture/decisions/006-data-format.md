# ADR 006: Định dạng dữ liệu tách khỏi code

- Status: Accepted (người dùng duyệt 2026-12-15); Amended by 011 (phần dính Godot)
- Date: 2026-12-15
- Người đề xuất: PM (Claude)

## Context

Yêu cầu: lá thư, thông số quái, pattern tấn công boss và palette theo trạng thái khu nằm trong resource hoặc JSON, không nằm trong code (GDD §Hướng triển khai kỹ thuật > Phần việc nên làm sớm, mục 3–4). 120 lá thư cần viết và dịch mà không mở engine. Trùm cuối dùng lại đòn của sáu boss. Phụ thuộc ADR 001.

## Options

1. **Tất cả JSON**: ai cũng sửa được, diff rõ, dễ dịch. Nhược điểm: không có kiểu, không chỉnh trong Inspector, phải tự validate, khó tham chiếu texture hay audio.
2. **Tất cả Godot Resource (`.tres`)**: có kiểu, chỉnh ngay trong editor, tham chiếu được asset. Nhược điểm: người viết thư phải mở Godot; khó dịch hàng loạt.
3. **Lai**: thư và chuỗi văn bản dùng JSON/CSV (theo key dịch); thông số quái, attack pattern, timeline boss, palette và zone dùng custom Resource `.tres`.

## Decision

Chọn theo khuyến nghị: Phương án 3. Mỗi loại dữ liệu ở định dạng hợp với người sửa nó. Có một validator chạy trong test để kiểm JSON (thiếu trường, key trùng).

## Consequences

- Hai định dạng, nên architecture.md phải ghi rõ dữ liệu nào ở đâu.
- Attack pattern là Resource độc lập, timeline boss tham chiếu tới pattern, nên trùm cuối dùng lại được mà không chép.
- Save game là JSON có trường `version` (chi tiết ở spec F5).
