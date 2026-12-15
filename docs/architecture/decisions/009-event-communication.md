# ADR 009: Cách các hệ thống giao tiếp với nhau

- Status: Accepted (người dùng duyệt 2026-12-15)
- Date: 2026-12-15
- Người đề xuất: PM (Claude)

## Context

Một sự kiện như boss thua hay ngồi ghế đá kéo theo nhiều hệ cùng phản ứng: trạng thái khu, nhạc, palette, save, camera, UI. Nếu các hệ gọi thẳng nhau thì thêm khu, thêm boss hay đổi FMOD sẽ phải sửa nhiều chỗ, và khó test từng hệ riêng. Pattern này dùng chung cho mọi feature nên cần ADR (PM Charter §1).

## Options

1. **Autoload `EventBus` chỉ chứa khai báo signal toàn cục**, cộng signal cục bộ cho quan hệ cha–con trong một scene: hệ phát không biết ai nghe; test chỉ cần phát signal giả. Nhược điểm: khó lần theo luồng nếu lạm dụng, nên phải giới hạn danh sách signal và ghi tài liệu.
2. **Gọi trực tiếp qua autoload** (ví dụ boss gọi `ZoneStateMachine.begin_transition()` rồi `AudioDirector...`): dễ đọc, dễ lần theo. Nhược điểm: phụ thuộc chéo, thêm người nghe là phải sửa bên phát.
3. **Group + `call_group`**: có sẵn trong Godot, không cần autoload. Nhược điểm: gọi theo chuỗi tên, không có kiểu, lỗi gõ tên chỉ lộ ra lúc chạy.

## Decision

Chọn theo khuyến nghị: Phương án 1, với 3 quy tắc:

- (a) Signal toàn cục chỉ dành cho sự kiện liên hệ thống: `boss_defeated`, `bench_sat`, `zone_state_changed`, `zone_blend_changed`, `parry_succeeded`, `player_died`, `letter_collected`, `enemy_aggro_changed`, `cinematic_requested`, `letterbox_requested`, `camera_shake_requested`.
- (b) Signal có kiểu tham số; tên ở thì quá khứ cho sự kiện, đuôi `_requested` cho lệnh.
- (c) Truy vấn trạng thái (ví dụ `ZoneStateMachine.get_blend()`) được gọi trực tiếp; chỉ _thay đổi_ trạng thái mới đi qua signal hoặc API của chủ sở hữu.

## Consequences

- Danh sách signal sống trong `src/autoload/event_bus.gd` và được tóm tắt trong architecture.md; thêm signal toàn cục mới phải nêu trong spec của feature.
- Test tích hợp có thể kiểm theo dạng "phát signal X → hệ Y đổi trạng thái".
