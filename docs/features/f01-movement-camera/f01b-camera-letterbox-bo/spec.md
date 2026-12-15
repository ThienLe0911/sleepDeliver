# F1b — Camera, letterbox, Bơ (mốc M2)

- Trạng thái: **Đã duyệt** (người dùng duyệt 2026-12-15, kèm mặc định Q1–Q7); T1–T6 xong, còn TC-31 (kiểm tay)
- Ngày: 2026-12-15
- Backlog: [F1](../../../product/backlog.md); chia lát xem [overview](../overview.md). Kiến trúc: [architecture.md](../../../architecture/architecture.md) §0, §3, §4. ADR liên quan: 005, 006, 009, 010, 011.
- GDD: "Màu và hậu kỳ > Camera" (camera chậm có quán tính, zoom ra khi không gian rộng, zoom vào khi hang hẹp, khung 21:9 khi boss/cutscene) và "Nhân vật > Bơ" (bay theo Lam). Mọi con số là mặc định khởi đầu để chỉnh bằng kiểm tay.
- 7 AC, 6 task: không chia thêm. Phụ thuộc: F1a (đã xong, đã merge).

## Goal
Camera đi theo Lam một cách chậm và mượt, đổi zoom và giới hạn theo từng vùng, bật khung 21:9 khi cần; Bơ bay theo Lam. Phòng thử mở rộng thành phòng cuộn nhiều khu để chứng minh cả bốn thứ.

## Business Context
Slice phải chứng minh "chậm mà đã" và cảm giác điện ảnh (business overview §3). Camera là thứ người chơi nhìn thấy mọi lúc; nếu nó giật hoặc vồ theo Lam thì chiến đấu ở F3 và boss ở F7 đều khó chịu. Bơ là gương mặt của game nên cần có mặt sớm, dù chỉ là hình ảnh.

## User Stories
- **US1.** Là người chơi, camera theo Lam chậm hơn Lam một chút và không bao giờ giật cục.
- **US2.** Là người chơi, camera nhìn trước một đoạn theo hướng Lam quay mặt để tôi thấy chỗ mình sắp tới.
- **US3.** Là người chơi, vào chỗ rộng thì camera zoom ra, vào chỗ hẹp thì zoom vào, và camera không bao giờ cho thấy phần ngoài phòng.
- **US4.** Là người chơi, vào vùng đặc biệt thì khung phim 21:9 trượt ra, ra khỏi thì trượt về 16:9.
- **US5.** Là người chơi, một con đom đóm bay theo Lam, lơ lửng nhịp nhàng, xuyên qua mọi thứ.
- **US6.** Là dev, tôi chỉnh mọi số camera, letterbox và Bơ trong `data/` và khai báo vùng camera trong dữ liệu phòng, không sửa code.

## Functional Requirements

**FR1. `CameraTuning`** (ADR 006). Kiểu ở `src/data_types/camera_tuning.ts`, dữ liệu `data/camera/camera_tuning.json`, kèm `validateCameraTuning()` (BR6). Trường (giá trị khởi đầu ở Q2):
- `followSmoothTimeS`, `lookAheadPx`, `lookAheadSmoothTimeS`, `verticalOffsetPx`
- `zoomSmoothTimeS`, `defaultZoom`
- `letterboxDurationS`, `letterboxAspect` (tỉ lệ rộng/cao của khung chiếu, mặc định 21/9)
- `viewWidthPx`, `viewHeightPx` (kích thước khung nhìn ở zoom 1: 1920×1080, ADR 005)

**FR2. `CameraRig`** (`src/camera/camera_rig.ts`). Mô phỏng thuần, không phụ thuộc Phaser, một tick 1/60 s. Có `step(deltaS, focus)` với `focus` là vị trí và hướng mặt của Lam; trạng thái `x`, `y` (tâm khung nhìn trong tọa độ thế giới) và `zoom`. Chuyển động theo lò xo giảm chấn tới hạn (`smoothDamp`, công thức ở Q3), không nảy qua đích.

**FR3. Nhìn trước.** Điểm đích ngang = vị trí Lam + `facing × lookAheadPx`, đã làm mượt riêng theo `lookAheadSmoothTimeS`, để đổi hướng không làm camera giật. Điểm đích dọc = vị trí Lam + `verticalOffsetPx` (dương xuống, âm lên).

**FR4. Giới hạn.** Camera chỉ cho thấy phần trong `bounds` (mặc định là cả phòng). Với zoom hiện tại, khung nhìn rộng `viewWidthPx / zoom`; tâm bị kẹp sao cho khung nhìn nằm trong `bounds`. Nếu `bounds` nhỏ hơn khung nhìn theo một trục thì tâm đặt giữa `bounds` theo trục đó.

**FR5. `CameraZone`.** Khai báo trong dữ liệu phòng (`data/rooms/*.json`, trường `cameraZones`): `id`, `rect` (x, y, w, h), `zoom` (tùy chọn), `bounds` (tùy chọn, rect), `letterbox` (tùy chọn, mặc định false). Mỗi tick `CameraRig` tự hỏi `CameraZones.at(vị trí Lam)` (truy vấn trạng thái gọi trực tiếp, ADR 009 quy tắc c; không cần signal mới): vùng chứa điểm gốc Lam (giữa chân). Nhiều vùng chồng nhau thì vùng có diện tích nhỏ nhất thắng. Không có vùng nào thì dùng `defaultZoom` và `bounds` của phòng. `zoom` đích đổi theo vùng, đi theo lò xo `zoomSmoothTimeS`; `bounds` đổi theo vùng áp dụng ngay (camera trượt vào khung mới nhờ lò xo, không nhảy).

**FR6. `Letterbox`** (`src/camera/letterbox.ts`). Mô phỏng thuần: `ratio` từ 0 (16:9, không viền) đến 1 (21:9 đủ viền), đổi tuyến tính theo `letterboxDurationS` rồi dừng. `set(enabled)` đổi hướng; nghe sự kiện `letterboxRequested(enabled)` của `EventBus` (đã có, ADR 009). Chiều cao mỗi thanh đen khi `ratio = 1`: `(viewHeightPx − viewWidthPx / letterboxAspect) / 2`. Khi Lam bước vào vùng có `letterbox: true`, phát `letterboxRequested(true)` đúng một lần; ra khỏi thì phát `false` đúng một lần.

**FR7. `CompanionBo`** (`src/companion/companion_bo.ts`). Mô phỏng thuần, chỉ hình ảnh: không va chạm, không ánh sáng (đèn của Bơ thuộc F2), không nút gợi ý (đã loại ở B2). Bay tới điểm `Lam + (−facing × followOffsetX, followOffsetY)` bằng lò xo giảm chấn tới hạn `boFollowSmoothTimeS`, cộng nhấp nhô dọc `bobAmplitudePx` chu kỳ `bobPeriodS`. Nếu cách Lam hơn `maxDistancePx` thì kéo về đúng khoảng đó (không bị bỏ lại khi Lam chạy nhanh). Số của Bơ nằm trong `data/companion/companion_bo.json` với `validate()` riêng.

**FR8. Phòng thử cuộn và nối vào cảnh.** `data/rooms/f01b_test_room.json`: phòng rộng 3 màn hình (5760×1350) có sàn, tường hai đầu, vài bệ, và bốn `cameraZones` (xem Q6). `MainScene` nạp phòng đó, dùng `CameraRig` để đặt camera Phaser mỗi tick, vẽ Bơ và hai thanh letterbox (scene phủ riêng không bị zoom). Phòng F1a giữ nguyên làm phòng của các test cũ.

## Business Rules
- **BR1.** Mọi số camera, letterbox, Bơ lấy từ `data/`; không hằng số gameplay trong `src/camera/`, `src/companion/` (ESLint `no-magic-numbers`, như `src/player/`).
- **BR2.** Camera không bao giờ cho thấy ngoài `bounds` đang áp dụng, ở mọi zoom và mọi tick, kể cả đang chuyển vùng.
- **BR3.** Lò xo không nảy: sau khi Lam đứng yên, khoảng cách camera tới đích chỉ giảm, không vượt qua đích quá 1 px.
- **BR4.** `CameraRig` và `Letterbox` không đọc input; chúng chỉ nhận vị trí Lam và sự kiện.
- **BR5.** Vùng chồng nhau thì vùng nhỏ nhất thắng; bằng nhau thì vùng khai báo sau thắng.
- **BR6.** `validateCameraTuning()` báo lỗi nêu tên trường khi: thời gian làm mượt hoặc `letterboxDurationS` < 0 (0 nghĩa là tức thì); `lookAheadPx` < 0; `defaultZoom` ≤ 0; `letterboxAspect` ≤ `viewWidthPx/viewHeightPx` (khung 21:9 phải rộng hơn 16:9); `viewWidthPx`, `viewHeightPx` ≤ 0. Dữ liệu vùng: `rect` có w, h > 0; `zoom` > 0.

## Permissions
Không áp dụng (game chơi đơn).

## Integrations
`Player` (F1a) cung cấp vị trí và `facing`. `EventBus.letterboxRequested` (đã có, F0W). Chưa dùng `camera_shake_requested` (rung camera làm ở F3, ngoài phạm vi). Không thêm sự kiện toàn cục mới.

## Non Functional Requirements
- **NFR1.** Toàn bộ test F1b chạy dưới 60 giây; mô phỏng tất định theo tick 60 Hz, không phụ thuộc FPS hiển thị.
- **NFR2.** Camera Phaser đặt từ trạng thái mô phỏng mỗi frame, không tự có quán tính riêng (một nguồn sự thật).
- **NFR3.** Bản build vẫn dưới 3 MB gzip (F0W AC1).

## Acceptance Criteria
- **AC1.** Quán tính (FR2, BR3): Lam đổi vị trí đột ngột thì camera hội tụ về đích trong khoảng `6 × followSmoothTimeS` mà không nảy qua đích quá 1 px; mức đổi vận tốc giữa hai tick kề nhau không quá 30% vận tốc đỉnh (không giật cục).
- **AC2.** Nhìn trước (FR3): Lam đứng yên quay mặt phải thì camera ổn định ở `x = Lam.x + lookAheadPx`; quay trái thì chuyển sang `Lam.x − lookAheadPx` theo lò xo (không nhảy ngay); `verticalOffsetPx` áp dụng đúng theo trục dọc.
- **AC3.** Giới hạn (FR4, BR2): ở mọi zoom, mọi tick, khung nhìn nằm trong `bounds`; `bounds` nhỏ hơn khung nhìn thì tâm đặt giữa.
- **AC4.** Vùng camera (FR5, BR5): vào vùng có `zoom` thì zoom hội tụ về giá trị đó theo `zoomSmoothTimeS`; ra khỏi thì về `defaultZoom`; vùng chồng nhau chọn đúng theo BR5; `bounds` của vùng áp dụng đúng.
- **AC5.** Letterbox (FR6): `ratio` đi từ 0 tới 1 trong `letterboxDurationS` (±1 tick), đơn điệu, dừng ở 1; đảo chiều giữa chừng thì quay lại từ giá trị hiện tại; vào/ra vùng `letterbox` phát đúng một sự kiện mỗi lần; chiều cao thanh đen theo công thức FR6.
- **AC6.** Bơ (FR7): sau khi Lam đứng yên đủ lâu, Bơ ở quanh điểm đích (±`bobAmplitudePx`); Lam chạy nhanh thì khoảng cách Lam–Bơ không vượt `maxDistancePx`; Bơ xuyên qua khối đặc; Bơ đổi bên theo hướng mặt Lam.
- **AC7.** Phòng thử (FR8): `MainScene` nạp `f01b_test_room`, camera cuộn theo Lam, đổi zoom và letterbox đúng ở các vùng, không thấy ngoài phòng; Bơ hiện ra; test F0W, F1a vẫn xanh; bản build dưới 3 MB.

## Ghi chú khi làm
- Lò xo giảm chấn tới hạn còn lại ≈ (1+ωt)·e^(−ωt) của khoảng cách sau thời gian t với ω = 2/smoothTime. Ở 4×smoothTime còn ≈ 0,3%, tức ≈ 3 px với khoảng cách 1000 px, nên AC1, AC2, AC4 dùng **6×smoothTime** (còn ≈ 0,008%) thay cho 4× đã ghi lúc viết spec.
- BR2 (kẹp cứng trong bounds) thắng câu "trượt vào khung mới" của FR5 khi bounds đổi: tâm bị kẹp ngay ở tick đổi vùng. Phòng thử đặt ranh giới vùng sao cho tâm gần như không phải dịch lúc vào.

## Out Of Scope
- Rung camera, hit-stop (F3). Cú máy giới thiệu boss (F7). Camera kéo xa khi ngồi ghế (F5). Ánh sáng của Bơ, "meo", đánh hơi (F2, F8, ngoài slice).
- Parallax (F2). Sprite và animation thật.
- Nhiều phòng và chuyển phòng (F10).

## Câu hỏi chờ duyệt (đều có mặc định)

**Q1. `CameraZone` báo cho `CameraRig` bằng cách nào?** (điểm đã nêu ở overview). *Mặc định:* `CameraRig` tự truy vấn `CameraZones.at(vị trí Lam)` mỗi tick, gọi trực tiếp như quy tắc (c) của ADR 009; chỉ letterbox đi qua `EventBus.letterboxRequested` vì sự kiện đó đã có. Không cần ADR mới và không thêm signal toàn cục. Phương án khác: thêm hai signal `cameraZoneEntered/Exited` bằng ADR mới (không có lợi vì chỉ `CameraRig` nghe).

**Q2. Số liệu khởi đầu của `CameraTuning`.** *Mặc định* (chỉnh bằng kiểm tay):

| Trường | Giá trị | Ghi chú |
| --- | --- | --- |
| `followSmoothTimeS` | 0.35 | camera chậm hơn Lam chút |
| `lookAheadPx` / `lookAheadSmoothTimeS` | 180 / 0.5 | |
| `verticalOffsetPx` | −80 | đích cao hơn giữa thân Lam một chút |
| `zoomSmoothTimeS` / `defaultZoom` | 0.6 / 1.0 | |
| `letterboxDurationS` / `letterboxAspect` | 0.8 / 21÷9 | thanh đen mỗi bên ≈ 128,6 px ở khung 1080 |
| `viewWidthPx` / `viewHeightPx` | 1920 / 1080 | ADR 005 |

**Q3. Mô hình quán tính.** *Mặc định:* lò xo giảm chấn tới hạn kiểu `smoothDamp` (một đại lượng và vận tốc mỗi trục): `ω = 2 / smoothTime; x = ω·dt; e = 1 / (1 + x + 0.48x² + 0.235x³); change = current − target; temp = (v + ω·change)·dt; v = (v − ω·temp)·e; result = target + (change + temp)·e`, kèm chống vượt đích. Có thật sự tất định và không nảy. Phương án khác: lerp theo hệ số mỗi frame (phụ thuộc FPS, loại).

**Q4. Số liệu của Bơ.** *Mặc định:* `boFollowSmoothTimeS` 0.5; `followOffsetX` 70 (phía sau lưng Lam), `followOffsetY` −190; `bobAmplitudePx` 12; `bobPeriodS` 2.4; `maxDistancePx` 400. Hình ảnh tạm: chấm sáng vàng nhạt tròn bán kính 14 px, chưa có sprite (ADR 003 áp dụng từ F2).

**Q5. Khung 21:9.** *Mặc định:* thanh đen là hai chữ nhật phủ trên một scene riêng (không bị zoom), cao tối đa 128,6 px mỗi bên; thế giới phía sau không bị scale, chỉ bị che. Phương án khác: thu nhỏ vùng nhìn thật sự để phòng cảm giác "rộng hơn" (phức tạp, thuộc F7 khi dựng cú máy).

**Q6. Phòng thử F1b.** *Mặc định (đã chỉnh khi làm T6):* 5760×1350 (cao hơn 1080 để zoom ra 0.8 không lộ ngoài phòng, BR2), sàn mặt trên y=1270. Bốn vùng: (1) `wide` x 40–1900, `zoom` 0.8; (2) `clearing` x 1200–1700 đè lên `wide`, `zoom` 1.0 (kiểm vùng nhỏ nhất thắng); (3) `cave` x 2100–3700, `zoom` 1.25, `bounds` {x 2100, y 360, w 1600, h 990}, có mái thấp x 2100–3700 y 1000–1060; (4) `cinema` x 4300–5680, `letterbox: true`. Phòng F1a giữ làm phòng cho test F1a.

**Q7. Lam tới biên khung nhìn khi zoom đổi.** *Mặc định:* camera luôn lấy điểm nhìn trước làm đích, nhưng nếu bị kẹp bởi `bounds` làm Lam ra khỏi khung nhìn, ưu tiên `bounds` (BR2) và để Lam tiến sát mép khung. Không làm thêm cơ chế "đẩy khung theo Lam" (ngoài GDD).
