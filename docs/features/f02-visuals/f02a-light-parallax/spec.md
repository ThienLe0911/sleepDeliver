# F2a — Parallax, ánh sáng 2D, mưa (mốc M3, lát 1)

- Trạng thái: **Đã duyệt** (người dùng duyệt 2026-12-15, kèm mặc định Q1–Q9)
- Ngày: 2026-12-15
- Backlog: [F2](../../../product/backlog.md); chia lát xem [overview](../overview.md). Kiến trúc: [architecture.md](../../../architecture/architecture.md) §0, §2, §3 (quy ước lớp parallax), §9. ADR liên quan: 003, 006, 009, 011.
- GDD: "Định hướng hình ảnh 2D cinematic > Kỹ thuật tạo chiều sâu" (parallax 6–8 lớp, DOF giả, ánh sáng 2D động với normal map) và "Các khu vực > 1. Ga Tàu Mưa" (mưa không tạnh, đèn vàng, tàu ma chạy ngang hậu cảnh). Mọi con số là mặc định khởi đầu để chỉnh bằng kiểm tay.
- 8 AC, 6 task. Phụ thuộc: F1 (đã merge).

## Goal
Phòng thử của Khu 1 có chiều sâu và ánh sáng thật: bảy lớp nền cuộn khác tốc độ, lớp xa mờ dần, đèn lồng của Lam và đèn ga chiếu sáng đúng khối nhờ normal map, mưa rơi hai lớp. Art vẫn là placeholder, nhưng đúng quy trình cặp albedo + normal để thay art thật mà không sửa code (ADR 003).

## Business Context
Business overview §3: slice phải chứng minh "hình ảnh cinematic" trên trình duyệt, kể cả điện thoại. Nếu đèn 2D hoặc blur nặng quá thì phải biết sớm (rủi ro hiệu năng), nên ngân sách đèn và cờ tắt nằm ngay trong lát này.

## User Stories
- **US1.** Là người chơi, khi chạy, nền xa trôi chậm và nền gần trôi nhanh nên tôi thấy chiều sâu.
- **US2.** Là người chơi, đèn lồng của Lam sáng quanh nhân vật và làm tường, sàn, bệ sáng theo khối, lung linh nhẹ.
- **US3.** Là người chơi, mưa rơi liên tục, có hạt xa nhỏ và hạt gần sát ống kính, không bao giờ trống một góc màn hình.
- **US4.** Là người chơi trên điện thoại yếu, tôi (sau này, ở F9) tắt được blur, đèn, mưa để chạy mượt.
- **US5.** Là dev/họa sĩ, tôi thêm lớp nền hay sprite mới chỉ bằng cách thả cặp file albedo + normal và sửa JSON, không sửa code.

## Functional Requirements

**FR1. Cặp sprite.** Mọi texture có ánh sáng gồm `<name>_albedo.png` + `<name>_normal.png` (ADR 003), nạp bằng `load.image(key, [albedo, normal])`. Danh mục ở `data/visuals/sprite_manifest.json` (id → đường dẫn hai file). Có công cụ sinh placeholder `tools/make_placeholder_art.mjs` (Node thuần, ghi PNG bằng `zlib`, không thêm thư viện): khối màu có gradient, normal map đơn giản (mặt phẳng, cạnh vát). File ảnh nằm trong `public/assets/…` và đi qua Git LFS (`.gitattributes` đã có).

**FR2. `ParallaxTuning` và lớp nền.** Kiểu ở `src/data_types/parallax_tuning.ts`, dữ liệu `data/visuals/parallax_rain_station.json`, kèm `validateParallaxTuning()`. Mỗi lớp: `id`, `depth` (số nguyên âm là phía sau, 0 chơi, dương tiền cảnh; ADR 003/architecture §3), `scrollScaleX`, `scrollScaleY`, `blurLevel` (0 = nét), `texture` (id trong manifest), `tint` (tùy chọn), `autoScrollPxPerS` (tùy chọn, cho tàu ma chạy ngang), `repeatX` (lặp ngang), `displayScale` (phóng ảnh khi vẽ, mặc định 1), `anchor` (`floor`: đáy ảnh ở sàn phòng, `top`: đỉnh ảnh ở đỉnh khung nhìn, `view`: phủ khung nhìn) và `liftPx` (nâng khỏi sàn). Bảy lớp theo bảng architecture §3 (−5…+1). Vị trí vẽ của lớp = `cameraCenter × (1 − scrollScale)` cộng độ lệch cuộn tự động (hàm thuần `parallaxOffset()` ở `src/visuals/parallax.ts`), nên `scrollScale = 1` đứng yên đối với thế giới và `0` dính màn hình.

**FR3. Blur theo lớp (DOF giả).** `blurLevel` ánh xạ sang mức mờ trong `blurLevels` của `data/visuals/parallax_rain_station.json` (`level`, `radiusPx`, `passes`). Texture của lớp được **làm mờ một lần lúc nạp** (làm mờ hộp nhiều lượt trên ảnh, bọc ngang để ô lặp không lộ đường nối, hàm thuần `boxBlurRgba` ở `src/visuals/blur.ts`) rồi dùng như texture thường; lớp chơi và lớp −1 dùng texture gốc. Cờ `effects.parallaxBlur` tắt thì mọi lớp dùng texture gốc, vị trí lớp không đổi. *Đã đổi so với bản duyệt (ghi 2026-12-15, khi làm T6):* bản duyệt dùng `Blur` filter của Phaser áp lên từng lớp mỗi frame; đo thực tế cho thấy 1 khung/giây (so với 7 khung/giây khi tắt) trên WebGL phần mềm do filter phải vẽ lại cả lớp rộng cả màn hình, và nguy cơ cao với iPhone (NFR3). Làm mờ sẵn cho cùng kết quả nhìn thấy mà không tốn GPU mỗi frame, và không phụ thuộc `CanvasRenderingContext2D.filter` (Safari không hỗ trợ).

**FR4. `LightTuning` và đèn.** Kiểu `src/data_types/light_tuning.ts`, dữ liệu `data/visuals/light_tuning.json`: `ambientColor`, `maxLights` (ngân sách đèn trên màn hình, đọc lúc dựng game vì Phaser không đổi được lúc chạy), đèn lồng (`lanternRadiusPx`, `lanternIntensity`, `lanternColor`, `lanternOffsetX/Y` so với Lam, `flickerAmplitude`, `flickerPeriodS`), đèn ga (`gasLampRadiusPx`, `gasLampIntensity`, `gasLampColor`). Vị trí đèn ga nằm trong dữ liệu phòng (`lights` ở `data/rooms/*.json`).

**FR5. Đèn lồng của Lam.** Một `Light` của Phaser đi theo Lam theo offset (`lanternOffsetX` đổi dấu theo `facing`), cường độ nhấp nháy tất định `intensity × (1 + flickerAmplitude × sin(2π t / flickerPeriodS))` với `t` là thời gian mô phỏng (tick/60). Hàm thuần `lanternState(lam, facing, tick, tuning)` ở `src/visuals/lantern.ts`.

**FR6. Ngân sách đèn.** Hàm thuần `selectLights(candidates, viewCenter, maxLights)` ở `src/visuals/light_budget.ts`: luôn giữ đèn lồng của Lam, sau đó giữ các đèn gần tâm khung nhìn nhất (hòa thì đèn khai báo trước), tổng không quá `maxLights`. Chỉ các đèn được chọn mới bật trong Phaser mỗi frame.

**FR7. Mưa.** `RainTuning` (`src/data_types/rain_tuning.ts`, `data/visuals/rain_tuning.json`): hai lớp mưa (`far`, `near`), mỗi lớp có `dropCount`, `speedPxPerS`, `angleDeg`, `lengthPx`, `alpha`, `seed`. `RainField` (`src/visuals/rain_field.ts`) là mô phỏng thuần tất định (bộ sinh số ngẫu nhiên có seed, không dùng `Math.random`): hạt rơi theo tick, ra khỏi khung nhìn thì quay lại phía đối diện, số hạt luôn cố định. Mưa lấp đầy khung nhìn hiện tại ở mọi zoom (hạt được đặt theo khung nhìn, không theo thế giới), vẽ bằng `Graphics` hoặc `TileSprite` đơn giản; hạt lớp `near` vẽ trước màn hình, `far` sau lớp chơi.

**FR8. Cờ tắt (ADR 003, architecture §0 mục 6).** Dùng `Settings.data.effects` (đã có): `parallaxBlur`, `lighting`, `rain`; mặc định bật (khóa vắng mặt = bật). Tắt `lighting` thì `lights.disable()` và sprite hiện bằng albedo thuần (ambient đủ sáng không cần đèn: dùng `setLighting(false)`); tắt `rain` thì ẩn cả hai lớp. Chưa có màn hình tùy chọn (F9); lúc này đổi bằng `localStorage` hoặc tham số URL `?fx=-rain,-lighting` (đọc trong `main.ts`, không đọc phím).

**FR9. Phòng thử có hình ảnh.** `data/rooms/f02a_test_room.json` (mở rộng phòng F1b: giữ solids và cameraZones, thêm `lights` đèn ga, và `visual` trỏ `parallax_rain_station`). `MainScene` dựng lớp nền, nhân vật/bệ/sàn dùng sprite có normal (placeholder), đèn, mưa. Phòng F1a, F1b giữ nguyên cho test cũ; `MainScene` chọn phòng F2a mặc định.

## Business Rules
- **BR1.** Mọi số hình ảnh (scroll scale, blur, đèn, mưa) nằm trong `data/visuals/`; không hằng số gameplay trong `src/visuals/` (ESLint `no-magic-numbers`, như `src/camera/`).
- **BR2.** Logic hình ảnh (parallax, nhấp nháy đèn, chọn đèn, mưa) là hàm/lớp thuần, không import Phaser, tất định theo tick; chỉ `MainScene` và lớp nối Phaser mới chạm API vẽ.
- **BR3.** Lớp chơi (depth 0) và lớp −1 không bao giờ bị blur.
- **BR4.** Mỗi texture có ánh sáng phải có cả albedo lẫn normal; thiếu một file là lỗi khi nạp danh mục, không được rơi im lặng về không có normal.
- **BR5.** Mô phỏng không phụ thuộc có bật hay tắt hiệu ứng: tắt `rain`/`lighting`/blur không làm đổi vị trí Lam hay camera.
- **BR6.** Số đèn bật cùng lúc không bao giờ vượt `maxLights`; đèn lồng của Lam không bao giờ bị cắt.
- **BR7.** `validateParallaxTuning()`, `validateLightTuning()`, `validateRainTuning()` báo lỗi nêu tên trường khi: `depth` trùng nhau; `scrollScale` < 0; `blurLevel` không có trong `blurLevels`; `texture` không có trong manifest; `maxLights` < 1; bán kính, cường độ ≤ 0; `flickerAmplitude` ∉ [0, 1); `flickerPeriodS` ≤ 0; `dropCount` < 0; `speedPxPerS`, `lengthPx` ≤ 0; `alpha` ∉ [0, 1].

## Permissions
Không áp dụng.

## Integrations
`CameraRig` (F1b) cung cấp tâm và khung nhìn, `Player` cung cấp vị trí và `facing`, `Settings` giữ cờ hiệu ứng. Không thêm sự kiện toàn cục (ADR 009 giữ 11 sự kiện); `ZoneStateMachine` (F6) sẽ đổi ambient/màu đèn sau này qua truy vấn trực tiếp, chỉ chừa chỗ (`LightTuning` có `ambientColor`, `RainTuning` có `alpha`).

## Non Functional Requirements
- **NFR1.** Test tự động F2a chạy dưới 60 giây.
- **NFR2.** Bản build dưới 3 MB gzip kể cả placeholder (F0W AC1). Mỗi placeholder ≤ 100 KB.
- **NFR3.** Mục tiêu khởi đầu: ≥ 50 FPS ở khung 1920×1080 trên máy trung bình và ≥ 30 FPS trên iPhone mục tiêu (kiểm tay, TC-30); chưa đạt thì tắt bớt theo cờ rồi chốt mức ở Q5.
- **NFR4.** Placeholder tạo ra tất định: chạy lại công cụ cho cùng byte.

## Acceptance Criteria
- **AC1.** Parallax (FR2): với `scrollScale = s`, khi camera dịch Δ thì lớp dịch trên màn hình `Δ × s` (±0,01 px); `s = 1` đứng yên so với thế giới, `s = 0` đứng yên so với màn hình; `autoScroll` cộng thêm đúng `px/s × t`; lặp ngang không để lộ khoảng trống ở mọi vị trí camera.
- **AC2.** Thứ tự và dữ liệu (FR2, BR7): bảy lớp vẽ đúng thứ tự `depth`; JSON thật hợp lệ; mỗi trường sai có một ca fail nêu đúng tên trường.
- **AC3.** DOF giả (FR3, BR3): lớp có `blurLevel > 0` dùng texture đã làm mờ đúng mức theo bảng; lớp depth 0 và −1 dùng texture gốc; tắt `parallaxBlur` thì mọi lớp dùng texture gốc; `boxBlurRgba` giữ ảnh phẳng, bọc ngang, không làm tối viền trong suốt.
- **AC4.** Cặp sprite (FR1, BR4): danh mục thật có đủ albedo + normal trên đĩa, cùng kích thước; thiếu một file thì nạp danh mục báo lỗi nêu id và file thiếu; công cụ placeholder tất định.
- **AC5.** Đèn lồng (FR4, FR5): đèn đi theo Lam theo offset, đổi bên khi quay mặt; cường độ nhấp nháy đúng công thức và tất định (cùng tick, cùng giá trị).
- **AC6.** Ngân sách đèn (FR6, BR6): luôn giữ đèn lồng; tổng ≤ `maxLights`; chọn đèn gần tâm khung nhìn nhất; hòa thì đèn khai báo trước; ít đèn hơn ngân sách thì giữ hết.
- **AC7.** Mưa (FR7): tất định theo seed; số hạt không đổi theo thời gian; hạt không bao giờ rời khung nhìn quá một vòng (luôn lấp đầy cả bốn góc); tốc độ và góc đúng dữ liệu; ở mọi zoom khung nhìn vẫn được lấp đầy.
- **AC8.** Tích hợp (FR8, FR9, BR5): trong Chromium thật, bật đèn thì vùng gần đèn lồng sáng hơn vùng xa (so điểm ảnh), và tường/bệ sáng khác nhau theo hướng normal; tắt từng cờ (`rain`, `lighting`, `parallaxBlur`) thì hiệu ứng tương ứng biến mất mà vị trí Lam và camera không đổi; test F0W, F1a, F1b vẫn xanh; bản build dưới 3 MB.

## Out Of Scope
- Hậu kỳ LUT, grain, vignette, chromatic aberration, bloom (F2b). Trộn palette theo trạng thái khu (F6).
- God rays, bụi bay trong vệt đèn, phản chiếu mặt nước (Q8).
- Art thật, animation sprite; kịch bản tàu ma hay hiệu ứng riêng của khu ngoài một lớp `autoScroll` placeholder.
- Đèn của Bơ (thuộc F8 "meo/đánh hơi", ngoài slice), đổ bóng (`LightOccluder`) cho vật thể.
- Màn hình tùy chọn (F9); chỉ có cờ và tham số URL.
- Đèn khác của Khu 2–6.

## Câu hỏi chờ duyệt (đều có mặc định)

**Q1. Placeholder art.** *Mặc định:* sinh bằng `tools/make_placeholder_art.mjs`, commit PNG vào `public/assets/` (Git LFS). Phương án khác: vẽ texture bằng canvas lúc chạy (nhẹ, không LFS, nhưng không chứng minh được quy trình cặp file albedo + normal của ADR 003).

**Q2. Số lớp.** *Mặc định:* bảy lớp theo bảng architecture §3 (depth −5…+1; `scrollScale` 0.05, 0.15, 0.3, 0.5, 0.8, 1.0, 1.3). Lớp −3 có `autoScrollPxPerS` 60 (tàu ma chạy ngang). Blur: −5 mạnh, −4 vừa, −3 nhẹ, −2 rất nhẹ, +1 vừa, còn lại nét.

**Q3. Đèn khởi đầu.** *Mặc định:* `maxLights` 8; ambient xám xanh tối `#2a3340`; đèn lồng bán kính 420 px, cường độ 1.2, màu `#ffd9a0`, offset (+40·facing, −100), nhấp nháy 5% chu kỳ 2.8 s; đèn ga bán kính 520 px, cường độ 1.0, màu trắng lạnh `#e8f0ff` (trạng thái RESTLESS; màu vàng hổ phách thuộc F6). Phòng thử đặt 6 đèn ga để thử ngân sách.

**Q4. Mưa khởi đầu.** *Mặc định:* `far` 220 hạt, 1100 px/s, góc 10°, dài 18 px, alpha 0.35; `near` 70 hạt, 1700 px/s, góc 10°, dài 40 px, alpha 0.5, seed cố định mỗi lớp.

**Q5. Ngưỡng hiệu năng.** *Mặc định:* NFR3 (50 FPS máy trung bình, 30 FPS iPhone). Nếu iPhone 17.5 không đạt thì chỉnh số liệu hoặc hạ `maxLights`/`blurLevels` trước khi bàn đổi kiến trúc.

**Q6. Cờ hiệu ứng truyền thế nào trước F9.** *Mặc định:* `Settings.data.effects` đọc từ `localStorage`, ghi đè bằng `?fx=-rain,-lighting,-parallaxBlur` trên URL (tiện thử trên iPhone). Không đọc phím.

**Q7. Lớp mưa `near` có bị blur không.** *Mặc định:* không (mưa sát ống kính là nét vệt, blur do cờ `parallaxBlur` chỉ áp lớp nền); mưa `far` vẽ sau lớp chơi.

**Q8. God rays, bụi, phản chiếu nước.** *Mặc định:* ngoài M3, ghi thành việc đánh bóng sau slice. Chỉ làm nếu bạn muốn đưa vào backlog F2 (sẽ thêm lát F2c).

**Q9. Đường lui nếu normal map/đèn Phaser 4 không chạy trên iOS.** *Mặc định:* T1 (spike) quyết định. Nếu `lights` hỏng: viết ADR mới, tự vẽ lớp "light buffer" bằng `RenderTexture` cộng sáng (không normal), giữ nguyên cặp file để sau nâng cấp. Không tự đổi khi chưa có ADR.
