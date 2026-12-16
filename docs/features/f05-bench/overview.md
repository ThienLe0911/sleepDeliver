# F5 — Trạm ghế đá: chia lát (mốc M6)

- Trạng thái: **Chờ duyệt spec và tasks** (người dùng duyệt bắt đầu F5 ngày 2026-12-16; chưa ủy quyền Claude duyệt spec).
- Backlog: [F5](../../product/backlog.md). GDD: "Cơ chế thư giãn > Trạm ghế đá", "Gameplay cốt lõi > Chiến đấu" (chết = về ghế gần nhất, không mất gì). Kiến trúc §7 (Ghế đá, Chết), §9 (Save). ADR: 006, 009, 010. Phụ thuộc: F3, F4 (đã xong).

## Chia lát

| Lát | Nội dung |
| --- | --- |
| **F5a — Lưu và nạp** | `GameState` (ghế cuối, máu, dầu, thư, khu), `SaveSystem` (JSON có `version`, `localStorage` `sleepdeliver.save.0`, migrate, nạp hỏng thì bỏ qua), nút/lệnh xóa save, nạp save khi vào game |
| **F5b — Ghế đá trong thế giới** | `Bench` trong dữ liệu phòng, state `sit_bench` / `dozing_bench`, hồi máu và dầu, lưu, quái hồi lại, camera kéo xa, ẩn UI, Bơ cuộn trên đùi, chết ⇒ về ghế cuối |

## Quyết định chung

- Mô phỏng thuần, tick 60 Hz; `SaveSystem` nhận một `KeyValueStore` (giao diện nhỏ) để test bằng bộ nhớ, thật dùng `localStorage`.
- Chỉ lưu khi ngồi ghế đá (GDD). Không tự lưu, không lưu khi chết.
- Chết: về ghế cuối, không mất gì (Đã có ở F3: hồi sinh ở điểm xuất hiện; F5b đổi điểm hồi sinh thành ghế cuối nếu đã ngồi ghế nào).
- Không có bản đồ, kỹ năng, thư thật (F8), nhạc (F6): chỉ chừa chỗ trong dữ liệu save theo kiến trúc §9.
- Sự kiện toàn cục dùng `benchSat` đã có trong ADR 009; không thêm sự kiện mới.
