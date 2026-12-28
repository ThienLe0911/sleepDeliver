# Playtest slice — Khu 1 Ga Tàu Mưa

- Trạng thái: **Chờ người chơi** (F10b T5, T6). Chưa ai chơi trọn vòng trên iPhone, nên mọi mục dưới đây chưa đạt.
- Cách chơi: mở link GitHub Pages (không tham số = vào phòng đầu `r1_sanh_ve`; `?newgame=1` để bắt đầu lại). Đường đi: R1 Sảnh Vé → R2 → R3 (ghế `bench_1`) → R4 → R5 → R6 → Sân Ga Chính (ghế `bench_boss_1`, boss). Sau khi hạ boss quay lại R4 lấy `letter_umbrella` bằng Bước Sương (phím U / nút 💨).

## Bằng chứng tự động (đã chạy)

- Bản đồ hợp lệ: 7 phòng, 2 ghế, 5 thư, mỗi thư một chỗ, mỗi loại quái ≥ 2 phòng (F10B-TC-02).
- Mọi bệ tới được bằng nhảy thường; `letter_umbrella` chỉ tới được khi có Bước Sương (F10B-TC-04).
- e2e: đổi phòng hai chiều giữ nguyên thư/kỹ năng và không ghi đĩa; nhạc liền; ghế R3 → tải lại vào R3 → chết ở R2 hồi sinh ở R3; boss đang đánh không đổi phòng được; nhặt thư bí mật; cả 7 phòng dựng được với hình ảnh đầy đủ (F10A-TC-05..08, F10B-TC-03, F10B-TC-05).

## Danh sách kiểm (điền khi chơi)

| # | Việc | Kết quả |
| --- | --- | --- |
| 1 | Chơi trọn từ R1 tới hạ boss, ghi thời gian | ___ phút (mục tiêu 15–20) |
| 2 | Số lần chết; chết ở đâu | ___ |
| 3 | FPS cảm nhận ở phòng nhiều đèn/mưa (R5, Sân Ga Chính) | ___ |
| 4 | Đổi phòng: mờ ngắn, không giật, nhạc không ngắt | ___ |
| 5 | Ghế `bench_1` ở R3: ngồi, tắt trang, mở lại vào đúng R3 | ___ |
| 6 | Nhặt đủ 5 thư (4 thường + 1 bí mật sau boss) | ___ |

## Ba điều slice phải chứng minh (business overview §3)

| # | Điều | Cách kiểm | Kết quả |
| --- | --- | --- | --- |
| 1 | Cảm giác cinematic | Parallax nhiều lớp, đèn lồng chiếu khối theo normal map, DOF giả, camera có quán tính, letterbox 21:9 khi vào boss | ___ |
| 2 | Khu chìm vào giấc ngủ | Hạ boss: màu xám xanh lạnh → xanh lam đậm đèn hổ phách, mưa nặng → mưa phùn, nhạc đổi lớp/bộ, quái đổi sang hiền (kể cả các phòng cũ khi quay lại) | ___ |
| 3 | Combat cốt lõi | Combo ô giấy 3 đòn, giữ để mở ô, parry choáng quái, chiêu đèn lồng tốn Dầu Đèn và hồi khi đánh trúng, quái "ngủ thiếp" tan thành đốm sáng | ___ |

## Thông số đã chỉnh sau khi chơi

Không có thay đổi: người dùng chơi xong Khu 1 trên iPhone, nhận xét "không khó, chơi khá tốt". (Ghi từng thay đổi trong `data/`: số quái, vị trí, khoảng cách ghế, sát thương, hồi dầu... kèm lý do.)

- 2026-12-28, lần chơi trọn trên bản F19 (máy tính, Chrome): ~6 phút, mất máu 3–4 lần, **trùm bị hạ trước khi kịp ra đòn** (20 máu, mỗi combo trừ 4 nên chưa hết một chu kỳ pha 1). Đổi `data/bosses/ticket_inspector.json` `maxHealth` 20 → 80 (pha 1 còn 40 máu, ~12 s đánh, đủ một vòng đòn đầy đủ; pha 2 vào ở 50% như cũ). Chưa chơi lại sau đổi: cần người chơi xác nhận.
- Người chơi nhận xét: nhân vật và quái còn là khối chữ nhật (placeholder), chưa nghe thấy âm thanh (tab Chrome đang có biểu tượng tắt tiếng; engine âm thanh trên bản Pages chạy bình thường, xem F19 validation).

## Rủi ro đã thấy trước

- Tổng chiều dài R1–R6 ≈ 35 000 px ≈ 1,5 phút chạy thẳng; nếu chơi thử thấy quá ngắn, thêm quái, bệ và đoạn đi dọc ở R2–R5 (chỉ sửa `data/rooms/`).
- Các phòng là hình học dựng nhanh (sàn liền, bệ nối đơn giản); bố cục hấp dẫn hơn cần vòng chơi thử.
- Đổi phòng bằng khởi động lại scene chưa đo trên iPhone; ngưỡng `restartBudgetMs` = 1500 ms trong `data/world/room_travel_tuning.json`.

## Chỉnh sau lần chơi thử thứ hai (2026-12-28)

Người dùng: nghe được tiếng; trùm "khó hơn rồi" (sau khi tăng máu 20 → 80). Đưa quái lên sớm hơn vì đoạn đầu quá vắng: thêm một con Quạ đơn lẻ `crow_r1` ở R1 (x 3200, y 800), đưa đàn quạ R2 từ x 2300/2450/2600 xuống 1700/1850/2000. Chỉ sửa `data/rooms/`; số quạ không đổi ở R2. Cần người chơi xác nhận nhịp mở đầu.
