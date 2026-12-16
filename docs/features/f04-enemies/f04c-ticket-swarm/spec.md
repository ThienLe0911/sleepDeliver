# F4c — Bầy Vé Lạc

- Trạng thái: **Đã duyệt** (Claude duyệt theo ủy quyền của người dùng, 2026-12-16)
- Ngày: 2026-12-16
- Backlog: F4 (lát c). GDD: "Các khu vực > 1. Ga Tàu Mưa > Quái" (_Bầy Vé Lạc — đàn vé tàu giấy xoáy như cá mòi, cắt nhỏ máu_). ADR: 006, 009, 010. Phụ thuộc: [F4a](../f04a-enemy-base/spec.md).

## Mục tiêu
Một bầy vé giấy là **một quái** (một thân, một thanh máu): trôi tới Lam, xoáy quanh, rồi cắt từng đợt nhỏ (sát thương 1, hất nhẹ, đều đặn). Gây áp lực liên tục nhưng báo hiệu được và né/parry được.

## User story
- **US1.** Là người chơi, tôi thấy bầy vé xoáy chặt lại trước khi cắt nên kịp phản ứng.
- **US2.** Là người chơi, tôi xua bầy vé bằng cách chém hoặc parry.

## Acceptance criteria
- **AC1.** `data/enemies/ticket_swarm.json` (`behavior: "ticket_swarm"`) hợp lệ; `params` thiếu hoặc ngoài miền bị từ chối kèm tên.
- **AC2.** Bầy luôn xoáy (`swirlAngle` tăng theo `swirlSpeedRadS`); `ticketOffsets(count, radiusPx, angle)` cho `ticketCount` điểm cách đều nhau trên vòng, xoay theo `angle` (cho hiển thị).
- **AC3.** Khi Lam trong `detectRadiusPx` và trong `leashPx` quanh gốc, bầy trôi về ngực Lam với `driftSpeedPxS`; ngoài tầm thì bay về quỹ đạo lượn quanh gốc; bầy không rời gốc quá `leashPx`.
- **AC4.** Khi Lam trong `biteRangePx` và hết cooldown: `warn` (`pulseWarnS`, đứng yên, `tightness` > 1 để vẽ xoáy chặt, không hitbox) → `pulse` (`pulseActiveS`, hitbox = thân, `parryable`, một `swingId` mỗi đợt) → trở lại; đợt kế tiếp cách đợt trước đúng `pulseIntervalS` (tính từ lúc bắt đầu `warn`).
- **AC5.** Choáng (parry) hủy `warn`/`pulse`, đứng yên trong `staggerS`, cooldown được đặt lại thành `pulseIntervalS`.
- **AC6.** Hết máu ⇒ ngủ thiếp như mọi quái (F4a); khu đã ngủ ⇒ hiền (F4a).
- **AC7.** Tích hợp: `CombatWorld` (đợt cắt làm Lam mất máu, đỡ, parry); phòng thử có một bầy; Playwright thấy bầy vào `pulse` và Lam mất máu.

## Quy tắc nghiệp vụ
- **BR1.** Số liệu trong `params` (ADR 006).
- **BR2.** `pulseIntervalS` phải > `invulnerableAfterHitS` của Lam trong dữ liệu thật để mỗi đợt có thể trúng (kiểm bằng test dữ liệu thật).
- **BR3.** Bầy bay, không va chạm địa hình.

## Yêu cầu chức năng
- **FR1.** `src/enemies/behaviors/ticket_swarm.ts`: `TicketSwarmBehavior` (`seek` → `warn` → `pulse`), `validateSwarmParams`, `ticketOffsets`.
- **FR2.** Đăng ký trong `behavior_registry` và `enemy_registry`; phòng thử có `swarm_1` (kind `ticket_swarm`).
- **FR3.** `MainScene`: vẽ `ticketCount` mảnh vé nhỏ quanh thân theo `ticketOffsets`, xoáy chặt khi `tightness` > 1.

## Câu hỏi mở (mặc định chấp nhận)
- **Q1.** Số máu bầy. _Mặc định:_ 3.
- **Q2.** Bầy mất bớt vé khi bị đánh? _Mặc định:_ không (chỉ nháy); tránh thêm cơ chế ngoài GDD.

## Ngoài phạm vi
Âm thanh, sprite, tách nhiều quái nhỏ.

## Ghi chú triển khai (đồng bộ sau T4)

- Cooldown chỉ giảm khi hành vi chạy (không giảm trong lúc choáng), nên sau choáng bầy chờ trọn `pulseIntervalS`.
- Hitbox `pulse` = thân bầy (150×110). Vé hiển thị là hình khối nhỏ quanh thân; thân vẽ mờ để thấy vùng đánh.
- Phòng thử có `swarm_1` ở x 4600 (cao 1200).
