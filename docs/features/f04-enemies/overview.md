# F4 — Ba loại quái Khu 1: chia lát (mốc M5)

- Trạng thái: **Đã duyệt** (người dùng ủy quyền Claude duyệt spec đến khi F4 hoàn thành, 2026-12-16).
- Ngày: 2026-12-16
- Backlog: [F4](../../product/backlog.md). GDD: "Các khu vực > 1. Ga Tàu Mưa > Quái", "Gameplay cốt lõi > Chiến đấu" (_quái bị đánh bại ngủ thiếp, tan thành đốm sáng_). Kiến trúc §7 (Quái). ADR: 006, 009, 010. Phụ thuộc: F3 (đã xong).

## Chia lát
| Lát | Nội dung |
| --- | --- |
| **F4a — Nền quái** | `EnemyData` + validator, `Enemy` (StateMachine: `restless`, `dozing`, `asleep`, `gone`), ngủ thiếp tan thành đốm sáng, chế độ Đã ngủ (hiền, không hitbox, không nhận đòn) bật bằng tham số, hồi lại khi Lam hồi sinh, `enemyAggroChanged`, tổng quát hóa `CombatWorld` (`CombatTarget`), `enemies` trong dữ liệu phòng, vẽ quái |
| **F4b — Quạ Ô Rách** | Bay theo đàn, lao xuống theo đường chéo |
| **F4c — Bầy Vé Lạc** | Đàn vé giấy xoáy, cắt nhỏ máu |
| **F4d — Hành Khách Đợi Mãi** | Đứng yên tới khi Lam quay lưng |

## Quyết định chung
- Mô phỏng thuần, tick 60 Hz, tách khỏi Phaser; thông số trong `data/enemies/<id>.json` (ADR 006); hành vi riêng từng quái là `EnemyBehavior` đăng ký theo tên trong `behavior`.
- Không có khái niệm "chết": hết máu ⇒ `dozing` (ngủ thiếp) ⇒ `gone` (đã tan). Không thưởng gì (không có kinh nghiệm/tiền ở GDD); dầu vẫn hồi theo F3.
- Chế độ Đã ngủ do `Enemy.setMode('asleep')` (F6 sẽ gọi theo trạng thái khu); trước F6 thử bằng `?zone=asleep`.
- Hình ảnh tạm là hình khối (như F3); sprite thật khi có art.
- Không thêm quái, cơ chế ngoài GDD; quái có thêm ở các khu 2–6 ngoài phạm vi.
