# ADR 002: Giải pháp nhạc adaptive (4 stem, chuyển theo nhịp)

- Status: Accepted (người dùng duyệt 2026-12-15); Amended by 011 (phần dính Godot)
- Date: 2026-12-15
- Người đề xuất: PM (Claude)

## Context

GDD §Định hướng âm nhạc chill > Nhạc phân lớp yêu cầu 4 stem chạy đồng bộ (Nền / Giai điệu / Nhịp / Căng), bật tắt theo tình huống. Mỗi khu có hai phiên bản giai điệu (Mất ngủ / Đã ngủ), chuyển mượt khi hạ boss. Ngồi ghế đá thì giảm 30% và chỉ còn lớp Nền.
GDD §Hướng triển khai kỹ thuật đề xuất FMOD. Phụ thuộc ADR 001 (giả định dùng Godot).
Đã kiểm (GitHub releases utopia-rise/fmod-gdextension, 15/12/2026): bản mới nhất là **6.1.0-4.5.0 (20/09/2025)**, nhắm Godot 4.5. Chưa có bản nào cho Godot 4.6, 4.7 hay 4.8.

## Options

1. **FMOD Studio + fmod-gdextension**: được thiết kế cho nhạc adaptive (tham số, chuyển theo beat/bar); composer làm việc độc lập với code. Nhược điểm: plugin cộng đồng đã 15 tháng chưa ra bản mới, nên có rủi ro không chạy trên Godot 4.8; thêm binary native; khó test headless; cần xem lại licence FMOD khi phát hành.
2. **Có sẵn trong Godot: `AudioStreamSynchronized` + `AudioStreamInteractive`** (từ 4.3): Synchronized chạy 4 stem trên cùng đồng hồ và chỉnh âm lượng từng stem; Interactive chuyển clip theo beat/bar, dùng cho Mất ngủ → Đã ngủ. Nhược điểm: bật tắt stem đúng nhịp phải tự lượng tử hóa trong AudioDirector (tính beat kế tiếp rồi tween âm lượng); công cụ kém trực quan hơn FMOD.
3. **Tự viết bằng 4 `AudioStreamPlayer`**: đơn giản nhất. Nhược điểm: các stem dễ lệch nhau, crossfade đúng nhịp tốn công.

## Decision

Chọn theo khuyến nghị: Phương án 2 cho slice. Toàn bộ nhạc đi qua interface `AudioDirector` theo ngữ nghĩa (`set_layer(MusicLayer.TENSION, true)`, `set_zone_state(ZoneState.ASLEEP)`), để sau này đổi sang FMOD chỉ cần thay phần thực thi.
**Đây là điểm lệch so với đề xuất FMOD trong GDD.**

## Consequences

- Slice chưa có nhạc thật. Dùng stem placeholder đúng tempo 70–85 BPM để chứng minh cơ chế, chưa chứng minh được cảm xúc.
- Cần định dạng metadata cho mỗi bản nhạc (BPM, số phách mỗi ô nhịp) để AudioDirector lượng tử hóa.
- Xem lại quyết định này khi có composer riêng hoặc khi fmod-gdextension hỗ trợ phiên bản Godot đã ghim.
