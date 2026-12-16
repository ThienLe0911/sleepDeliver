# F3a — Ô giấy + máu (mốc M4, lát 1)

- Trạng thái: **Đã duyệt** (Claude duyệt theo ủy quyền của người dùng, 2026-12-16; mặc định Q1–Q7 được chấp nhận)
- Ngày: 2026-12-16
- Backlog: [F3](../../../product/backlog.md); chia lát xem [overview](../overview.md). Kiến trúc: [architecture.md](../../../architecture/architecture.md) §3, §7. ADR liên quan: 004, 006, 009, 010, 011.
- GDD: "Chiến đấu" ("Ô giấy: combo 3 đòn chém") và "Nhân vật > Lam". Mọi con số là mặc định khởi đầu để chỉnh bằng kiểm tay.
- 7 AC, 6 task. Phụ thuộc: F1 (đã xong).

## Goal
Lam chém bằng ô giấy theo combo 3 đòn, đánh trúng hình nộm tập có cảm giác chắc tay (hit-stop và rung camera), và nhận sát thương: bị đẩy lùi, có khoảng bất khả xâm phạm ngắn, hết máu thì "ngủ gục" rồi hồi lại. Đây là nền cho parry, đèn lồng (F3b, F3c) và quái (F4).

## Business Context
Slice phải chứng minh combat "chắc tay mà dịu" (business overview §3). Combo ô giấy là hành động người chơi làm nhiều nhất; nếu chém không có trọng lượng thì parry và boss không cứu được. Máu và hurt là điều kiện để mọi đòn sau này có ý nghĩa.

## User Stories
- **US1.** Là người chơi, tôi bấm đánh để chém ô giấy, bấm tiếp đúng nhịp để ra đòn 2 và đòn 3 mạnh hơn.
- **US2.** Là người chơi, đòn trúng làm mọi thứ khựng lại một chút và màn hình rung nhẹ, tôi cảm được cú đánh.
- **US3.** Là người chơi, bị đánh thì Lam bị hất lùi, mất một ô máu và có một khoảng ngắn không bị đánh tiếp.
- **US4.** Là người chơi, hết máu thì Lam ngủ gục rồi tỉnh lại ở chỗ bắt đầu với đầy máu, không mất gì.
- **US5.** Là dev, tôi chỉnh mọi con số combat trong `data/combat/` và đặt hình nộm trong dữ liệu phòng, không sửa code.

## Functional Requirements

**FR1. `CombatTuning`** (ADR 006). Kiểu ở `src/data_types/combat_tuning.ts`, dữ liệu `data/combat/combat_tuning.json`, kèm `validateCombatTuning()` (BR6). Trường (giá trị khởi đầu ở Q2):
- Máu: `maxHealth`, `invulnerableAfterHitS`, `hurtStunS`, `hurtKnockbackXPxS`, `hurtKnockbackYPxS`, `deathDurationS`.
- Combo: `attackBufferS`, `attacks`: đúng 3 phần tử, mỗi phần tử có `startupS`, `activeS`, `recoveryS`, `damage`, `reachPx`, `heightPx`, `bottomOffsetPx`, `stepPxS` (lao tới khi vào đòn), `knockbackPxS`, `hitStopS`, `shakeStrength`.
- Rung: `shakeDurationS` (dùng chung cho đòn thường).
- Hình nộm: `dummy`: `maxHealth`, `resetAfterS`, `bodyWidthPx`, `bodyHeightPx`, `flashS`, và `attack`: `intervalS`, `telegraphS`, `activeS`, `damage`, `reachPx`, `heightPx`, `bottomOffsetPx`, `knockbackPxS`.

**FR2. `Health`** (`src/combat/health.ts`). Mô phỏng thuần: `current`, `max`, `invulnerableLeftS`. `damage(amount, factor, invulnerableS)` trả số máu thật sự mất: bằng 0 khi đang bất khả xâm phạm hoặc đã hết máu; ngược lại mất `ceil(amount × factor)` (kẹp ≥ 1 khi `amount > 0`), không xuống dưới 0; khi mất máu, đặt `invulnerableLeftS` theo tham số. `heal(n)` kẹp `max`. `tick(deltaS)` giảm bộ đếm. `isDead` khi `current = 0`.

**FR3. Hitbox, hurtbox và phân xử va chạm** (`src/combat/hit_resolver.ts`). `AttackInfo`: `damage`, `knockbackPxS`, `ownerId`, `faction` (`player` | `enemy`). Hurtbox là AABB theo thân thực thể. Hitbox sinh ra từ vị trí và hướng mặt chủ nhân: `reachPx` tính từ mép thân về phía trước, cao `heightPx`, đáy cách chân `bottomOffsetPx`. `HitResolver.resolve(hitboxes, hurtboxes)` trả danh sách va chạm: hitbox chỉ trúng hurtbox khác phe; mỗi lần vung (`swingId`) trúng một hurtbox **tối đa một lần**.

**FR4. Combo ô giấy** (state `attack_1`, `attack_2`, `attack_3`, ADR 010). Từ `idle`, `run`, `jump`, `fall`, bấm `attack` (đã buffer `attackBufferS`) thì vào `attack_1`. Mỗi đòn có ba pha: *startup* (chưa có hitbox), *active* (hitbox sống), *recovery*. Trong *recovery*, nếu có lệnh `attack` còn trong buffer thì chuyển ngay sang đòn kế (1→2→3); đòn 3 không nối thêm. Hết *recovery* không có lệnh thì về `idle`/`run`/`fall` theo trạng thái đất. Lệnh bấm trong *startup* và *active* được giữ trong buffer. Vào đòn thì Lam lao tới `stepPxS` theo hướng mặt trong *startup* + *active* (rồi dừng), trọng lực vẫn áp dụng; không đổi hướng giữa đòn. Không vào đòn khi đang `hurt` hoặc `dead`.

**FR5. `FeedbackDirector`** (`src/combat/feedback_director.ts`). Giữ bộ đếm hit-stop. `hitStop(s)` đặt bộ đếm = max(bộ đếm hiện tại, s). `step(deltaS)` trả `true` nếu mô phỏng chiến đấu (Lam, hình nộm, hitbox) được phép chạy tick này, `false` nếu đang đóng băng (và giảm bộ đếm). Khi đòn trúng: gọi `hitStop(attack.hitStopS)` và phát `eventBus.cameraShakeRequested(attack.shakeStrength, shakeDurationS)`. Rung camera (`src/camera/camera_shake.ts`): nghe `cameraShakeRequested`, cho độ lệch (x, y) tất định theo tick, biên độ ≤ `strength` px và giảm tuyến tính về 0 trong `durationS`; nhiều lần rung chồng nhau lấy cái mạnh hơn. Camera Phaser cộng độ lệch này sau khi đặt `centerOn`.

**FR6. Lam bị đánh và hết máu.** Lam có `Health` (`maxHealth`). Đòn của hình nộm trúng Lam: `Health.damage` với `invulnerableAfterHitS`, state `hurt` trong `hurtStunS` (mất quyền điều khiển, bị hất lùi `knockback` ngược hướng đòn, `hurtKnockbackYPxS` lên), rồi về `idle`/`fall`. Khi bất khả xâm phạm, Lam nhấp nháy (hiển thị) và đòn không trúng. Hết máu thì state `dead` trong `deathDurationS`, phát `eventBus.playerDied()` một lần, rồi Lam về điểm xuất hiện của phòng với đầy máu và bất khả xâm phạm ngắn (placeholder của ghế đá, F5).

**FR7. Hình nộm tập** (`src/combat/training_dummy.ts`, dữ liệu phòng `dummies: [{ id, x, y, attacks }]`). Thân đứng yên trên sàn, có `Health`; trúng đòn thì nháy (`flashS`) và bị đẩy lùi nhẹ rồi quay về chỗ cũ (visual), máu giảm; hết máu thì nằm xuống (`down`) `resetAfterS` rồi hồi đầy. Nếu `attacks: true` thì cứ `intervalS` lại báo hiệu `telegraphS` (hiển thị) rồi vung hitbox `activeS` về phía Lam gần nhất (chỉ vung theo hướng đã đối mặt lúc bắt đầu báo hiệu). Hình nộm không bị bất khả xâm phạm riêng ngoài `flashS` (được đánh liên tục để đo sát thương).

**FR8. Phòng thử, hiển thị và nút cảm ứng.** Mở rộng `RoomData` với `dummies` (tùy chọn, mặc định `[]`, tương thích ngược); thêm hai hình nộm vào `f02a_test_room` (một đứng yên, một `attacks: true`) và một vào `f01b_test_room` (`?room=plain`) để e2e. `MainScene` bước combat trong vòng tick cố định, vẽ hình nộm, vệt chém (chữ nhật mờ trong *active*) và nhấp nháy khi bất khả xâm phạm; thêm nút cảm ứng `attack` (✦) vào `touch_controls.ts`.

## Business Rules
- **BR1.** Mọi số combat lấy từ `data/combat/`; không hằng số gameplay trong `src/combat/`, `src/player/` (ESLint `no-magic-numbers`, thêm `src/combat/`).
- **BR2.** Mô phỏng combat tất định theo tick 60 Hz, không đọc đồng hồ thật, không `Math.random`.
- **BR3.** Hitbox không bao giờ trúng đồng phe, và không trúng cùng hurtbox hai lần trong một lần vung.
- **BR4.** Hit-stop chỉ đóng băng mô phỏng chiến đấu; vòng lặp hiển thị, camera và bộ đếm hit-stop vẫn chạy (không treo game).
- **BR5.** Không có hình thức chết thật: `dead` luôn dẫn tới hồi sinh sau `deathDurationS`, không mất vật phẩm hay tiến trình.
- **BR6.** `validateCombatTuning()` báo lỗi nêu tên trường khi: `maxHealth` hoặc `dummy.maxHealth` không phải số nguyên dương; thời gian (`*S`) < 0; `attacks.length ≠ 3`; `damage` ≤ 0; `reachPx`, `heightPx` ≤ 0; `knockback*` < 0; `hitStopS` < 0 hoặc > 0,25; `shakeStrength` < 0; `intervalS` ≤ `telegraphS + activeS` của hình nộm.
- **BR7.** Đòn đánh trúng ở tick *active* đầu tiên (không trễ một tick), và không có hitbox ngoài pha *active*.

## Permissions
Không áp dụng (game chơi đơn).

## Integrations
`Player` (F1a), `CameraRig` (F1b, chỉ cộng rung ngoài rig), `EventBus` (`cameraShakeRequested`, `playerDied` đã có), `ActionInput` (`attack`), `MainScene`, `touch_controls`. Không thêm sự kiện toàn cục; không sửa ADR nào.

## Non Functional Requirements
- **NFR1.** Toàn bộ test F3a chạy dưới 60 giây; e2e hình ảnh dùng `?room=plain` để khỏi phụ thuộc cảnh nặng.
- **NFR2.** Bản build vẫn dưới 3 MB gzip.
- **NFR3.** Test hành vi dùng tuning dựng trong test với số cố định; chỉ T1 và T6 đọc JSON thật.

## Acceptance Criteria
- **AC1.** Dữ liệu (FR1, BR6): JSON thật hợp lệ; mỗi trường sai báo lỗi nêu đúng tên trường.
- **AC2.** `Health` (FR2): mất máu, kẹp ở 0, bất khả xâm phạm chặn đòn trong `invulnerableAfterHitS`, `heal` kẹp `max`, hệ số sát thương làm tròn lên và tối thiểu 1.
- **AC3.** Hit resolve (FR3, BR3, BR7): hitbox trúng đúng hurtbox khác phe, một lần mỗi lần vung, chiếu đúng theo hướng mặt; không trúng khi ngoài pha *active*; đồng phe không trúng.
- **AC4.** Combo (FR4): bấm đúng nhịp ra 1→2→3 với sát thương tăng theo `attacks`; bấm muộn (sau *recovery*) về đòn 1; không bấm thì về `idle`; đòn 3 xong không nối thêm; không đánh khi `hurt`/`dead`; đòn đổi theo buffer; lao tới `stepPxS`.
- **AC5.** Feedback (FR5, BR4): đòn trúng đặt hit-stop `hitStopS` (mô phỏng chiến đấu đứng yên đúng số tick) và phát rung; rung có biên độ ≤ `strength`, về 0 sau `durationS`, tất định; mô phỏng tiếp tục sau hit-stop.
- **AC6.** Hurt và chết (FR6, BR5): trúng đòn thì mất đúng máu, vào `hurt`, bị hất lùi, bất khả xâm phạm; hết máu phát `playerDied` đúng một lần, hồi sinh đầy máu ở điểm xuất hiện sau `deathDurationS`.
- **AC7.** Tích hợp (FR7, FR8, NFR2): trong game thật, bấm J chém và hình nộm nhận sát thương; hình nộm có đòn đánh trúng Lam khiến Lam mất máu; nút cảm ứng đánh có mặt; test F0W, F1, F2 vẫn xanh; build dưới 3 MB.

## Out Of Scope
- Parry, giữ ô (F3b); đèn lồng, dầu, HUD, Đêm Nhẹ (F3c); quái thật (F4); ghế đá và lưu (F5); tem thư; âm thanh.
- Animation và sprite thật; đòn trên không riêng; né, lướt.

## Câu hỏi chờ duyệt (đều có mặc định; đã được chấp nhận)

**Q1. Hit-stop bằng cách nào?** *Mặc định:* bộ đếm trong `FeedbackDirector` bỏ qua tick của mô phỏng chiến đấu; không đổi `scene.time.timeScale`. Giữ tất định và test được bằng đếm tick. Phương án khác (đổi `timeScale`) bị loại: phụ thuộc đồng hồ thật.

**Q2. Số liệu khởi đầu.** *Mặc định* (chỉnh bằng kiểm tay):

| Nhóm | Giá trị |
| --- | --- |
| Máu | `maxHealth` 5; `invulnerableAfterHitS` 1.0; `hurtStunS` 0.3; `hurtKnockbackXPxS` 320; `hurtKnockbackYPxS` 200; `deathDurationS` 1.2 |
| Combo | `attackBufferS` 0.2; đòn 1: startup 0.08, active 0.08, recovery 0.22, `damage` 1, `reachPx` 120, `heightPx` 110, `bottomOffsetPx` 20, `stepPxS` 220, knockback 120, `hitStopS` 0.05, shake 3; đòn 2: 0.07 / 0.08 / 0.22, damage 1, reach 130, step 240, knockback 140, hit-stop 0.05, shake 3; đòn 3: 0.10 / 0.10 / 0.40, damage 2, reach 170, height 130, step 300, knockback 260, hit-stop 0.09, shake 7 |
| Rung | `shakeDurationS` 0.18 |
| Hình nộm | `maxHealth` 8, `resetAfterS` 2.5, thân 70×150, `flashS` 0.12; đòn: `intervalS` 3.0, `telegraphS` 0.6, `activeS` 0.2, damage 1, reach 140, height 120, bottomOffset 10, knockback 200 |

**Q3. Đánh khi đang nhảy.** *Mặc định:* cho phép (cùng ba state, trọng lực vẫn chạy, `stepPxS` vẫn áp dụng). Không có đòn trên không riêng. Lý do: đơn giản, không thêm cơ chế ngoài GDD.

**Q4. Đổi hướng giữa đòn.** *Mặc định:* không; hướng chốt khi vào đòn và giữ suốt combo. Đổi hướng chỉ khi về `idle`/`run`.

**Q5. Sát thương nhận vào và hệ số độ khó.** *Mặc định:* `Health.damage(amount, factor, invulnerableS)` đã có tham số `factor` (F3a luôn 1); hệ số Đêm Nhẹ 0,5 cắm vào ở F3c.

**Q6. Chết ở F3.** *Mặc định:* như overview: ngủ gục `deathDurationS`, `playerDied`, hồi sinh ở điểm xuất hiện đầy máu; nối với ghế đá ở F5. Không mất gì (BR5).

**Q7. Hình nộm hết máu.** *Mặc định:* nằm xuống rồi hồi, không "ngủ thiếp" thật (hiệu ứng tan thành đốm sáng thuộc F4).


## Ghi chú triển khai (đồng bộ sau T6)

- `AttackInfo` có thêm `hitStopS`, `shakeStrength`; `DummyAttackTuning` có thêm `hitStopS` (0,07) và `shakeStrength` (5) trong `data/combat/combat_tuning.json`.
- Ngoài FR: `CombatWorld` (điều phối một tick chiến đấu), `Player.step(deltaS, frozen)`, `Player.takeHit(info, dir, factor)`, `Player.respawn()`, `Player.onDied` (nối `playerDied` ở `MainScene`).
- F3A-TC-14 (không đánh khi hurt/dead) làm ở T5, không phải T3.
- Móc e2e: `window.__game.combat = { dummies, feedback, world, shake }`. Phòng thử có `dummy_still` (x 1000) và `dummy_attacker` (x 1800).
- Nút cảm ứng đánh (✦, action `attack`) là nút thứ 4; `touch.test.ts` đếm 4.
- **Sửa bởi F3d:** mục tiêu bị đẩy lùi *thật* (không còn giật hình ảnh) và Lam ngừng lao khi đòn đã trúng. Xem `f03d-knockback/spec.md`.
