# F3b — Parry (đỡ đòn bằng ô giấy)

- Trạng thái: **Đã duyệt** (Claude duyệt theo ủy quyền của người dùng, 2026-12-16)
- Ngày: 2026-12-16
- Backlog: F3 (lát b). GDD: "Gameplay cốt lõi > Chiến đấu" (_giữ để mở ô đỡ đòn, parry đúng lúc làm quái chúng mặt_). Kiến trúc §3, §7. ADR: 004, 006, 009, 010. Phụ thuộc: [F3a](../f03a-umbrella-health/spec.md).

## Mục tiêu
Giữ `guard` (K) để mở ô. Đòn trúng trong cửa sổ parry đầu tiên là **parry**: không mất máu, quái bị choáng, hit-stop và rung mạnh hơn. Đỡ ngoài cửa sổ chỉ giảm sát thương.

## User story
- **US1.** Là người chơi, tôi giữ K để dựng ô và chặn đòn từ phía trước.
- **US2.** Là người chơi, tôi parry đúng lúc để quái choáng và tôi không mất máu.
- **US3.** Là người chơi, đỡ trễ vẫn đỡ được phần nào nhưng không được thưởng.

## Acceptance criteria
- **AC1.** `guard` vào được từ `idle`/`run` khi đứng đất và vừa bấm K; giữ K thì ở trong `guard` (đứng yên, vẫn chịu trọng lực), thả K thì thoát. Cửa sổ parry chỉ mở lúc **vào** state (`parryWindowS`); thoát `guard` rồi phải đợi `guardCooldownS` mới vào lại được (chống bấm dồn).
- **AC2.** Đòn `parryable` của phe địch, tâm đòn ở phía trước Lam, trúng khi cửa sổ còn mở ⇒ **parry**: Lam không mất máu, vào `parry_success` (`parrySuccessS`, bất khả xâm phạm cùng khoảng đó), phát `parrySucceeded(attacker)`, kẻ đánh bị `stagger`, hit-stop `parryHitStopS` và rung `parryShakeStrength`.
- **AC3.** Đòn trúng khi đang `guard` nhưng cửa sổ đã đóng, từ phía trước ⇒ **đỡ**: mất máu theo `guardDamageFactor` (kẹp ≥ 1 theo quy tắc `Health`), lùi nhẹ `guardKnockbackPxS`, **không** vào `hurt`, bất khả xâm phạm `guardInvulnerableS`. Đòn `parryable: false` trong cửa sổ chỉ tính là đỡ.
- **AC4.** Đòn từ phía sau (tâm đòn ở sau lưng) coi như không đỡ: đi vào `hurt` như F3a.
- **AC5.** `TrainingDummy.stagger(durationS)`: hủy báo hiệu/đòn đang chạy, không ra đòn trong `staggerS`, rồi chu kỳ đòn bắt đầu lại từ đầu; vẫn nhận đòn bình thường khi choáng.
- **AC6.** Dữ liệu `guard` trong `data/combat/combat_tuning.json` hợp lệ (validator báo tên trường); `parryWindowS ≤ parrySuccessS` không bắt buộc nhưng `parryHitStopS ≤ MAX_HIT_STOP_S`. Nút cảm ứng ⛨ (action `guard`).
- **AC7.** Tích hợp: trong `CombatWorld` và Playwright (`?room=plain`), Lam đứng đối mặt hình nộm có đòn và giữ guard đúng lúc ⇒ không mất máu, hình nộm vào choáng; guard trễ ⇒ mất ít máu hơn; F3a, F1, F2 vẫn xanh.

## Quy tắc nghiệp vụ
- **BR1.** Đòn đến cùng tick Lam vào `guard`: cửa sổ tính từ tick vào, nên trúng ở tick đó vẫn là parry (cửa sổ `parryWindowS` theo thời gian, giống F3a).
- **BR2.** Một lần vung chỉ phân xử một lần (`HitResolver` F3a), nên một đòn không vừa parry vừa đỡ.
- **BR3.** Không thêm sự kiện toàn cục: dùng `parrySucceeded` có sẵn (ADR 009); `CombatWorld.onParried` là callback, `MainScene` phát sự kiện.
- **BR4.** Mọi số nằm trong `data/combat/combat_tuning.json` mục `guard` và `dummy.staggerS`.
- **BR5.** Parry không hồi dầu, không có phản đòn tự động: Lam tự đánh tiếp (F3c mới có dầu).

## Yêu cầu chức năng
- **FR1. Dữ liệu** `guard`: `parryWindowS` 0,15; `guardCooldownS` 0,25; `parrySuccessS` 0,25; `guardDamageFactor` 0,5; `guardKnockbackPxS` 90; `guardInvulnerableS` 0,4; `parryHitStopS` 0,1; `parryShakeStrength` 4. `dummy.staggerS` 1,2.
- **FR2. `AttackInfo.parryable`** (đòn của hình nộm `true`, của Lam `false`).
- **FR3. State `guard` và `parry_success`** (`src/player/states/guard.ts`, `parry_success.ts`); `PlayerState.tryStartGuard()` ở `idle`/`run`.
- **FR4. `Player.resolveHit(info, attackerCenterX, factor)`** trả `{ kind: 'hurt' | 'blocked' | 'parried' | 'ignored', lost }`; `takeHit` của F3a giữ lại cho `hurt`.
- **FR5. `CombatWorld`** gọi `resolveHit`, với `parried` thì stagger kẻ đánh, phát `onParried`, hit-stop/rung parry; với `blocked` dùng hit-stop và rung nhẹ của đòn.
- **FR6. `TrainingDummy.stagger`** (AC5), trạng thái `staggered` hiển thị.
- **FR7. `MainScene`**: vẽ ô (chữ nhật trước mặt Lam khi guard, sáng hơn khi cửa sổ parry còn mở), nháy khi parry, hình nộm đổi màu khi choáng; nút cảm ứng ⛨.

## Câu hỏi mở (mặc định chấp nhận)
- **Q1.** Chặn chỉ từ phía trước. _Mặc định:_ có (AC4).
- **Q2.** Parry phản đòn tự động? _Mặc định:_ không (BR5).
- **Q3.** `guardDamageFactor` 0,5 với đòn sát thương 1 vẫn mất 1 (ceil, kẹp ≥ 1) nên đỡ chỉ giảm đòn nặng; chấp nhận, kiểm tay xem có đủ "đáng đỡ" không.

## Ngoài phạm vi
Tem thư, parry đạn, đòn không thể parry của boss (F7), dầu (F3c).

## Ghi chú triển khai (đồng bộ sau T4)

- Trước/sau (AC3, AC4) tính theo **vị trí thân của kẻ đánh** (`CombatWorld` đổi ownerId → hình nộm), không theo tâm hitbox, vì hitbox có thể vươn qua Lam. `Player.resolveHit(info, sourceX, factor)`.
- `Health.grantInvulnerable(s)` thêm cho parry. `Player.parryWindowOpen`, `guardCooldownLeftS` là trạng thái chia sẻ giữa `GuardState` và `Player`.
- Cửa sổ parry: đo theo thời gian trước khi cộng tick, nên `parryWindowS` = 0,15 s cho đúng 9 tick (tick vào guard là tick 1).
- `parrySucceeded` do `MainScene` phát từ `CombatWorld.onParried`; payload là `TrainingDummy`.
- Nút cảm ứng ⛨ là nút thứ 5; `touch.test.ts` đếm 5.
