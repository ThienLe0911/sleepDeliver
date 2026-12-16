# F3a — Tasks

- Trạng thái: **Đã duyệt** (Claude duyệt theo ủy quyền của người dùng, 2026-12-16).
- Spec: [spec.md](spec.md). Ca kiểm thử: [validation.md](validation.md). Chia lát: [overview](../overview.md).
- Làm tuần tự T1 → T6. Mỗi task: viết test → chạy thấy **đỏ** → code → **xanh** → `npm run lint` → chạy lại toàn bộ test (`npm test`, và `npm run e2e` ở T6).
- Test hành vi dùng tuning dựng trong test với số cố định (không đọc JSON thật). Chỉ T1 và T6 đọc JSON thật.
- Blast radius: thêm file mới (`src/combat/`, `src/camera/camera_shake.ts`, `src/data_types/combat_tuning.ts`, `data/combat/`); sửa `src/player/player.ts` và thêm state trong `src/player/states/` (T3, T5), `src/data_types/room.ts` (`dummies`, tùy chọn, tương thích ngược), `src/scenes/main_scene.ts` (T6), `src/core/input/touch_controls.ts` (nút đánh), `eslint.config.js` (`src/combat/`), `glossary.md`, `architecture.md` §2, hai phòng thử (T6). Test F0W, F1, F2 phải vẫn xanh. `tests/unit/player/fixtures.ts` có thể cần thêm tuning combat (kiểm khi sửa `Player`).

## T1. `CombatTuning`, dữ liệu, validator ✅
- **Làm:** `src/data_types/combat_tuning.ts` (kiểu + `loadCombatTuning` + `validateCombatTuning`), `data/combat/combat_tuning.json` (Q2); ESLint cho `src/combat/`; glossary: `health`, `hitbox`, `hurtbox`, `attack_info`, `hit_resolver`, `feedback_director`, `hit_stop`, `camera_shake`, `training_dummy`, `invulnerable`.
- **Test:** `tests/unit/data_types/combat_tuning.test.ts`.
- **Ca:** F3A-TC-01, 02.
- **Xong khi:** JSON thật pass; mỗi trường sai một ca fail nêu đúng tên trường.

## T2. `Health` và `HitResolver` ✅
- **Làm:** `src/combat/health.ts`, `src/combat/attack_info.ts`, `src/combat/hit_resolver.ts` (hitbox từ thân + hướng mặt, phân xử một lần mỗi lần vung, khác phe).
- **Test:** `tests/unit/combat/health.test.ts`, `tests/unit/combat/hit_resolver.test.ts`.
- **Ca:** F3A-TC-03, 04, 05, 06, 07, 08.
- **Xong khi:** các ca xanh; đột biến: bỏ kiểm tra đồng phe, bỏ "một lần mỗi vung", bỏ i-frames.

## T3. Combo ô giấy (`attack_1/2/3`) ✅
- **Làm:** `Player` nhận `CombatTuning` và `Health`; state `attack_1`, `attack_2`, `attack_3` (một lớp `AttackState` tham số theo chỉ số đòn); buffer `attack`; nối đòn; lao tới; vào đòn từ idle/run/jump/fall; sinh hitbox ở pha *active*.
- **Test:** `tests/unit/player/combo.test.ts` (dùng `HitResolver` + hình nộm giả).
- **Ca:** F3A-TC-09, 10, 11, 12, 13, 14, 15.
- **Xong khi:** các ca xanh; đột biến: không buffer, nối được đòn 4, hitbox sống ngoài *active*.

## T4. `FeedbackDirector` và `CameraShake` ✅
- **Làm:** `src/combat/feedback_director.ts` (hit-stop theo tick); `src/camera/camera_shake.ts` (nghe `cameraShakeRequested`, độ lệch tất định, giảm tuyến tính, lấy cái mạnh hơn); nối "đòn trúng → hit-stop + rung".
- **Test:** `tests/unit/combat/feedback_director.test.ts`, `tests/unit/camera/camera_shake.test.ts`.
- **Ca:** F3A-TC-16, 17, 18, 19.
- **Xong khi:** các ca xanh; đột biến: hit-stop treo vô hạn, biên độ không giảm.

## T5. `hurt`, `dead`, hình nộm tập ✅
- **Làm:** state `hurt` và `dead` của Lam (knockback, i-frames, hồi sinh, `playerDied` một lần); `src/combat/training_dummy.ts` (nhận đòn, nằm xuống, hồi; chế độ ra đòn có báo hiệu).
- **Test:** `tests/unit/player/hurt.test.ts`, `tests/unit/combat/training_dummy.test.ts`.
- **Ca:** F3A-TC-20, 21, 22, 23, 24.
- **Xong khi:** các ca xanh; đột biến: phát `playerDied` mỗi tick, không bất khả xâm phạm.

## T6. Phòng thử, `MainScene`, nút cảm ứng, e2e, kiểm tay ✅
- **Làm:** `RoomData.dummies` + validator; thêm hình nộm vào `f02a_test_room` và `f01b_test_room`; `MainScene` bước combat trong vòng tick (kèm hit-stop), vẽ hình nộm, vệt chém, nhấp nháy, cộng rung vào camera; nút cảm ứng ✦; `architecture.md` §2 (`combat/`), glossary.
- **Test:** `tests/unit/main/room_dummies.test.ts`, `tests/e2e/combat.test.ts` (`?room=plain`).
- **Ca:** F3A-TC-25, 26, 27; F3A-TC-30 (kiểm tay).
- **Xong khi:** các ca xanh; test F0W, F1, F2 vẫn xanh; build dưới 3 MB; đợi người dùng chạy TC-30.
