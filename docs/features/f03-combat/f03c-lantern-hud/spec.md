# F3c — Đèn lồng, Dầu Đèn, HUD, Đêm Nhẹ

- Trạng thái: **Đã duyệt** (Claude duyệt theo ủy quyền của người dùng, 2026-12-16)
- Ngày: 2026-12-16
- Backlog: F3 (lát c). GDD: "Gameplay cốt lõi > Chiến đấu" (_Đèn lồng: chiêu ánh sáng tiêu tốn "Dầu Đèn"; hồi dầu bằng cách đánh trúng quái_), "Cơ chế thư giãn > Độ khó Đêm Nhẹ". Kiến trúc §7. ADR: 004, 006, 009, 010. Phụ thuộc: [F3b](../f03b-parry/spec.md).

## Mục tiêu
Lam có Dầu Đèn: đánh trúng bằng ô giấy hồi dầu, bấm L tốn dầu để tung chiêu ánh sáng tầm xa. HUD hiện máu (5 ô) và dầu. Đêm Nhẹ giảm sát thương nhận vào.

## User story
- **US1.** Là người chơi, tôi đánh trúng quái để nạp dầu rồi tung chiêu đèn lồng tầm xa.
- **US2.** Là người chơi, tôi nhìn được máu và dầu của mình.
- **US3.** Là người chơi cần chơi nhẹ nhàng, tôi bật Đêm Nhẹ để bị thương ít hơn.

## Acceptance criteria
- **AC1.** `LampOil` (mô phỏng thuần): `current`, `max`; `spend(cost)` trả `true` và trừ khi đủ, trả `false` và không đổi khi thiếu; `gain(n)` kẹp ở `max`; `restoreFull()`.
- **AC2.** `lantern_cast`: bấm L khi đứng đất, không trong hồi chiêu và đủ dầu ⇒ trừ `lanternCost`, đứng yên qua startup → active → recovery; trong active có hitbox phía trước (tầm `reachPx`, gây `damage`, không parry được, không nạp dầu); mỗi lần tung trúng mỗi mục tiêu một lần. Thiếu dầu ⇒ không vào state, dầu không đổi.
- **AC3.** Đòn ô giấy trúng hình nộm ⇒ `oilGainPerHit` dầu. Không nạp dầu khi: đòn đèn lồng trúng, hình nộm đã nằm (không nhận đòn), hay Lam bị đánh.
- **AC4.** Đêm Nhẹ: `Settings.difficultyGentleNight` bật ⇒ `CombatWorld.damageTakenFactor = gentleNightDamageFactor` (0,5, trong data); tắt ⇒ 1. `?gentle=1|0` ghi đè khi chạy (cho test). Quy tắc `Health` (làm tròn lên, tối thiểu 1) giữ nguyên: đòn 1 sát thương vẫn mất 1; đòn 2 còn 1.
- **AC5.** HUD (`HudScene`, camera riêng zoom 1, không bị hậu kỳ và zoom của thế giới): `maxHealth` ô máu (đầy/rỗng theo `current`) và thanh dầu (tỉ lệ `current/max`). Mô hình tính ở `hud_model.ts` thuần, có test.
- **AC6.** Hồi sinh sau khi hết máu đưa dầu về đầy (placeholder của ghế đá, F5). Nút cảm ứng ❂ (action `lantern`).
- **AC7.** Tích hợp: `CombatWorld` và Playwright (`?room=plain`): bấm L đủ dầu ⇒ dầu giảm đúng `castCost`, hình nộm trong tầm mất máu; đánh bằng ô giấy ⇒ dầu tăng; F0W–F3b vẫn xanh.

## Quy tắc nghiệp vụ
- **BR1.** Mọi số nằm trong `data/combat/combat_tuning.json` mục `lantern` và `gentleNightDamageFactor` (ADR 006).
- **BR2.** Dầu không trừ khi cast bị chặn; nạp dầu chỉ từ đòn `grantsOil` (ô giấy).
- **BR3.** Không thêm sự kiện toàn cục (ADR 009); HUD đọc trực tiếp trạng thái qua registry của scene.
- **BR4.** Cast trong hit-stop dừng như mọi mô phỏng chiến đấu (F3a).

## Yêu cầu chức năng
- **FR1.** `LampOil` (`src/combat/lamp_oil.ts`).
- **FR2.** `AttackInfo.grantsOil`; ô giấy `true`, còn lại `false`.
- **FR3.** `CombatTuning.lantern` (`maxOil`, `castCost`, `oilGainPerHit`, `startupS`, `activeS`, `recoveryS`, `damage`, `reachPx`, `heightPx`, `bottomOffsetPx`, `knockbackPxS`, `hitStopS`, `shakeStrength`) và `gentleNightDamageFactor`.
- **FR4.** State `lantern_cast` (`src/player/states/lantern_cast.ts`); `Player.oil`, `PlayerState.tryStartLantern()`.
- **FR5.** `CombatWorld`: nạp dầu khi đòn `grantsOil` trúng hình nộm còn đứng.
- **FR6.** `hud_model.ts` + `HudScene`; `MainScene` đẩy giá trị qua registry mỗi khung hình.
- **FR7.** `MainScene`: hệ số Đêm Nhẹ từ `Settings`, tia sáng đèn lồng (hình khối tạm), nút ❂.

## Câu hỏi mở (mặc định chấp nhận)
- **Q1.** Hiệu ứng chiêu đèn: tia sát thương thẳng phía trước (GDD không nói cụ thể). _Mặc định:_ có, hình khối tạm.
- **Q2.** Dầu tối đa 100, mỗi lần cast 30, mỗi đòn trúng +10. _Mặc định:_ chấp nhận; chỉnh sau kiểm tay.
- **Q3.** HUD không có chữ (chỉ hình), nên chưa cần key `localization`.

## Ngoài phạm vi
Hồi dầu ở ghế đá (F5), đèn lồng mở khóa/tương tác môi trường, âm thanh.

## Ghi chú triển khai (đồng bộ sau T5)

- Thư mục HUD: `src/hud/hud_model.ts`, `src/scenes/hud_scene.ts` (đọc registry `hudInput`, `MainScene` ghi mỗi khung hình).
- `CombatWorld.setGentleNight(on)` đặt `damageTakenFactor`; `MainScene` lấy từ `Settings` hoặc `?gentle=1|0`.
- `AttackInfo.grantsOil` mặc định `false` cho hình nộm và đèn lồng, `true` cho ô giấy.
- Nút cảm ứng ❂ là nút thứ 6; `touch.test.ts` đếm 6.
- Chiêu đèn dùng chung `Player.activeHitbox`; vệt vẽ màu cam khi `lantern_cast`.
- HUD ẩn khi letterbox đang hiện (cú máy điện ảnh), để F2B-TC-17 (thanh đen thuần #000) giữ đúng.
