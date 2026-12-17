# Spec F7a — Hệ thống boss và pha 1

- Trạng thái: **Đã duyệt** (Claude, theo ủy quyền). Kiến trúc §8; GDD "Boss — Người Soát Vé Không Mặt", "Camera".

## Yêu cầu

- **FR1. `BossData`** (`data/bosses/ticket_inspector.json`, `src/data_types/boss_data.ts`): `id`, `maxHealth`, `bodyWidthPx`, `bodyHeightPx`, `flashS`, `introShot`, `secondS`, `phases[]`, `patterns{}`. `BossPhase`: `id`, `enterAtHealthFraction` (pha 1 = 1; pha sau < pha trước), `arena` (`"station"|"train"`), `timeline[]` (mỗi bước là id pattern; chạy tuần tự, lặp vô hạn). `AttackPattern` = `{ type, ...tham số }` với `type` ∈ `ticketPunchRing`, `rest`, (F7b) `obstacleWave`. `validateBossData` nêu tên trường: id pattern lạ, `enterAtHealthFraction` không giảm dần, timeline rỗng, số âm.
- **FR2. `BossClock`**: `elapsedS`, `tickIndex` (số nhịp đã qua, nhịp mỗi `secondS`), `justTicked`; `step(dt)`. Mô phỏng thuần.
- **FR3. `AttackExecutor`** (giao diện): `start(ctx)`, `step(dt, ctx)`, `abort(ctx)`, `finished`. `BossContext`: vị trí boss, `PlayerView`, `clock`, `spawn(hazard)`, `clearHazards()`. Executor chỉ biết context, không biết Phaser (kiến trúc §8).
- **FR4. `TicketPunchRingExecutor`**: nhịp đầu tiên sau lúc bắt đầu, boss đục vé: lần lượt mỗi nhịp tạo một vòng ở x của Lam lúc đó (khóa vị trí), `ringCount` vòng. Vòng hiện báo ngay khi tạo, **gây sát thương đúng nhịp thứ `telegraphTicks` sau khi tạo**, kéo dài `activeS`, rộng `2 × ringRadiusPx`, cao `ringHeightPx` tính từ mặt đất. Vòng cuối kết thúc xong thì executor `finished`.
- **FR5. `BossHazard`** (`CombatTarget`): `hurtbox null`, `hitbox` chỉ khi đang `active`, `blocksPlayer false`, `takeHit` trả 0; có `telegraphing`, `active`, `expired` để vẽ và dọn. `AttackInfo`: `parryable false`, `ownerId = id boss`.
- **FR6. `BossRunner`**: nhận `BossData` và nhà máy executor; `step(dt, ctx)` chạy timeline pha hiện tại, hết bước thì sang bước kế (lặp). Khi `healthFraction ≤` `enterAtHealthFraction` của pha kế thì `abort` đòn đang chạy, `clearHazards`, đổi pha và gọi `onPhaseChanged(phaseId)`. Boss hết máu thì dừng và gọi `onDefeated`.
- **FR7. `Boss`** (`CombatTarget`): `Health`, `body`, `hurtbox` (trừ khi chưa bắt đầu/đã thua), `hitbox null`, `blocksPlayer true`; `takeHit` dùng `health.damage(info.damage, 1, flashS)`, đẩy lùi **không** (boss nặng); `flashLeftS`; `reset()` hồi đầy máu về chờ (trừ khi đã thua).
- **FR8. `BossFight`** (điều phối, `src/bosses/boss_fight.ts`): trạng thái `waiting` → `intro` → `fighting` → `defeated`. Lam bước vào `triggerRect` của phòng thì `waiting → intro`; intro phát `cinematicRequested(introShot)` và `letterboxRequested(true)`, khóa input của Lam, chạy `CinematicDirector`; hết intro: `letterboxRequested(false)`, mở khóa, `fighting`. Chết/hồi sinh: `reset()` về `waiting` (intro lần sau bỏ qua, Q6).
- **FR9. Cú máy giới thiệu** (`data/camera/cinematic_shots.json`, `src/camera/cinematic_director.ts`): shot gồm `keyframes[{ atS, x, y, zoom }]`, tổng 4–6 s (kiểm tra khi nạp); nội suy mượt (smoothstep) giữa các khung; `CameraRig.override` (`{x,y,zoom}|null`) thay cho bám Lam khi có. Cú máy lia từ mặt đồng hồ (zoom lớn) ra toàn cảnh (GDD).
- **FR10. HUD**: thanh máu boss ở đáy màn (không chữ), hiện khi `fighting`; ẩn khi cú máy.
- **FR11. Âm thanh**: `AudioDirector.setBossFight(true)` khi `fighting`, `false` khi `waiting`/`defeated` (F6b đã chừa).
- **FR12. Phòng đấu** `data/rooms/f07_boss_arena.json` (`?room=boss`): `RoomData.boss = { id, x, y, trigger: Rect }` (tùy chọn), sân ga rộng, có ghế đá gần cửa vào. Không hình ảnh nền (hình khối tạm).
- **FR13. `LoadBoss`** đăng ký `window.__game.boss` (cho e2e).

## AC

- **AC1.** `validateBossData` bắt các lỗi FR1 kèm tên trường; dữ liệu thật hợp lệ.
- **AC2.** `BossClock` đếm nhịp đúng; không trôi sau nhiều nhịp.
- **AC3.** Vòng sát thương gây hại **chỉ** trong cửa sổ `activeS` bắt đầu đúng nhịp `tạo + telegraphTicks`; trước đó chỉ báo, không hại.
- **AC4.** `BossRunner` chạy timeline đúng thứ tự, lặp; đổi pha đúng ngưỡng máu, hủy đòn đang chạy và dọn vật nguy hiểm.
- **AC5.** Lam đánh trúng boss thì boss mất máu (qua `CombatWorld`); vòng trúng Lam thì Lam mất máu.
- **AC6.** Cú máy giới thiệu dài 4–6 s, letterbox bật rồi tắt, input bị khóa trong lúc đó; khóa nhả sau intro.
- **AC7.** Chết giữa trận: boss đầy máu, về `waiting`, hazard bị dọn; intro không phát lại.
- **AC8.** Nhạc vào lớp căng khi `fighting` (qua `setBossFight`).

## Ghi chú triển khai

- `Boss` là `CombatTarget`; `BossHazard` được thêm/gỡ qua `CombatWorld.addTarget/removeTarget`. Boss hồi sinh qua `Boss.reset → BossFight.reset`.
- `BossFight` tách logic (mô phỏng thuần) khỏi hình khối tạm (`src/scenes/boss_view.ts`). HUD boss đọc `registry['bossHud']`.
- `ActionInput.setLocked` khóa cả action lẫn trục di chuyển; `CameraRig.override` đặt thẳng tâm/zoom khi có cú máy.
- Cú máy lia từ mặt đồng hồ (zoom 2,4) ra toàn cảnh (zoom 1) trong 5 s; `?room=boss` là phòng đấu (không hình ảnh).
- `bossDefeated` đã được phát khi boss thua; F7c nối hệ quả (khu ngủ, Bước Sương).
