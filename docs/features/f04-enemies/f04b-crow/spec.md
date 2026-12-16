# F4b — Quạ Ô Rách

- Trạng thái: **Đã duyệt** (Claude duyệt theo ủy quyền của người dùng, 2026-12-16)
- Ngày: 2026-12-16
- Backlog: F4 (lát b). GDD: "Các khu vực > 1. Ga Tàu Mưa > Quái" (_Quạ Ô Rách — bay theo đàn, lao xuống theo đường chéo_). ADR: 006, 009, 010. Phụ thuộc: [F4a](../f04a-enemy-base/spec.md).

## Mục tiêu
Quạ lượn quanh điểm gốc theo đàn; khi Lam vào tầm, một con (lần lượt) báo hiệu rồi lao xuống theo đường chéo tới vị trí Lam, gây sát thương khi chạm, rồi bay lên về chỗ cũ. Lam có thể né, parry (quạ choáng) hoặc chém khi nó lao.

## User story
- **US1.** Là người chơi, tôi thấy quạ lượn theo đàn và đoán được con nào sắp lao nhờ báo hiệu.
- **US2.** Là người chơi, tôi né hoặc parry cú lao rồi phản công.

## Acceptance criteria
- **AC1.** `data/enemies/crow.json` (`behavior: "crow"`) hợp lệ; `params` thiếu hoặc ngoài miền bị từ chối kèm tên.
- **AC2.** Lượn (`hover`): quạ đi theo quỹ đạo elip quanh điểm gốc (`hoverRadiusPx`, `hoverBobPx`) với pha lệch theo thứ tự trong đàn; không bao giờ có hitbox khi lượn.
- **AC3.** Đàn (`Flock`): chỉ một quạ trong cùng đàn được lao tại một thời điểm (giữ token từ lúc báo hiệu tới khi bay về); quạ không có đàn thì tự do.
- **AC4.** Báo hiệu (`telegraph`) kéo dài `telegraphS` khi quạ có token, hết `cooldownS` và Lam trong `diveRangePx` (ngang); quạ đứng rung tại chỗ, không hitbox.
- **AC5.** Lao (`dive`): chốt đích là vị trí ngực Lam lúc hết báo hiệu, bay thẳng theo đường chéo với `diveSpeedPxS`, vượt đích `overshootPx` nhưng không xuống dưới chân Lam lúc chốt (sàn); hitbox = thân quạ, `parryable`, một lần vung mỗi lần lao; kết thúc ⇒ `retreat`.
- **AC6.** Bay về (`retreat`): về quỹ đạo lượn với `retreatSpeedPxS`, không hitbox, trả token, bắt đầu `cooldownS`.
- **AC7.** Parry/choáng giữa lúc báo hiệu hoặc lao ⇒ hủy lao, trả token, vào `retreat` sau khi hết choáng. Quạ bị hạ thì trả token. Tích hợp: `CombatWorld` — cú lao làm Lam mất máu/đỡ/parry; Playwright thấy quạ lao và Lam bị đánh; phòng thử có một đàn 3 quạ.

## Quy tắc nghiệp vụ
- **BR1.** Số liệu trong `data/enemies/crow.json` mục `params` (ADR 006).
- **BR2.** Quạ bay, không chịu trọng lực và không va chạm với địa hình; chỉ giới hạn bởi sàn lúc lao.
- **BR3.** Khu đã ngủ: quạ hiền lượn quanh gốc (`asleep` của F4a), không lao.

## Yêu cầu chức năng
- **FR1.** `src/enemies/behaviors/crow.ts`: `CrowBehavior` (`hover` → `telegraph` → `dive` → `retreat`), `validateCrowParams`.
- **FR2.** `src/enemies/flock.ts`: `Flock` (`join(id)` trả thứ tự, `tryAcquire(id)`, `release(id)`).
- **FR3.** `EnemyBehavior.onStaggered?()` và `onDozing?()`; `Enemy` gọi.
- **FR4.** `RoomData.enemies[].flock?`; `createEnemy(..., flock?)`; `MainScene` tạo `Flock` theo id.
- **FR5.** Phòng thử: đàn `crows_1` gồm 3 quạ ở khoảng x 3200–3500 trên cao.

## Câu hỏi mở (mặc định chấp nhận)
- **Q1.** Quạ bị đánh khi đang lao có bị ngắt? _Mặc định:_ không (giật lùi hiển thị), chỉ parry/choáng mới ngắt.
- **Q2.** Số máu quạ. _Mặc định:_ 2 (chỉnh sau kiểm tay).

## Ngoài phạm vi
Âm thanh, sprite, quạ ở khu khác.

## Ghi chú triển khai (đồng bộ sau T4)

- Pha `dive` bắt đầu ở tick sau khi hết báo hiệu; hitbox xuất hiện từ bước lao đầu tiên và còn tới tick kết thúc lao.
- `createEnemy(id, kind, x, y, flock?)`; `BehaviorContext { id, flock? }`. `EnemyBehavior.onStaggered/onDozing` do `Enemy` gọi.
- Cú lao dài khoảng 0,4 s nên người chơi giơ ô khi quạ còn cách chừng 0,1 s (cửa sổ parry 0,15 s); chỉnh sau kiểm tay.
- Đàn `crows_1` (x 3200, 3350, 3500, y 800) trong hai phòng thử.
