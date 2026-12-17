# F6 — ZoneStateMachine + AudioDirector: chia lát (mốc M7)

- Trạng thái: **Đã duyệt** (người dùng ủy quyền Claude duyệt spec và tasks F6, 2026-12-17).
- Backlog: [F6](../../product/backlog.md). GDD: "Nhạc phân lớp", "Cơ chế thư giãn", "Hạ boss ⇒ khu ngủ". Kiến trúc §5 (ZoneStateMachine), §6 (AudioDirector), §7 (quái, ghế đá). ADR: 002 (đã sửa bởi 011), 009, 010. Phụ thuộc: F2, F4, F5 (đã xong).

## Chia lát

| Lát | Nội dung |
| --- | --- |
| **F6a — Trạng thái khu** | `ZoneData`, `ZoneStateMachine` (RESTLESS → TRANSITIONING → ASLEEP, blend 0→1), người nghe: LUT (`PostFx.setLutBlend`), đèn ga, mưa, quái (hiền khi khu ngủ), `GameState` lưu khu đã ngủ, nạp save vào thẳng ASLEEP, lệnh debug (`?zone=asleep|transition`, `__game.zone`) |
| **F6b — AudioDirector** | Logic thuần: lớp nhạc (BASE/MELODY/RHYTHM/TENSION), lượng tử hóa theo phách/ô nhịp, chuyển bộ nhạc Mất ngủ → Đã ngủ theo ô nhịp, giảm âm khi ngồi ghế; thực thi Web Audio với stem tổng hợp (placeholder, không file âm thanh); spike lên lịch chính xác trên trình duyệt |

## Quyết định chung

- Không có boss (F7): chuyển trạng thái chỉ kích hoạt bằng lệnh debug; F7 sẽ gọi `ZoneStateMachine.beginTransition` khi nhận `bossDefeated` (đã có trong ADR 009).
- Sự kiện dùng `zoneStateChanged`, `zoneBlendChanged`, `enemyAggroChanged`, `benchSat` (đều đã có trong ADR 009); không thêm sự kiện mới. Số trạng thái trong sự kiện: 0 = RESTLESS, 1 = TRANSITIONING, 2 = ASLEEP.
- Mô phỏng thuần, tick cố định, không đồng hồ thật; thời gian âm thanh đi qua `AudioBackend.now()` để test bằng đồng hồ giả.
- Không có nhạc thật (ADR 002 Consequences): stem tổng hợp bằng bộ dao động Web Audio, 76 BPM, chỉ chứng minh cơ chế.
- Không làm Khu 2–6, boss, nhạc boss (`start_boss_music` chừa chỗ, không code).
