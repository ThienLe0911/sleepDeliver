# Spec F7c — Kết thúc và Bước Sương

- Trạng thái: **Đã duyệt** (Claude, theo ủy quyền). GDD "Khi thua, chiếc đồng hồ dừng lại; mưa nhẹ dần thành mưa phùn, đèn ga bật ấm"; bảng Khu vực: kỹ năng mở khóa **Bước Sương (lướt ngang)**. Kiến trúc §8 (Q2).

## Yêu cầu

- **FR1. Boss thua** (`Boss.health` hết): hazard bị dọn, boss ngừng mọi đòn, `BossFight → defeated`, `BossClock` dừng (`frozen`), hình boss chuyển sang trạng thái "đồng hồ dừng" (hình khối tạm đổi màu, kim dừng), thanh máu ẩn, nhạc đổi sau khi khu chuyển (`setBossFight(false)`).
- **FR2. Hệ quả:** `MainScene` nghe `bossDefeated(id)` (một lần) → `ZoneStateMachine.beginTransition(zoneId)` (F6a) và `GameState.abilities.add('ability_mist_step')`. Boss đã thua giữ nguyên thua trong phiên (Lam chết/hồi sinh không dựng lại boss). Nạp save có khu ASLEEP thì không dựng boss.
- **FR3. Outro:** sau khi thua, `outroS` giây Lam không bị khóa (không cắt điều khiển), letterbox không bật.
- **FR4. Bước Sương** (state `mist_step` của Lam): data trong `data/player/mist_step_tuning.json` (`distancePx`, `durationS`, `cooldownS`, `airUsesPerJump`). Bấm action `dash` (phím `KeyU`, tay cầm nút 7, nút cảm ứng 💨) khi đã có `ability_mist_step` và hết hồi: Lam lướt ngang theo hướng bấm (không bấm thì theo hướng mặt) đúng `distancePx` trong `durationS`, không bị trọng lực kéo trong lúc lướt (giữ độ cao), dừng khi chạm tường (qua `SolidWorld`). Trên không dùng được `airUsesPerJump` lần mỗi lần rời đất, hồi lại khi chạm đất. Sau lướt về `idle`/`run`/`fall`. Không bất khả xâm phạm (Q5).
- **FR5. Chưa có kỹ năng thì `dash` không làm gì** (`Player.abilityProvider(id)`; `MainScene` nối vào `GameState.abilities`).
- **FR6. Input:** `ACTIONS` thêm `dash`; `data/input_map.json`; nút cảm ứng thứ 8 (💨) chỉ hiện khi đã có kỹ năng (hoặc luôn hiện nhưng vô hiệu — chọn: **chỉ hiện sau khi có kỹ năng**).
- **FR7. Lưu:** ghế đá lưu `abilities` (đã có F5a); nạp save lại có Bước Sương.

## AC

- **AC1.** Boss hết máu → `bossDefeated` đúng một lần; hazard dọn; clock dừng.
- **AC2.** `bossDefeated` → khu vào TRANSITIONING rồi ASLEEP; kỹ năng được thêm; ngồi ghế lưu cả hai.
- **AC3.** `mist_step`: quãng đường/thời gian đúng; chặn tường; không rơi trong lúc lướt; hồi chiêu; số lần lướt trên không.
- **AC4.** Chưa có kỹ năng thì `dash` vô tác dụng; có rồi thì dùng được; nạp save phục hồi.
- **AC5.** Nút cảm ứng 💨 chỉ hiện khi có kỹ năng.

## Ghi chú triển khai

- Hệ quả khi thua nằm ở `attachBossAftermath` (`src/bosses/boss_aftermath.ts`): nghe `bossDefeated` → `beginTransition` và thêm `ability_mist_step`; không tự lưu (Q7).
- `Player.canMistStep` gom điều kiện (có dữ liệu, đã mở kỹ năng, hết hồi chiêu, còn lượt trên không); `MistStepState` lướt đúng `distancePx` trong `durationS` (bước cuối cắt ngắn để không vượt), dừng khi chạm tường.
- Nút cảm ứng 💨 chỉ được tạo khi có kỹ năng (`TouchHandle.setDashVisible`); `GameState.abilities` được `MainScene` đối chiếu mỗi tick.
- Ghi chú: bản F7 chưa có ghế đá sau boss trong phòng đấu để lưu ngay; phòng đấu có `bench_boss_1` gần cửa vào, thắng xong quay lại ngồi để lưu.
