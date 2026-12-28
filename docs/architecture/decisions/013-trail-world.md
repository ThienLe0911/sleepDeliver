# ADR 013: Vật cản di động nằm trong `TrailWorld`, tách khỏi quái

- Trạng thái: Accepted (2026-12-28, người dùng ủy quyền)

## Bối cảnh

F23 cần bệ di động, bệ sụp, nấm nảy, hố và gai. `SolidWorld` chỉ biết khối tĩnh, `CombatWorld` chỉ biết đòn đánh.

## Quyết định

- `SolidWorld` thêm khối `oneWay` (chỉ chặn khi rơi từ trên xuống). Khối đặc cũ không đổi hành vi.
- `TrailWorld` (`src/world/trail_world.ts`) sở hữu mọi vật cản, bước **trước** Lam mỗi tick để bệ chở Lam đi cùng, và phân xử hố/gai **sau** Lam. Nó chỉ đổi khối `oneWay` của chính nó trong `SolidWorld`.
- Mất tim vì hố/gai đi qua `Player.takeHit` như mọi đòn khác, nên Đêm Nhẹ và khoảng bất khả xâm phạm vẫn đúng.
- Kết quả báo ra bằng callback cục bộ, không thêm sự kiện EventBus (ADR 009).
- Kiểm bản đồ bằng người máy chạy đúng `Player` và `TrailWorld`, thay cho phép tính tầm nhảy gần đúng của F10B.

## Hệ quả

Sửa thông số di chuyển mà làm một chỗ không nhảy tới được thì test đỏ ngay. Đổi lại bộ test bản đồ chạy lâu hơn vài giây.
