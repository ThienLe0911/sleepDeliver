# ADR 010: Mẫu dựng thực thể (player, quái, boss)

- Status: Accepted (người dùng duyệt 2026-12-15)
- Date: 2026-12-15
- Người đề xuất: PM (Claude)

## Context

Player có hơn 10 trạng thái (combo, parry, đèn lồng, ngồi ghế, ngủ gật…). Mỗi quái có 2 bộ hành vi (Mất ngủ / Đã ngủ) đổi lúc chạy theo `ZoneStateMachine`. Máu, hitbox và hurtbox dùng chung cho player, quái và boss. Pattern này dùng cho mọi thực thể nên cần ADR.

## Options

1. **Node `StateMachine` với các `State` con + component (`Health`, `Hitbox`, `Hurtbox`)**: mỗi state là một file nhỏ, test riêng được; bộ hành vi của quái là scene state cắm vào theo `EnemyData`, nên đổi Mất ngủ → Đã ngủ chỉ là thay state con. Nhược điểm: nhiều file và node; phải giữ quy ước chuyển state chặt.
2. **Enum + `match` trong một script cho mỗi thực thể**: ít file, đọc tuần tự. Nhược điểm: script player phình to; đổi bộ hành vi quái theo dữ liệu khó; khó test từng state.
3. **Dùng `AnimationTree` state machine làm logic**: chuyển trạng thái trực quan, gắn với animation. Nhược điểm: trộn logic gameplay với animation, khó test headless, khó đọc trong diff.

## Decision

Chọn theo khuyến nghị: Phương án 1. `AnimationTree` hoặc `AnimationPlayer` chỉ dùng cho hình ảnh, do state ra lệnh.

## Consequences

- `src/core/state_machine/` có `StateMachine` và `State` (enter, exit, physics_update, handle_input). Mọi chuyển state đi qua `StateMachine.transition_to(name)` để log và test.
- Component trong `src/core/components/`; thông số đọc từ Resource dữ liệu, không đặt cứng trong scene.
