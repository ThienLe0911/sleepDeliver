# F3 — Combat cốt lõi: chia lát (mốc M4)

- Trạng thái: **Đã duyệt** (người dùng ủy quyền cho Claude duyệt spec, tasks và xử lý đến hết F3, 2026-12-16).
- Ngày: 2026-12-16
- Backlog: [F3](../../product/backlog.md). Kiến trúc: [architecture.md](../../architecture/architecture.md) §3, §7. GDD: "Gameplay cốt lõi > Chiến đấu", "Cơ chế thư giãn > Độ khó Đêm Nhẹ". ADR liên quan: 004, 006, 009, 010, 011. Phụ thuộc: F1 (đã xong).

## Vì sao chia lát
Backlog xếp F3 cỡ L và gợi ý 3 lát. Viết AC ra thì ra khoảng 20 mục (máu, hitbox, combo, hit-stop, rung camera, hurt, chết, parry, choáng, đèn lồng, dầu, HUD, Đêm Nhẹ, hình nộm), vượt xa ngưỡng 7 AC của SPDD, và ba nhóm gần như nối đuôi nhau: lát sau cần Lam đã đánh và nhận đòn được.

| Lát | Nội dung | Phụ thuộc |
| --- | --- | --- |
| **F3a — Ô giấy + máu** | `CombatTuning`, `Health`, `Hitbox`/`Hurtbox`, combo 3 đòn (`attack_1/2/3`), `FeedbackDirector` (hit-stop) + rung camera, `hurt`/`dead` của Lam, hình nộm tập (có chế độ ra đòn), nút cảm ứng đánh | F1 |
| **F3b — Parry** | State `guard`, cửa sổ parry, choáng (`stagger`) cho hình nộm, sự kiện `parrySucceeded`, hit-stop và rung mạnh hơn khi parry | F3a |
| **F3c — Đèn lồng + HUD + Đêm Nhẹ** | `lamp_oil`, chiêu đèn lồng (`lantern_cast`), hồi dầu khi đánh trúng, HUD máu 5 ô + dầu, hệ số Đêm Nhẹ đọc từ `Settings` | F3b |

Mỗi lát có `spec.md`, `tasks.md`, `validation.md` riêng. Spec lát sau viết khi lát trước xong, và được Claude duyệt theo ủy quyền của người dùng.

## Quyết định chung cho cả F3 (đã chốt)
- **Mô phỏng tách khỏi Phaser** (như F1): `src/combat/` và `src/player/` thuần, tick cố định 1/60 s; Phaser chỉ vẽ. Hitbox/hurtbox là chữ nhật AABB, không dùng vật lý của Phaser.
- **Không thêm sự kiện toàn cục.** `parrySucceeded`, `playerDied`, `cameraShakeRequested` đã có trong ADR 009; các truy vấn khác (máu, dầu, trạng thái) gọi trực tiếp.
- **Hit-stop** là đóng băng mô phỏng của thực thể chiến đấu trong vài tick (không đổi `timeScale` của Phaser), do `FeedbackDirector` giữ bộ đếm; camera và hiển thị vẫn chạy.
- **Chết ở F3 chỉ là tạm:** hết máu thì phát `playerDied`, màn tối ngắn, Lam về điểm xuất hiện của phòng với đầy máu (placeholder cho "về ghế đá cuối", làm ở F5).
- **Hình ảnh tạm:** hình khối, vệt chém là chữ nhật mờ; sprite thật chưa có (ADR 003 áp dụng khi có art).
- **Phím:** `attack` J, `guard` K, `lantern` L (đã có trong `data/input_map.json`, ADR 004). Màn cảm ứng thêm nút tương ứng khi lát cần.
- **Ngoài phạm vi F3:** tem thư (`stamp`, GDD ghi build 4 tem, ngoài slice), quái thật (F4), ghế đá và lưu (F5), boss (F7).
