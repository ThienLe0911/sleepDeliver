# F1 — Di chuyển + camera cinematic: chia lát

> **Bản Godot, đã thay bởi ADR 011 (2026-12-15).** Nội dung giữ làm tài liệu; hành vi và AC còn đúng, phần thuật ngữ engine sẽ viết lại cho TypeScript (F0 → F0W; F1 → M1/M2).

- Trạng thái: **Đã duyệt** (người dùng duyệt 2026-12-15; mặc định Q1–Q6 được chấp nhận)
- Ngày: 2026-12-15
- Backlog: [F1](../../product/backlog.md). Phụ thuộc: F0 (đã merge).

## Vì sao chia lát

Backlog xếp F1 cỡ M và không đánh dấu "lớn", nhưng khi viết AC thì ra 9 mục: chạy, nhảy cao thấp, coyote time, jump buffer, rơi, dữ liệu, camera quán tính, `CameraZone`, letterbox, Bơ, phòng thử. Quy tắc SPDD yêu cầu chia lát khi hơn 7 AC. Hai phần này cũng gần như độc lập: lát đầu không cần camera cuộn, lát sau cần Lam để bám theo.

| Lát                             | Nội dung                                                                                                                                                                 | Ước lượng      | Phụ thuộc |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------- | --------- |
| **F1a — Lam di chuyển**         | `Player` + 4 state (`idle`, `run`, `jump`, `fall`), nhảy cao thấp theo thời gian giữ, coyote time, jump buffer, `PlayerTuning` trong `data/`, phòng thử một màn hình     | S–M (3–5 ngày) | F0        |
| **F1b — Camera, letterbox, Bơ** | `CameraRig` quán tính và nhìn trước, `CameraZone` (zoom, giới hạn), `Letterbox` 16:9 ↔ 21:9, `CompanionBo` bay theo, mở rộng phòng thử thành phòng cuộn nhiều khu camera | S–M (3–5 ngày) | F1a       |

Mỗi lát có `spec.md`, `tasks.md`, `validation.md` riêng trong thư mục lát. Spec lát F1b chỉ viết sau khi F1a xong và được duyệt, nhưng các điểm đã thấy trước được ghi ở dưới để bạn biết trước.

## Điểm đã thấy trước cho F1b (chưa quyết, sẽ hỏi lúc viết spec F1b)

- **`CameraZone` báo cho `CameraRig` bằng cách nào?** ADR 009 liệt kê đúng 11 signal của `EventBus`, trong đó chỉ có `letterbox_requested`. Zoom và giới hạn camera cần thêm đường báo. Ba phương án: (a) thêm hai signal mới vào `EventBus` bằng một ADR mới; (b) `CameraZone` tìm `CameraRig` qua group; (c) `CameraRig` tự quét Area2D chứa player. Khuynh hướng của tôi là (a), vì đúng tinh thần ADR 009, nhưng đó là sửa quyết định đã Accepted nên cần bạn duyệt.
- **Camera quán tính** dùng lò xo giảm chấn tới hạn (không nảy), thông số trong `data/camera/camera_tuning.tres`.
- **Bơ chỉ là hình ảnh**: không va chạm, không ánh sáng (đèn của Bơ thuộc F2), không nút gợi ý (đã loại ở B2).
- **Hình ảnh là hình khối tạm** trong cả F1: sprite thật đi cặp albedo + normal (ADR 003) bắt đầu ở F2.
