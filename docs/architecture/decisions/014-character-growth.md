# ADR 014: Nâng cấp nhân vật tính lại từ chỉ số gốc

- Trạng thái: Accepted (2026-12-28, người dùng ủy quyền)

## Bối cảnh

F26 cho bùa và cấp rèn đổi thông số của Lam trong lúc chơi. Mọi trạng thái của `Player` giữ tham chiếu tới `CombatTuning`, `PlayerTuning`, `TrailTuning` đọc từ `data/`.

## Quyết định

- Scene tạo **bản sao sống** của ba bộ thông số và đưa cho `Player`, `CombatWorld`, `DreamSeeds`. Dữ liệu gốc không bao giờ bị ghi.
- `applyGrowth` (thuần) ghi lại toàn bộ bản sao từ gốc + bùa đang gắn + cấp rèn mỗi khi có thay đổi. Không có phép cộng dồn nên không thể lệch.
- Hiệu ứng có thời gian (hồi, chặn, dội, lưỡi trăng) nằm trong `CharmEffects`, một thành phần `CombatWorld` bước cùng tick và lấy thêm hitbox. `Player` không biết bùa là gì.
- `Growth` là chỗ duy nhất đổi `GameState.charms`, `equipped`, `forge`, `dreamDust`.

## Hệ quả

- Thêm bùa chỉ đổi chỉ số: sửa `data/player/growth.json`. Thêm bùa có hành vi: thêm một nhánh trong `CharmEffects`.
- Thông số `Player` tính sẵn lúc dựng (trọng lực, vận tốc nhảy) không đổi theo bùa; muốn đổi phải bỏ phần tính sẵn đó.
