# F2 — Parallax, ánh sáng 2D, hậu kỳ (mốc M3): chia lát

- Trạng thái: **Chờ duyệt** (soạn 2026-12-15)
- Backlog: [F2](../../product/backlog.md). Phụ thuộc: F1 (đã xong, đã merge). ADR liên quan: 003 (đã Amended by 011), 006, 011.
- GDD: "Định hướng hình ảnh 2D cinematic > Kỹ thuật tạo chiều sâu" và "Màu và hậu kỳ".

## Vì sao chia lát
Backlog xếp F2 cỡ L và đã dự kiến hai lát. Viết AC ra thì được 8 + 7, vượt ngưỡng 7 AC của SPDD, nên chia như backlog:

| Lát | Nội dung | Ước lượng | Phụ thuộc |
| --- | --- | --- | --- |
| **F2a — Parallax + ánh sáng + mưa** | cặp sprite albedo + normal; 7 lớp parallax với blur theo lớp; đèn lồng của Lam và đèn ga (`LightsManager`); ngân sách đèn; mưa hai lớp; cờ tắt; phòng thử có hình ảnh | M (4–6 ngày) | F1 |
| **F2b — Hậu kỳ** | spike shader trên Phaser 4; LUT A/B có hệ số trộn; film grain, vignette, chromatic aberration, bloom; mỗi hiệu ứng một cờ tắt; letterbox và UI nằm ngoài hậu kỳ | M (3–5 ngày) | F2a |

F2b chỉ bắt đầu sau khi F2a xong và được duyệt (hậu kỳ cần cảnh đã có ánh sáng để nhìn ra khác biệt).

## Đã cân nhắc và để ngoài phạm vi F2
GDD còn nêu god rays, bụi bay trong vệt đèn, và phản chiếu mặt nước. Backlog F2 không liệt kê ba thứ này, và chúng đòi shader riêng. Đề xuất để chúng ở "việc đánh bóng sau slice" (sẽ ghi vào backlog nếu bạn đồng ý), không làm trong M3. Xem Q8 của F2a.

## Rủi ro chính (chốt bằng spike ở đầu mỗi lát)
- **Phaser 4 là bản mới**: API đèn (`lights.enable()`, `setLighting`, normal map qua `load.image(key, [albedo, normal])`) và filter (`camera.filters.external.add*`) đã đọc trong mã nguồn nhưng chưa chạy. Task T1 của F2a là spike chứng minh một sprite có normal map sáng theo đèn trong Chromium headless và Safari iOS 17.5 (kiểm tay). Nếu không chạy: đường lui ghi ở F2a Q9.
- **iPhone yếu**: ngân sách đèn và blur phải đo (kiểm tay FPS), có cờ tắt từng thứ.
