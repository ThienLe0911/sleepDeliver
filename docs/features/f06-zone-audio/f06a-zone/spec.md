# Spec F6a — Trạng thái khu

- Trạng thái: **Đã duyệt** (Claude, theo ủy quyền 2026-12-17). Kiến trúc §5.

## Yêu cầu

- **FR1. `ZoneData`** (`data/zones/zone_rain_station.json`): `zoneId`, `transitionDurationS` (> 0), `gasLampColorRestless`, `gasLampColorAsleep` (`#rrggbb`), `rainAlphaAsleepFactor` ∈ [0, 1], `rainDropFactorAsleep` ∈ [0, 1]. Có `validateZoneData` nêu tên trường. `RoomData.zoneId` (chuỗi, mặc định `zone_rain_station` cho phòng thử).
- **FR2. `ZoneStateMachine`** (`src/zones/zone_state_machine.ts`), mô phỏng thuần: trạng thái `RESTLESS`(0) → `TRANSITIONING`(1) → `ASLEEP`(2) theo từng khu. API: `register(zoneId, durationS)`, `getState(zoneId)`, `getBlend(zoneId)` (0 = Mất ngủ, 1 = Đã ngủ), `beginTransition(zoneId)` (chỉ từ RESTLESS; còn lại bỏ qua), `forceState(zoneId, state)`, `step(deltaS)`, `export()` (`{ zoneId: 'RESTLESS' | 'TRANSITIONING' | 'ASLEEP' }`), `import(zones)`.
- **FR3. Blend.** Trong TRANSITIONING, `blend = smoothstep(elapsed / durationS)`; hết `durationS` thì sang ASLEEP với blend 1. RESTLESS blend 0, ASLEEP blend 1. `forceState` đặt blend tương ứng ngay (0 hoặc 1; TRANSITIONING từ force bắt đầu ở 0).
- **FR4. Sự kiện.** Đổi trạng thái phát `zoneStateChanged(zoneId, from, to)`; mỗi tick khi TRANSITIONING phát `zoneBlendChanged(zoneId, blend)`; phát thêm một lần blend cuối khi vào ASLEEP.
- **FR5. Người nghe hình ảnh** (nghe sự kiện, không giữ bản sao trạng thái): `PostFx.setLutBlend(blend)` (khi có hậu kỳ); `RoomVisuals.setZoneBlend(blend, zone)`: màu đèn ga nội suy `gasLampColorRestless → Asleep`, alpha mưa nhân `lerp(1, rainAlphaAsleepFactor, blend)`, số hạt vẽ nhân `lerp(1, rainDropFactorAsleep, blend)`.
- **FR6. Quái.** Vào TRANSITIONING: mọi quái của khu chuyển `setMode('asleep')` (hung → hiền, F4a). Quái đã `dozing`/`gone` không ảnh hưởng. Khi nạp ở ASLEEP, quái vào thẳng `asleep`.
- **FR7. Lưu và nạp.** Ngồi ghế ghi `GameState.zones = zsm.export()` (cùng lúc lưu của F5b). Nạp save: `zsm.import(zones)`; khu ASLEEP vào thẳng ASLEEP (blend 1, không phát cảnh chuyển, không phát `zoneStateChanged` trước khi người nghe gắn) và áp dụng cho LUT, đèn, mưa, quái ngay từ khung đầu. TRANSITIONING trong save được coi là ASLEEP.
- **FR8. Debug.** `?zone=asleep` ⇒ `forceState ASLEEP` lúc khởi tạo (thay cho cách cũ chỉ đổi quái); `?zone=transition` ⇒ `beginTransition` sau `debugTransitionDelayS` (trong `zone_rain_station.json`, mặc định 2 s) kể từ khi vào game; `window.__game.zone` = `{ machine, zoneId }` để e2e/kiểm tay gọi `beginTransition`.
- **FR9. Ghế.** `BenchSystem` vẫn hồi quái như F5b; ở khu ASLEEP quái hồi về chế độ `asleep` (đã đúng nhờ `reset` giữ chế độ).

## Quyết định

- **Q1. Thời lượng.** `transitionDurationS` 8 s; đường cong smoothstep (kiến trúc §5 để mở cho spec).
- **Q2. Một khu trong slice**, nhưng `ZoneStateMachine` quản lý nhiều khu theo id.
- **Q3. Quái ngủ ngay khi bắt đầu chuyển** (không có pha "ngủ thiếp" riêng cho quái còn sống: `dozing` dành cho quái bị hạ; quái chuyển thẳng sang `asleep`/hiền).
- **Q4. Không chuyển ngược** (hậu game "Đêm Mất Ngủ" ngoài phạm vi).

## AC

- **AC1.** Đủ API, blend đúng smoothstep, hết `durationS` ⇒ ASLEEP; `beginTransition` ngoài RESTLESS bị bỏ qua; `forceState` đặt đúng blend.
- **AC2.** Sự kiện phát đúng thứ tự và số lần.
- **AC3.** Đèn ga, mưa, LUT nội suy theo blend (kiểm công thức thuần).
- **AC4.** Chuyển trạng thái đặt quái hiền.
- **AC5.** `export`/`import` giữ trạng thái; TRANSITIONING nạp thành ASLEEP; ngồi ghế ghi khu vào save; nạp save ASLEEP không chạy cảnh chuyển.
- **AC6.** `?zone=asleep` và `?zone=transition` hoạt động trên trình duyệt thật.

## Ghi chú triển khai

- `BenchSystem` nhận `ZoneStateMachine` tùy chọn ở tham số cuối; ngồi ghế ghi `GameState.zones` trước khi lưu (F6A-TC-08).
- `MainScene` chỉ áp blend lên LUT/đèn/mưa khi có sự kiện `zoneBlendChanged` hoặc nạp vào khu đã ngủ, nên `?lut=` thủ công vẫn dùng được ở khu Mất ngủ.
- Quái chuyển `asleep` khi khu vào TRANSITIONING (hoặc nạp ASLEEP); `?zone=asleep` dùng `forceState`.
