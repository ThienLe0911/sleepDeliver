# F4a — Nền quái (`Enemy`, `EnemyData`, ngủ thiếp, Đã ngủ)

- Trạng thái: **Đã duyệt** (Claude duyệt theo ủy quyền của người dùng, 2026-12-16)
- Ngày: 2026-12-16
- Backlog: F4 (lát a). GDD: "Gameplay cốt lõi > Chiến đấu"; "Ý tưởng cốt lõi" (quái hiền sau khi khu ngủ). Kiến trúc §7. ADR: 006, 009, 010. Phụ thuộc: F3.

## Mục tiêu
Một lớp quái dùng chung, đọc từ dữ liệu, nhận đòn như hình nộm nhưng hết máu thì ngủ thiếp rồi tan; cùng quái đó có thể chuyển sang hành vi hiền khi khu đã ngủ. Các lát F4b–F4d chỉ thêm `EnemyBehavior` và dữ liệu.

## User story
- **US1.** Là người chơi, tôi đánh bại quái mà không thấy bạo lực: quái ngủ thiếp và tan thành đốm sáng.
- **US2.** Là người chơi, khi khu đã ngủ, quái hiền đi lang thang và không đánh tôi.
- **US3.** Là người chơi, tôi chết rồi hồi sinh thì quái đã bị đánh bại hồi lại (khu còn Mất ngủ).

## Acceptance criteria
- **AC1.** `EnemyData` (JSON) nạp và `validateEnemyData` báo lỗi kèm tên trường; thiếu/sai trường bị từ chối.
- **AC2.** `Enemy` ở chế độ `restless`: `hurtbox` là thân; `takeHit` trừ máu, nháy `flashS`, giật lùi hiển thị; `stagger()` hủy đòn đang chạy; hành vi riêng (`EnemyBehavior`) chạy mỗi tick và đặt `attackHitbox`.
- **AC3.** Hết máu ⇒ `dozing` trong `dozingS` (không hurtbox, không hitbox, hiển thị mờ dần thành đốm sáng) ⇒ `gone` (không còn gì, không nhận đòn).
- **AC4.** `setMode('asleep')` ⇒ trạng thái `asleep` (kể cả quái đang `dozing`/`gone`): không hurtbox, không hitbox, đi qua lại quanh điểm gốc trong `wanderRangePx` với `wanderSpeedPxS`; `setMode('restless')` đưa về `restless` đầy máu.
- **AC5.** `reset()` đưa quái về `restless`, đầy máu, đúng điểm xuất hiện (nếu đang `asleep` thì giữ `asleep`). Khi Lam hồi sinh, `CombatWorld` reset mọi quái.
- **AC6.** `aggro` (true khi `restless`, còn sống và Lam trong `detectRadiusPx`): mỗi lần đổi giá trị gọi `onAggroChanged(enemy, aggro)` đúng một lần; `MainScene` phát `enemyAggroChanged`. Quái hết máu/ngủ thiếp/đã ngủ ⇒ `aggro = false`.
- **AC7.** `CombatWorld` nhận `CombatTarget[]` (hình nộm và quái dùng chung): đòn của Lam trừ máu quái và nạp dầu; đòn của quái làm Lam bị đánh/đỡ/parry (parry choáng quái); hit-stop đóng băng quái; test F3 vẫn xanh. `RoomData.enemies` (tùy chọn, mặc định `[]`) và `MainScene` dựng, bước, vẽ quái; `?zone=asleep` đặt mọi quái sang `asleep`.

## Quy tắc nghiệp vụ
- **BR1.** Số liệu trong `data/enemies/<id>.json` (ADR 006); mục `params` chứa số riêng của hành vi, mỗi hành vi tự kiểm.
- **BR2.** Quái không có khoảng bất khả xâm phạm riêng (như hình nộm); một lần vung chỉ trúng một lần (`HitResolver`).
- **BR3.** Quái `asleep` không gây và không nhận sát thương (kiến trúc §7).
- **BR4.** Sự kiện toàn cục dùng sẵn `enemyAggroChanged` (ADR 009), không thêm sự kiện.
- **BR5.** Hồi lại theo ghế đá là việc F5; F4a chỉ hồi theo Lam hồi sinh.

## Yêu cầu chức năng
- **FR1.** `src/data_types/enemy_data.ts`: `EnemyData`, `loadEnemyData`, `validateEnemyData`; trường: `id`, `behavior`, `maxHealth`, `bodyWidthPx`, `bodyHeightPx`, `flashS`, `staggerS`, `dozingS`, `detectRadiusPx`, `wanderSpeedPxS`, `wanderRangePx`, `params` (số).
- **FR2.** `src/combat/combat_target.ts`: `interface CombatTarget` (`id`, `body`, `hurtbox`, `hitbox`, `takeHit`, `stagger`, `step(deltaS, target)`, `reset()`); `TrainingDummy` cài đặt.
- **FR3.** `src/enemies/enemy.ts`: `Enemy` + states `restless`, `asleep`, `dozing`, `gone` (`StateMachine`, ADR 010), `EnemyBehavior`, `BehaviorContext`.
- **FR4.** `src/enemies/behavior_registry.ts`: đăng ký hành vi theo tên; F4a có hành vi `idle` (đứng yên, không đánh) để thử.
- **FR5.** `CombatWorld.resetTargets()`, gọi khi Lam hồi sinh (`Player.onRespawned`).
- **FR6.** `RoomData.enemies: { id, kind, x, y }[]` với `kind` là id quái trong `data/enemies/`; `MainScene` vẽ hình khối, mờ dần khi `dozing`, đốm sáng bay lên.

## Câu hỏi mở (mặc định chấp nhận)
- **Q1.** Quái chuyển `asleep` có hồi sinh nếu đã `gone`? _Mặc định:_ có (sinh vật hiền xuất hiện ở khu đã ngủ).
- **Q2.** Quái bị đánh có bị đẩy thật? _Mặc định:_ không, chỉ giật lùi hiển thị (như hình nộm).
- **Q3.** Cách thử `asleep` trước F6. _Mặc định:_ `?zone=asleep`.

## Ngoài phạm vi
Hành vi cụ thể ba quái (F4b–F4d), `ZoneStateMachine` (F6), ghế đá (F5), âm thanh.

## Ghi chú triển khai (đồng bộ sau T5)

- `CombatTarget.step(deltaS, targetX, player?)`: `PlayerView` có thêm `onFloor`. `CombatTarget.reset()` do `CombatWorld.resetTargets()` gọi; `CombatWorld` tự nối `Player.onRespawned`.
- `Enemy.stagger()` chỉ có hiệu lực khi `restless`; `Enemy.attackHitbox` do hành vi đặt, `hitbox` chỉ trả khi `restless`.
- `createEnemy(id, kind, x, y)` và `ENEMY_KINDS` ở `src/enemies/enemy_registry.ts`; kind lạ báo lỗi lúc dựng. Các phòng thử có quái `idle_1` (kind `idle_test`, x 2600) để thử.
- `window.__game.combat.enemies` cho e2e.
- **Sửa bởi F3d:** `recoilOffsetPx` đã bỏ; nhận đòn thì `body.x` dịch thật (`KnockbackSlide`). Xem `f03d-knockback/spec.md`.
