# F7 — Boss Người Soát Vé Không Mặt

- Trạng thái: **Đã duyệt** (Claude, theo ủy quyền của người dùng ngày 2026-12-17: "ủy quyền cho bạn F7").
- Nguồn: GDD §Các khu vực > 1. Ga Tàu Mưa (đoạn Boss), §Camera (cú máy giới thiệu 4–6 s, letterbox); architecture §8; backlog F7. Phụ thuộc: F1, F3, F6 (đã xong).

## Ba lát

| Lát | Nội dung |
| --- | --- |
| **F7a** | Hệ thống boss theo dữ liệu (`BossData`, `BossPhase`, `AttackPattern`, `BossRunner`), `Boss` là `CombatTarget`, vật nguy hiểm (`BossHazard`), pha 1 với đòn đục vé tạo vòng sát thương theo nhịp kim giây, cú máy giới thiệu + letterbox, thanh máu boss, nhạc căng, phòng đấu `?room=boss` |
| **F7b** | Pha 2: đoàn tàu (`TrainSet`): các toa cách nhau khe hở, chướng ngại cột tín hiệu / gầm cầu, rơi khỏi tàu mất 1 ô máu và về toa gần nhất; chuyển pha ở 50% máu |
| **F7c** | Kết thúc: boss thua → đồng hồ dừng, `bossDefeated` → khu sang ASLEEP (F6), mở `ability_mist_step`; **Bước Sương** (lướt ngang) dùng được sau đó; ghi vào save khi ngồi ghế |

## Quyết định chung

- **Q1. Boss là `CombatTarget`.** `CombatWorld` đã phân xử mọi va chạm cho `CombatTarget`; boss và vật nguy hiểm đi qua đúng đường đó (không cơ chế va chạm riêng). `CombatWorld` thêm `addTarget`/`removeTarget` cho vật nguy hiểm sinh ra lúc chạy.
- **Q2. Vòng tròn sát thương** xấp xỉ bằng hình chữ nhật hitbox đặt trên mặt đất (hệ va chạm hiện chỉ có AABB); hiển thị bằng hình khối tạm.
- **Q3. Nhịp kim giây.** `BossClock` đếm giây kể từ lúc trận bắt đầu; đòn đục vé đặt vòng ở các nhịp (mỗi `secondS` giây) và vòng gây sát thương đúng nhịp kế sau khi hiện báo (`telegraphTicks`).
- **Q4. Pha 2 không đổi `SolidWorld`.** Phòng đấu chứa sẵn cả sân ga (pha 1) và đoàn tàu (pha 2, các toa là các khối đặc cách nhau khe hở); chuyển pha dịch Lam và boss sang đoàn tàu bằng cú cắt có letterbox. Cuộn phong cảnh chỉ là hình ảnh.
- **Q5. Không thêm cơ chế ngoài GDD:** Bước Sương chỉ là "lướt ngang" (không bất khả xâm phạm, không đa dụng khác). Không văn bản trên HUD (như F3c Q3).
- **Q6. Chết giữa trận:** boss hồi đầy máu, trận về trạng thái chờ (Lam hồi sinh ở ghế cuối; cú máy giới thiệu chỉ phát lần đầu mỗi phiên). Boss đã thua thì giữ nguyên thua trong phiên; khu ASLEEP trong save thì không dựng boss.
- **Q7. Không tự lưu khi thắng:** vẫn chỉ lưu khi ngồi ghế (F5); thắng rồi thoát trước khi ngồi thì mất tiến độ (GDD không đòi tự lưu).

## Chỉnh sau playtest (2026-12-17)

Người chơi thử trên iPhone: đòn của boss hơi nhanh. Chỉnh dữ liệu (không đổi cơ chế): `secondS` 1 → 1,5 (vòng hiện báo và nổ chậm hơn), nghỉ giữa đòn 1,5 → 2,4 s, chướng ngại 650 → 500 px/s và giãn khoảng cách xuất hiện ×1,4.
