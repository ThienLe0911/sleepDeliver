# Spec F5b — Ghế đá trong thế giới

- Trạng thái: **Đã duyệt** (Claude, theo ủy quyền của người dùng 2026-12-16). GDD "Cơ chế thư giãn > Trạm ghế đá". Kiến trúc §7 (Ghế đá, Chết, Q4, Q5). Phụ thuộc: F5a.

## Yêu cầu

- **FR1. Dữ liệu phòng.** `RoomData.benches: { id, x, y }[]` (mặc định `[]`; `x`, `y` là giữa chân, y là mặt đất). Phòng thử có `bench_test_1`. Tham số chung trong `data/bench/bench_tuning.json`: `interactRangePx`, `dozeAfterS` (30), `sitZoom`, `standUpLockS`, `respawnOffsetPx`.
- **FR2. Ngồi.** Đứng yên trên đất (`idle`/`run` đã dừng) trong `interactRangePx` của ghế, bấm `interact` ⇒ vào state `sit_bench`: Lam hết điều khiển, đặt lên chỗ ngồi, hướng mặt theo ghế. Không ngồi được khi đang `hurt`, `dead`, đánh, đỡ, bay lơ lửng, hoặc quái hung trong bán kính phát hiện đang `aggro` (Q2).
- **FR3. Hiệu ứng khi ngồi** (một lần lúc vào): hồi đầy máu và dầu; `GameState` ghi `lastBenchId`, máu, dầu; `SaveSystem.save`; phát `benchSat(benchId)` (ADR 009); hồi lại mọi quái khi khu còn Mất ngủ (`CombatWorld.resetTargets`, F6 sẽ thêm điều kiện khu); đặt điểm hồi sinh = ghế này (`Player.setRespawn`).
- **FR4. Camera và UI.** Khi `sit_bench`/`dozing_bench`: camera kéo zoom ra `sitZoom` (mượt theo `zoomSmoothTimeS`), HUD (`HudScene`) ẩn, nút cảm ứng ẩn trừ nút `interact`/di chuyển để đứng dậy. Đứng dậy thì trả zoom và hiện lại.
- **FR5. Đứng dậy.** Sau `standUpLockS`, bấm bất kỳ `move_*`, `jump`, `interact` thì đứng dậy về `idle` (zoom và HUD trả lại). Ngồi chưa hết `standUpLockS` thì bỏ qua lệnh.
- **FR6. Ngủ gật.** Ngồi đủ `dozeAfterS` ⇒ `dozing_bench` (Lam gục đầu, chỉ là hình khối khác màu); Bơ (`CompanionBo`) chuyển trạng thái `curled`: bay đến đùi Lam và đứng yên, bay lại bình thường khi Lam đứng dậy. Đứng dậy từ `dozing_bench` như FR5.
- **FR7. Chết ⇒ về ghế cuối.** `Player.respawn()` đặt Lam ở ghế cuối (cạnh ghế, đứng, đầy máu và dầu) nếu đã ngồi ghế nào; chưa có ghế nào thì về điểm xuất hiện của phòng (như F3). Không mất gì (BR5).
- **FR8. Vào game có save.** Có `lastBenchId` trong save và phòng hiện tại có ghế đó ⇒ Lam bắt đầu ở ghế đó (đứng, máu và dầu theo save); không thì điểm xuất hiện của phòng.
- **FR9. Vẽ.** Ghế là hình khối tạm (cạnh Lam, có nhãn nhỏ "ghế" nếu bật chế độ gỡ lỗi; không có văn bản cứng cho người chơi). Gợi ý bấm `interact` khi lại gần dùng key `ui.hint.sit` trong `localization/text.csv`.

## Quyết định

- **Q1. Bấm ngồi trên điện thoại.** Thêm nút cảm ứng thứ 7 (✋ `interact`) vào lớp nút hiện có; `touch.test.ts` đếm 7.
- **Q2. Không ngồi khi đang có quái `aggro`.** Giữ cảm giác "nghỉ thật sự" và tránh hồi máu giữa trận. (Đổi thành cho ngồi bất cứ lúc nào nếu bạn muốn dễ hơn.)
- **Q3. Hồi quái.** Ngồi ghế hồi mọi quái đã bị hạ ở mọi phòng đã nạp (slice chỉ có một phòng). Khi F6 có ZoneStateMachine thì chỉ hồi quái ở khu còn Mất ngủ.
- **Q4. Không có menu ghế.** Tách "Ông Chủ Trạm Nghỉ", máy hát, đổi thư ra khỏi slice (đã ở ngoài phạm vi).
- **Q5. Tham số.** `interactRangePx` 120, `dozeAfterS` 30 (GDD), `sitZoom` 0,7, `standUpLockS` 0,6, `respawnOffsetPx` 0. Chỉnh bằng kiểm tay.

## AC

- **AC1.** Đứng sát ghế bấm `interact` thì ngồi; xa hơn `interactRangePx`, hoặc đang hurt/dead/đánh/đỡ/trên không, hoặc quái đang aggro ⇒ không ngồi.
- **AC2.** Ngồi hồi đầy máu và dầu; phát `benchSat` đúng một lần; save ghi `lastBenchId` đúng; quái đã hạ hồi lại đầy máu ở điểm gốc.
- **AC3.** Ngồi thì zoom tiến tới `sitZoom`, HUD ẩn; đứng dậy thì trả lại.
- **AC4.** Đứng dậy chỉ sau `standUpLockS`.
- **AC5.** Ngồi `dozeAfterS` (đếm tick, không đồng hồ thật) thì sang `dozing_bench`, Bơ `curled`; đứng dậy thì Bơ bay lại.
- **AC6.** Chết sau khi đã ngồi: hồi sinh đứng cạnh ghế cuối, máu và dầu đầy; chưa ngồi: về điểm xuất hiện.
- **AC7.** Tải lại trang có save ⇒ Lam bắt đầu ở ghế cuối.
- **AC8.** Test cũ vẫn xanh (nút cảm ứng đếm 7).

## Ghi chú triển khai (đồng bộ sau T5)

- `respawnOffsetPx` bỏ khỏi `bench_tuning.json` (Q5 giá trị 0, không dùng); thêm `lapOffsetX/Y` (chỗ Bơ cuộn).
- Nút cảm ứng không bị ẩn khi ngồi (FR4 chỉ ẩn HUD máu/dầu); nút thứ 7 `✋ interact` đặt phía trên nút nhảy.
- `BenchSystem` (`src/world/bench_system.ts`) cài `Player.benchProvider`/`onSat`; `Player.setRespawn`, `standUp`, `isSitting`; state `sit_bench`/`dozing_bench` ở `src/player/states/bench_states.ts`.
- Camera: `CameraRig.zoomOverride`. Bơ: `CompanionBo.curl(lap)`. HUD: `shouldHideHud`, khóa registry `hudSitting`.
- Gợi ý bấm ghế dùng key `ui.hint.sit` ("E: ngồi nghỉ"); chưa có gợi ý riêng cho cảm ứng.
- Móc e2e: `window.__game.save`, `window.__game.bench`.

