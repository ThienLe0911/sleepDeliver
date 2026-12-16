# F4d — Hành Khách Đợi Mãi

- Trạng thái: **Đã duyệt** (Claude duyệt theo ủy quyền của người dùng, 2026-12-16)
- Ngày: 2026-12-16
- Backlog: F4 (lát d). GDD: "Các khu vực > 1. Ga Tàu Mưa > Quái" (_Hành Khách Đợi Mãi — bóng người cao gầy, đứng yên cho tới khi Lam quay lưng_). ADR: 006, 009, 010. Phụ thuộc: [F4a](../f04a-enemy-base/spec.md).

## Mục tiêu
Hành khách chỉ nhúc nhích khi Lam không nhìn nó. Lam quay mặt về phía nó thì nó đứng khựng lại; quay lưng thì nó lặng lẽ tiến sát và vung tay. Người chơi kiểm soát bằng hướng nhìn.

## User story
- **US1.** Là người chơi, tôi thấy hành khách đứng yên khi tôi nhìn nó và biết nó đang rình khi tôi quay lưng.
- **US2.** Là người chơi, tôi quay lại đối mặt để chặn nó, rồi chém hoặc parry khi nó vung.

## Acceptance criteria
- **AC1.** `data/enemies/passenger.json` (`behavior: "passenger"`) hợp lệ; `params` thiếu hoặc ngoài miền bị từ chối kèm tên.
- **AC2.** "Bị nhìn" (`watched`): hành khách ở phía trước Lam theo hướng mặt Lam ((x quái − x Lam) × `facing` Lam > 0). Khi `watched`: đứng yên, không tiến, không có hitbox, và hủy mọi đòn chưa vung (`warn`) rồi về `still`.
- **AC3.** Không bị nhìn liên tục ≥ `unwatchedDelayS` và Lam trong `leashPx` quanh gốc và `detectRadiusPx`: tiến về phía Lam ngang mặt đất với `creepSpeedPxS` (không vượt `leashPx` khỏi gốc, không qua mặt Lam).
- **AC4.** Khi không bị nhìn và cách Lam ≤ `strikeRangePx` (theo x): `warn` (`strikeWarnS`, không hitbox) → `strike` (`strikeActiveS`, hitbox phía trước `reachPx × heightPx`, `parryable`, một `swingId`) → `recover` (`strikeRecoverS`, đứng yên) → `still`. Đòn đã vung (`strike`) không bị hủy khi Lam quay lại.
- **AC5.** Choáng (parry) hủy `warn`/`strike`, đứng yên `staggerS`, rồi về `still`.
- **AC6.** Hết máu ⇒ ngủ thiếp; khu đã ngủ ⇒ hiền (F4a).
- **AC7.** Tích hợp: `CombatWorld` — đòn làm Lam mất máu; Lam nhìn nó thì nó không bao giờ đánh; phòng thử có một hành khách; Playwright thấy nó tiến khi Lam quay lưng và đánh trúng, còn khi Lam nhìn thì đứng yên.

## Quy tắc nghiệp vụ
- **BR1.** Số liệu trong `params` (ADR 006). Hành khách đi trên mặt đất, giữ nguyên `y` gốc (không vật lý).
- **BR2.** Không cơ chế ngoài GDD: chỉ hướng nhìn của Lam quyết định.

## Yêu cầu chức năng
- **FR1.** `src/enemies/behaviors/passenger.ts`: `PassengerBehavior` (`still` → `creep` → `warn` → `strike` → `recover`), `validatePassengerParams`, `isWatched(enemyX, playerX, facing)`.
- **FR2.** Đăng ký trong registry; phòng thử có `passenger_1` (x 5300, đất, cách xa hình nộm, quạ và bầy vé để ca e2e không bị lẫn).
- **FR3.** `MainScene`: vẽ hình khối cao gầy; màu đổi khi `warn` (giơ tay) để báo hiệu.

## Câu hỏi mở (mặc định chấp nhận)
- **Q1.** Số máu 3, sát thương 2. _Mặc định:_ chấp nhận, chỉnh sau kiểm tay.
- **Q3.** Parry hành khách gần như không dùng được: Lam quay mặt để giơ ô thì hành khách khựng lại, nên cách đối phó chính là nhìn nó rồi chém. _Mặc định:_ chấp nhận (đòn vẫn `parryable` để dùng được khi Lam quay lại đúng lúc đang vung); cân nhắc lại sau kiểm tay.
- **Q2.** Lam đứng sát (dx = 0) coi là không bị nhìn. _Mặc định:_ có.

## Ngoài phạm vi
Âm thanh, sprite, đi lên bệ/địa hình.

## Ghi chú triển khai (đồng bộ sau T4)

- `isWatched(enemyX, playerX, facing) = (enemyX - playerX) * facing > 0`; chỉ hướng nhìn tính, không tính khoảng cách.
- Cảnh báo `warn` bị hủy khi Lam nhìn; `strike` đã bắt đầu thì không bị hủy. Choáng đưa hành vi về `still`.
- Thân vẽ màu cảnh báo khi `warn`. Phòng thử có `passenger_1` ở x 5300, tách khỏi quạ và bầy vé để ca e2e không bị lẫn sát thương.
