# Spec F3d — Đẩy lùi thật và dừng lao khi trúng

- Trạng thái: **Đã duyệt** (người dùng: "ok tốt. bạn tiếp tục đi"). Sửa F3a FR4 và F4a (giật lùi chỉ là hình ảnh).
- GDD: §Chiến đấu (cảm giác đòn).

## Vấn đề

Lam lao tới `stepPxS` khi đánh, nhưng mục tiêu chỉ giật lùi *hiển thị* (`recoilOffsetPx`), vị trí thật không đổi. Kết quả: Lam chui vào thân quái, quái "búng" về chỗ cũ, đòn không có lực.

## Yêu cầu

- **FR1. Đẩy lùi thật.** Khi `takeHit` thành công, `CombatTarget` (hình nộm và quái) dịch `body.x` thật theo hướng `dir`, tổng quãng đường `knockbackPxS × SLIDE_SCALE_S`, trượt chậm dần (vận tốc giảm tuyến tính về 0) trong `flashS`. Hết quãng thì đứng nguyên ở chỗ mới.
- **FR2. Chỉ khi nhận đòn.** Không đẩy khi `takeHit` trả 0 (đã `dozing`/`gone`/`asleep`, hình nộm `down`). Reset (Lam hồi sinh) hủy đẩy dở.
- **FR3. Dừng lao khi trúng.** Khi đòn ô giấy của Lam gây mất máu cho ít nhất một mục tiêu, phần lao tới còn lại của lần vung đó bị bỏ (`vx = 0`); đòn kế tiếp lao lại bình thường.
- **FR4. Không còn giật hình ảnh.** Bỏ `recoilOffsetPx` và độ lệch vẽ tương ứng; hình vẽ theo `body.x` thật.

## Quyết định

- **Q1. Hệ số.** `SLIDE_SCALE_S = 0.25` (hằng đặt tên trong `knockback_slide.ts`, cùng cách `RECOIL_S` cũ): đòn 1 đẩy 30 px, đòn 2 35 px, đòn 3 65 px (≈ một thân hình nộm). Chỉnh bằng kiểm tay.
- **Q2. Tường.** Quái chưa có va chạm với `solids`; không chặn tường. Slice không có quái sát tường; ghi lại để F10 xem lại.
- **Q3. Quạ.** Hành vi `hover`/`retreat` của quạ đặt lại vị trí về điểm lơ lửng mỗi tick nên đẩy lùi khi đang lơ lửng bị hút lại ngay; khi `dive` thì đẩy có tác dụng. Chấp nhận (quạ vốn "bay về chỗ").

## AC

- **AC1.** Quái/hình nộm trúng đòn: `body.x` cuối = đầu + `dir × knockbackPxS × SLIDE_SCALE_S` (±1 px), theo đúng hướng, hoàn tất trong `flashS`.
- **AC2.** Không đẩy khi `takeHit` trả 0; `reset()` hủy đẩy.
- **AC3.** Lam trúng mục tiêu giữa lúc lao thì ngừng lao ngay tick đó; đòn kế vẫn lao.
- **AC4.** Toàn bộ test cũ vẫn xanh.
