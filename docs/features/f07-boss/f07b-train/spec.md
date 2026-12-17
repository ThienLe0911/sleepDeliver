# Spec F7b — Pha 2: đoàn tàu

- Trạng thái: **Đã duyệt** (Claude, theo ủy quyền). GDD "Pha 2: hắn nhảy lên đầu tàu, trận đánh chuyển thành màn chạy dọc toa tàu đang lao"; kiến trúc §8 (Q8: rơi khỏi tàu mất 1 ô máu, về toa gần nhất).

## Yêu cầu

- **FR1. `TrainSetData`** (`data/bosses/train_set.json`, `src/data_types/train_set_data.ts`): `carCount` (3–4), `carWidthPx`, `gapPx`, `startX` (mép trái toa đầu tàu thứ nhất), `floorY`, `fallBelowPx` (qua `floorY + n` là rơi), `fallDamage` (1), `scrollSpeedPxS` (cuộn hình), `obstacles{}` (`pole`: `widthPx`, `heightPx`; `bridge`: `widthPx`, `heightPx`, `bottomAboveFloorPx`), `speedPxS` (chướng ngại lao về phía Lam). `validateTrainSetData` nêu tên trường.
- **FR2. `TrainSet`** (logic thuần): tính `cars[]` (đoạn x từng toa), `carIndexAt(x)`, `respawnPoint(carIndex)` (giữa toa, trên sàn), theo dõi **toa Lam đứng gần nhất** (cập nhật khi Lam đang chạm sàn). `checkFall(player)`: nếu `y > floorY + fallBelowPx` thì trả điểm hồi ở toa cuối Lam đứng; một lần rơi chỉ xử lý một lần.
- **FR3. Rơi khỏi tàu** (`TrainFallRule`): Lam rơi thì mất `fallDamage` ô máu (qua `Player.takeHit`, tôn trọng Đêm Nhẹ và bất khả xâm phạm; hết máu thì chết như thường), được đặt lại ở `respawnPoint` của toa cuối, vận tốc 0, có khoảng bất khả xâm phạm sau hồi sinh như sau đòn. Rơi khi vẫn bất khả xâm phạm vẫn được đặt lại nhưng không mất thêm máu.
- **FR4. `ObstacleWaveExecutor`** (pattern `obstacleWave`): theo `waves[]` (mỗi phần tử `{ kind: 'pole'|'bridge', delayS }`), mỗi chướng ngại là một `BossHazard` luôn gây hại, sinh ở mép đầu tàu (phía boss) và lao về phía Lam với `speedPxS`; hết `waves` và hazard cuối ra khỏi đoàn tàu thì `finished`. `pole` thấp (nhảy qua), `bridge` cao (nhảy là trúng; đứng yên đi qua gầm, bottom cách sàn `bottomAboveFloorPx` > chiều cao thân Lam).
- **FR5. Chuyển pha 1 → 2** (`BossFight`): khi `onPhaseChanged('phase2')`: letterbox bật, khóa input `transitionLockS`, Lam và boss được đặt lên đoàn tàu (Lam ở toa cuối, boss ở đầu toa đầu), `TrainSet` bật; xong thì mở khóa và tắt letterbox. Máu Lam giữ nguyên.
- **FR6. Boss ở pha 2:** đứng đầu tàu, vẫn là `CombatTarget` (đánh được), chạy timeline pha 2 xen kẽ `obstacleWave` và `ticketPunchRing` (vòng dùng `floorY` của tàu).
- **FR7. Hình ảnh:** các toa là hình khối tạm; đường ray và phong cảnh vẽ bằng vạch cuộn với `scrollSpeedPxS` (không ảnh hưởng mô phỏng).
- **FR8. Phòng đấu** có hai vùng camera: sân ga và đoàn tàu (zoom và bounds riêng); `solids` của đoàn tàu là các toa cách nhau `gapPx`.
- **FR9. Chết giữa trận pha 2:** hồi sinh ở ghế, trận về `waiting`, boss đầy máu, pha 1 (Q6 của F7a).

## AC

- **AC1.** `TrainSet` tính toa/điểm hồi đúng; `validateTrainSetData` bắt lỗi kèm tên trường.
- **AC2.** Rơi khỏi toa i → mất đúng 1 máu, về giữa toa i, một lần mỗi lần rơi; đang bất khả xâm phạm thì không mất máu.
- **AC3.** Chướng ngại: cột nhảy qua được, đứng yên trúng cột; gầm cầu đứng yên đi qua được, nhảy thì trúng.
- **AC4.** Chuyển pha dời Lam/boss đúng chỗ, khóa input rồi nhả, letterbox bật rồi tắt.
- **AC5.** Boss ở pha 2 vẫn nhận đòn và có thể thua (gọi sang F7c).

## Ghi chú triển khai

- Các toa là khối đặc trong `data/rooms/f07_boss_arena.json` (khớp `TrainSet.solids`, có test); phòng cao 1700 để Lam rơi qua khe được. Tốc độ chướng ngại nằm trong pattern (`speedPxS`), kích thước trong `train_set.json`.
- `BossFight` thêm trạng thái `transition` (khóa input, letterbox, dời Lam/boss) và `checkFall` mỗi tick pha tàu; `MainScene` cung cấp `placePlayer` (cắt camera theo Lam) và `fallPlayer` (`Player.takeHit` với hệ số Đêm Nhẹ).
- Boss hồi về chỗ cũ khi `restore()` (Lam chết giữa pha 2 quay về pha 1).
