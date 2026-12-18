# Spec F10b — Dựng Khu 1 và playtest slice

- Trạng thái: **Đã duyệt** (Claude, theo ủy quyền của người dùng ngày 2026-12-18: "ủy quyền cho bạn duyệt spec và task đến khi xong"). Nguồn: GDD §Các khu vực > 1. Ga Tàu Mưa (cảnh, quái, boss), §Cơ chế thư giãn (ghế đá), §Kỹ năng (Bước Sương mở lại vùng cũ, GDD §Cốt truyện: "quay lại vùng cũ lấy thư bí mật"); business overview §3 (ba điều slice phải chứng minh); backlog F10 và B1. Phụ thuộc: F10a và F1–F9.

## Yêu cầu

- **FR1. Bảy phòng.** `data/rooms/` thêm 6 phòng Khu 1, cộng đấu trường boss `f07_boss_arena` có sẵn (thêm điểm vào và cửa thoát), nối thành một chuỗi qua `data/world/world_map.json` (F10a). Mọi phòng `zoneId = zone_rain_station`, dùng cấu hình parallax `rain_station` và ô sprite hiện có (không hình mới, overview Q3).

  | # | Phòng (`id`) | Vai trò | Quái | Ghế | Thư |
  | --- | --- | --- | --- | --- | --- |
  | R1 | `r1_sanh_ve` Sảnh Vé | Vào game, dạy chạy/nhảy, đèn ga đầu tiên | — | — | — |
  | R2 | `r2_san_ga_mot` Sân Ga Số Một | Quạ Ô Rách lần đầu, Bầy Vé Lạc lần đầu | quạ ×3 (một đàn), bầy vé ×1 | — | `letter_grandma` |
  | R3 | `r3_hanh_lang_cho` Hành Lang Chờ | Hành Khách Đợi Mãi lần đầu | hành khách ×2, quạ ×2 | `bench_1` | `letter_student` |
  | R4 | `r4_ham_nuoc` Hầm Nước | Nền nhiều bệ trên nước, nhảy chính xác | bầy vé ×2, hành khách ×1 | — | `letter_umbrella` (bí mật, cần Bước Sương) |
  | R5 | `r5_cau_vuot` Cầu Vượt | Đoạn khó nhất trước boss | quạ ×3, hành khách ×2, bầy vé ×2 | — | `letter_last_train` |
  | R6 | `r6_tien_sanh_soat_ve` Tiền Sảnh Soát Vé | Yên tĩnh trước boss, kể "sắp tới" bằng ánh sáng | hành khách ×1 | — | — |
  | R7 | `f07_boss_arena` Sân Ga Chính | Boss Người Soát Vé Không Mặt | boss | `bench_boss_1` | `letter_clock` |

  Mỗi loại quái xuất hiện ở ≥ 2 phòng (Q9 của backlog): quạ ở R2, R3, R5; bầy vé ở R2, R4, R5; hành khách ở R3, R4, R5, R6. Tổng 2 ghế đá (`bench_1`, `bench_boss_1`) và 5 lá thư đặt đúng một lần (khớp `letters.json` của F8; đổi `pickupId` đã đặt ở phòng thử sang phòng thật).
- **FR2. Đường chính khả thi.** Đi từ R1 tới boss không cần Bước Sương. Test tĩnh `pathReachability` (logic thuần, dùng thông số nhảy trong `player_tuning.json`): giữa hai bệ liên tiếp trên đường chính, khoảng hở ngang ≤ quãng nhảy tối đa tính từ tuning trừ biên an toàn `reachMargin`, chênh cao lên ≤ độ cao nhảy tối đa trừ biên.
- **FR3. Thư bí mật cần Bước Sương.** Bệ đặt `letter_umbrella` ở R4 cách bệ gần nhất một khe hở lớn hơn quãng nhảy tối đa nhưng ≤ quãng Bước Sương (`mist_step_tuning.json`) trừ biên; vẫn nhìn thấy được từ đường chính. Test tĩnh chứng minh cả hai vế. Lam chỉ lấy được sau khi hạ boss (kỹ năng mở ở F7c) rồi quay lại qua cửa (F10a); cửa của đấu trường về R6 luôn mở khi boss thua.
- **FR4. Không đổi phòng khi đang đánh boss.** Khi `BossFight` ở `intro`/`transition`/`fighting`, `RoomTravel` bị vô hiệu (cổng `canTravel` do `MainScene` cấp). Cửa của đấu trường nằm xa vùng kích hoạt boss.
- **FR5. Quái theo dữ liệu.** Mỗi `enemies[]` của phòng dùng `kind` có trong `data/enemies/` (không thêm loại quái, không dùng `idle_test`); đàn quạ cùng `flock`; số lượng và vị trí theo bảng FR1 và chỉnh ở T5. Khu đã ngủ thì dựng quái hiền (F6a); không phát sinh logic mới.
- **FR6. Camera và ánh sáng.** Mỗi phòng có `cameraZones` (zoom, giới hạn) như phòng thử; chỉ phòng đấu trường có `letterbox`. Đèn ga (`lights`) đặt ở mọi phòng, không vượt ngân sách đèn của F2a.
- **FR7. Kiểm tra toàn vẹn bản đồ bằng test.** Ngoài `validateWorldMap` (F10a): đủ 7 phòng; đúng 2 ghế, 5 thư; mỗi loại quái (`crow`, `ticket_swarm`, `passenger`) ở ≥ 2 phòng; không `idle_test` trong bản đồ; có đúng một boss; đường chính khả thi (FR2); thư bí mật đúng điều kiện (FR3).
- **FR8. Chỉnh thông số.** Sau playtest, thay đổi chỉ ở `data/` (số quái, vị trí, khoảng cách ghế, sát thương, hồi dầu...) và ghi lại trong `playtest.md`; không đổi cơ chế, không magic number trong mã.
- **FR9. Playtest slice.** Chơi trọn từ R1 tới hạ boss và quay lại lấy thư bí mật trong 15–20 phút trên iPhone (iOS 17.5, Safari), ghi vào `playtest.md`: thời gian, số lần chết, FPS cảm nhận, và kiểm **ba điều slice phải chứng minh** (cinematic, khu chìm vào giấc ngủ, combat cốt lõi) bằng danh sách kiểm có bước làm. Mục không đạt mở việc sửa, không coi là đạt khi chưa chạy.

## Quyết định

- **Q1.** Thư bí mật là `letter_umbrella` ở R4 (một trong 5 lá GDD cho phép); không thêm vật phẩm hay NPC. Nếu playtest thấy khe quá khó thấy/lấy, chỉnh khoảng cách trong data, không thêm gợi ý mới.
- **Q2.** Phòng thử (`f01b`, `f02a`) giữ nguyên cho e2e cũ và nằm **ngoài** `world_map.json`; các thư còn đặt ở đó chỉ phục vụ test của chúng. Test F8-TC-03 chuyển sang kiểm các phòng trong bản đồ.
- **Q3.** Hình học phòng dựng bằng tay trong JSON (không có trình soạn); chỉnh bằng vòng chơi thử. Kích thước phòng mới nằm trong khoảng 5 000–9 600 px ngang để mỗi phòng đi mất 1–3 phút kể cả đánh quái.
- **Q4.** Ngân sách thời gian 15–20 phút gồm khoảng 1 phút R1, 2–3 phút mỗi phòng R2–R5, 1 phút R6, 4–6 phút boss; nếu lệch nhiều, chỉnh số quái và độ dài trong data.

## AC

- **AC1.** Bản đồ có đúng 7 phòng, 2 ghế đá, 5 lá thư đặt đúng một lần; mỗi loại quái ở ≥ 2 phòng; một boss; không `idle_test`.
- **AC2.** Từ R1 tới đấu trường có đường chính khả thi theo tuning (không cần Bước Sương).
- **AC3.** `letter_umbrella` không lấy được nếu không có Bước Sương và lấy được khi có (test tĩnh theo tuning).
- **AC4.** Không đổi phòng được khi boss đang diễn ra; sau khi boss thua, đi lại các phòng cũ được và khu ở trạng thái ASLEEP (nhạc, màu, quái hiền).
- **AC5.** e2e: từ R1 đi qua cửa tới R3, ngồi `bench_1`, tải lại trang vào thẳng R3; hạ boss (đẩy máy trạng thái) rồi quay lại R4 lấy thư bí mật.
- **AC6.** `playtest.md` có kết quả một vòng chơi trọn trên iPhone và kiểm đủ ba điều slice, kèm danh sách thông số đã chỉnh.

## Ghi chú triển khai

- Phòng sinh bằng một script một lần (không nằm trong repo); dữ liệu cuối cùng là các file JSON. Mọi bệ nằm trong tầm nhảy: khe ngang ≤ 150 px, chênh cao ≤ 180 px (tầm nhảy suy từ tuning ≈ 276 px ngang, 260 px cao, trừ biên `reachMargin` 0,15).
- `letter_umbrella` ở bệ cao 370 px so với sàn, cách bệ đệm 420 px: không lấy được nếu thiếu Bước Sương; test tĩnh F10B-TC-04 chứng minh cả hai vế. Đấu trường (`f07_boss_arena`) thêm đèn, điểm vào/cửa thoát và `visual`; vẫn dùng `?room=boss` (hình khối) cho e2e boss cũ.
- Cửa không mở khi boss `intro`/`transition`/`fighting` (F10B-TC-05).
- **T5 và T6 chưa làm**: cần chơi thật trên iPhone. Ước tính thô: đi suốt R1–R6 chỉ khoảng 35 000 px ≈ 1,5 phút chạy thẳng; thời lượng 15–20 phút phải đến từ chiến đấu, thăm dò và boss, nên rất có thể phải thêm quái/đoạn dọc khi chơi thử (xem `playtest.md`).
