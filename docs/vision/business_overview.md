# Business Overview — Người Đưa Thư Của Giấc Ngủ

> Nguồn: `docs/game_design.md` (GDD). Tài liệu này chỉ tóm tắt, không thêm nội dung mới.
> Tham chiếu GDD theo heading, ví dụ "GDD §Các khu vực > 1. Ga Tàu Mưa".

## 1. Tóm tắt game

- **Thể loại:** 2D action-exploration, metroidvania nhẹ, 12–15 giờ chơi (GDD §Tổng quan).
- **Người chơi mục tiêu:** người đi làm, chơi 30–60 phút mỗi tối để xả stress, không bị ép nhịp.
- **Logline:** Lam, người giao hàng ca đêm kiệt sức, lạc vào Xứ Mộng Du, nơi nỗi lo chưa gửi đi hóa thành quái vật. Lam đánh bại các Nỗi Lo Lớn canh giữ sáu vùng đất để trả lại giấc ngủ cho từng nơi.
- **Ý tưởng cốt lõi:** mỗi khu bắt đầu ở trạng thái "mất ngủ" (ánh sáng gắt, nhạc căng, quái hung). Hạ boss thì khu "chìm vào giấc ngủ" (màu ấm, nhạc lo-fi, quái hiền). Người chơi _thấy và nghe_ thế giới dịu lại.
- **Vòng lặp chính:** khám phá → đánh quái, nhặt thư → hạ boss → khu vực ngủ → mở kỹ năng mới → quay lại vùng cũ tìm bí mật (GDD §Gameplay cốt lõi).
- **Định hướng hình ảnh:** painterly + ánh sáng 2D động, parallax 6–8 lớp, DOF giả, normal map, camera chậm có quán tính, 21:9 khi vào boss (GDD §Định hướng hình ảnh 2D cinematic).
- **Định hướng âm nhạc:** lo-fi/chillhop 70–85 BPM, 4 lớp stem adaptive, mỗi giai điệu có hai phiên bản theo trạng thái khu (GDD §Định hướng âm nhạc chill).

## 2. Bốn trụ cột thiết kế (GDD §Tổng quan > Bốn trụ cột thiết kế)

| #   | Trụ cột                       | Hệ quả cho kỹ thuật                                                                                             |
| --- | ----------------------------- | --------------------------------------------------------------------------------------------------------------- |
| 1   | **Đánh để được nghỉ**         | Phần thưởng chính là thay đổi trạng thái khu vực (màu, nhạc, quái), nên ZoneStateMachine là hệ thống trung tâm. |
| 2   | **Lang thang không vội**      | Không đồng hồ, không phạt khi chết: chết chỉ đưa về ghế đá gần nhất.                                            |
| 3   | **Mỗi vùng là một tâm trạng** | Palette, nhạc, quái, boss của mỗi khu phải là dữ liệu đi theo khu, không viết cứng.                             |
| 4   | **Kể chuyện qua thư**         | Lá thư là dữ liệu (JSON) tách khỏi engine, đọc hay bỏ qua đều được.                                             |

## 3. Phạm vi Vertical Slice

Chỉ Khu 1 **Ga Tàu Mưa** và boss **Người Soát Vé Không Mặt** (GDD §Các khu vực > 1. Ga Tàu Mưa). Slice phải chứng minh ba điều:

1. **Cảm giác cinematic:** parallax nhiều lớp, ánh sáng 2D động từ đèn lồng (normal map), DOF giả, camera có quán tính, letterbox 21:9 khi vào boss.
2. **Khu vực chìm vào giấc ngủ:** hạ boss làm palette (xám xanh lạnh, đèn trắng gắt → xanh lam đậm, đèn vàng hổ phách), lớp nhạc và hành vi quái đổi trạng thái; mưa nặng → mưa phùn, đèn ga bật ấm.
3. **Combat cốt lõi:** combo ô giấy 3 đòn, giữ để mở ô parry (parry đúng lúc làm quái choáng), chiêu đèn lồng tốn Dầu Đèn (hồi bằng đánh trúng), quái bị hạ "ngủ thiếp" và tan thành đốm sáng.

Nội dung trong slice:

- **Nhân vật:** Lam (player), Bơ (companion).
- **Quái Khu 1:** Quạ Ô Rách, Bầy Vé Lạc, Hành Khách Đợi Mãi.
- **Boss:** Người Soát Vé Không Mặt, 2 pha (pha 1 đục vé tạo vòng sát thương theo nhịp kim giây; pha 2 chạy dọc toa tàu đang lao). Có cú máy giới thiệu 4–6 giây.
- **Trạm ghế đá:** lưu game, checkpoint, respawn; camera kéo xa khi ngồi; ngồi >30 giây thì Lam ngủ gật, Bơ cuộn trên đùi; nhạc giảm 30%, chỉ còn lớp nền.
- **Lá thư:** nhặt, đọc, dữ liệu JSON.
- **Âm nhạc:** 4 stem (Nền / Giai điệu / Nhịp / Căng), Rhodes + trumpet tắt tiếng, mưa trên mái tôn, loa nhà ga xa (placeholder audio được).
- **Art:** placeholder khối màu, nhưng pipeline hỗ trợ normal map và nhiều lớp parallax ngay từ đầu.

## 4. Ngoài phạm vi (chỉ chừa chỗ trong kiến trúc, không code)

- Khu 2–6 và boss của chúng; Biển Lặng, trùm cuối Kẻ Thức Trắng, kết thúc.
- Câu cá, máy hát, chế độ "Chỉ Ngắm", chụp ảnh, hậu game, "Đêm Mất Ngủ".
- Tem thư (build), Ông Chủ Trạm Nghỉ và nâng cấp, gửi thư đúng người nhận.
- Bản đồ vẽ tay dần, quay lại vùng cũ bằng kỹ năng mới.
- NPC Cô Bé Câu Cá, Thợ Sửa Radio, Dì Sương.

Các điểm cần chừa chỗ trong kiến trúc: zone là dữ liệu (thêm khu = thêm resource), boss là timeline các attack pattern có thể tái dùng (trùm cuối Pha 1 dùng lại đòn sáu boss), player có hệ modifier để tem thư gắn vào sau, save có version để mở rộng.

Các mục còn lưng chừng đã được chốt qua câu hỏi làm rõ ở `docs/phase0_decisions.md` (duyệt 2026-12-15).
