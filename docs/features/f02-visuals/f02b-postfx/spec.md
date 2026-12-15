# F2b — Hậu kỳ: LUT, grain, vignette, chromatic aberration, bloom (mốc M3, lát 2)

- Trạng thái: **Đã duyệt** (người dùng ra lệnh "làm F2b luôn" 2026-12-15 sau khi F2a xong; mặc định Q1–Q6).
- Ngày: 2026-12-15
- Backlog: [F2](../../../product/backlog.md); chia lát xem [overview](../overview.md). Kiến trúc: [architecture.md](../../../architecture/architecture.md) §0, §9. ADR liên quan: 003, 006, 011.
- GDD: "Màu và hậu kỳ" ("Hậu kỳ chung: film grain nhẹ, vignette, chromatic aberration rất nhỏ ở mép màn hình, bloom cho nguồn sáng. Mọi hiệu ứng đều có tùy chọn tắt") và bảng màu Ga Tàu Mưa (xám xanh lạnh, đèn trắng gắt ↔ xanh lam đậm, đèn vàng hổ phách). Mọi con số là mặc định khởi đầu để chỉnh bằng kiểm tay.
- 7 AC, 6 task. Phụ thuộc: F2a.

## Goal
Hình ảnh toàn cảnh có "màu điện ảnh": màu chỉnh bằng LUT có thể trộn giữa hai bảng (xám lạnh ↔ xanh ấm) để F6 nội suy theo trạng thái khu sau này, cộng grain, vignette, chromatic aberration ở mép màn hình và bloom cho nguồn sáng; mỗi hiệu ứng có cờ tắt; thanh letterbox và UI không bị ảnh hưởng.

## Business Context
Hậu kỳ là thứ biến "đẹp" thành "điện ảnh" và là công cụ chính của cơ chế cốt lõi (khu ngủ thì đổi màu, GDD §Màu và hậu kỳ). Làm shader LUT từ F2 để F6 chỉ phải cấp hệ số trộn (backlog, mục "Quyết định đã chốt": PostFX đưa vào F2).

## User Stories
- **US1.** Là người chơi, cảnh có tông màu lạnh, lì và có chiều sâu thay vì màu phẳng.
- **US2.** Là người chơi, nguồn sáng (đèn lồng, đèn ga) tỏa sáng nhẹ ra xung quanh.
- **US3.** Là người chơi trên máy yếu, tôi tắt (sau này qua F9) từng hiệu ứng để chơi mượt.
- **US4.** Là dev, tôi đổi tông màu bằng cách đổi một ảnh LUT và hệ số trộn, không sửa shader.
- **US5.** Là người chơi, hai thanh đen 21:9 và giao diện luôn rõ nét, không bị grain hay đổi màu.

## Functional Requirements

**FR1. `PostFxTuning`** (`src/data_types/postfx_tuning.ts`, `data/visuals/postfx_tuning.json`, `validatePostFxTuning()`): `lutA`, `lutB` (id trong manifest), `lutBlend` (0..1), `grainAmplitude`, `grainSpeedHz`, `vignetteStrength`, `vignetteRadius`, `chromaticAberrationPx` (độ lệch tối đa ở mép), `bloomThreshold`, `bloomStrength`, `bloomRadiusPx`. Cờ bật tắt đọc từ `Settings.data.effects`: `lut`, `grain`, `vignette`, `chromaticAberration`, `bloom` (mặc định bật; ghi đè qua `?fx=-grain,...`, như F2a).

**FR2. LUT.** Bảng LUT là ảnh dải 256×16 (16 lát 16×16 theo chiều ngang; cách phổ biến của "strip LUT") do `tools/make_placeholder_luts.mjs` sinh tất định: `lut_identity`, `lut_restless` (xám xanh lạnh, đèn trắng gắt), `lut_asleep` (xanh lam đậm, vùng sáng ngả vàng). Filter đọc `lutA`, `lutB`, trộn tuyến tính theo `lutBlend`. Hàm tham chiếu CPU `applyLut(rgb, lut)` và `blendLut(a, b, t)` ở `src/visuals/lut.ts` làm chuẩn để so với kết quả shader.

**FR3. Grain.** Nhiễu một kênh cộng vào màu, trung bình 0, biên độ `grainAmplitude`, đổi theo thời gian với tần số `grainSpeedHz` (tất định theo tick: hạt giống = tick chia nhịp), không phụ thuộc đồng hồ thật.

**FR4. Vignette.** Tối dần từ `vignetteRadius` (tỉ lệ khoảng cách tới tâm, 0..1) ra mép, hệ số tối đa `vignetteStrength`.

**FR5. Chromatic aberration.** Kênh đỏ và xanh lam lệch ngược hướng nhau dọc theo hướng ra khỏi tâm, độ lệch tăng theo khoảng cách tới tâm và đạt `chromaticAberrationPx` ở mép; tại tâm bằng 0.

**FR6. Bloom.** Lấy phần sáng hơn `bloomThreshold`, làm mờ với `bloomRadiusPx`, cộng lại với `bloomStrength`. Spike T1 cho thấy Phaser không có filter bloom trọn gói, nên viết một filter một lượt tự viết (lấy mẫu quanh điểm ảnh, xem validation > Spike).

**FR7. Chuỗi hậu kỳ và phạm vi.** Gắn trên camera của thế giới (`MainScene`) bằng `camera.filters.external`, theo thứ tự: bloom → LUT → chromatic aberration → vignette → grain (grain sau cùng để không bị LUT/bloom làm mất). Scene `LetterboxScene` (F1b) và UI nằm trên camera khác, không có filter, nên không bị ảnh hưởng (architecture §3: "Letterbox và UI không bị LUT hay grain tác động"). `PostFx` (`src/visuals/post_fx.ts`) nhận cờ và `lutBlend` mỗi frame, bật tắt từng filter; tắt hết thì không còn filter nào trên camera.

**FR8. Cách F6 sẽ dùng.** `PostFx.setLutBlend(t)` là cổng duy nhất để đổi tông (F6 gọi, truy vấn trực tiếp, ADR 009); chưa có `ZoneStateMachine`, nên để thử, tham số URL `?lut=0..1` đặt `lutBlend` khi khởi động. Không thêm sự kiện toàn cục.

## Business Rules
- **BR1.** Mọi số hậu kỳ nằm trong `data/visuals/`; không hằng số gameplay trong `src/visuals/` (ESLint như F2a).
- **BR2.** Hậu kỳ không đổi mô phỏng: bật hay tắt không làm đổi vị trí Lam, camera, trạng thái.
- **BR3.** Tắt một cờ thì filter tương ứng không tồn tại trên camera (không chỉ đặt độ mạnh 0), để máy yếu không tốn GPU.
- **BR4.** `lutBlend` luôn được kẹp trong [0, 1].
- **BR5.** Grain tất định theo tick; không dùng `Math.random`.
- **BR6.** `validatePostFxTuning()` báo lỗi nêu tên trường khi: `lutBlend` ∉ [0, 1]; `grainAmplitude` ∉ [0, 1]; `grainSpeedHz` ≤ 0; `vignetteStrength` ∉ [0, 1]; `vignetteRadius` ∉ (0, 1]; `chromaticAberrationPx` < 0; `bloomThreshold` ∉ [0, 1]; `bloomStrength` < 0; `bloomRadiusPx` ≤ 0; `lutA`/`lutB` không có trong manifest.

## Permissions
Không áp dụng.

## Integrations
`MainScene` (F2a), `Settings` (cờ), manifest sprite/LUT (F2a mở rộng cho LUT). F6 gọi `PostFx.setLutBlend`.

## Non Functional Requirements
- **NFR1.** Test tự động F2b dưới 60 giây.
- **NFR2.** Build dưới 3 MB gzip kể cả LUT (mỗi LUT 256×16 rất nhỏ).
- **NFR3.** Toàn bộ hậu kỳ bật không kéo FPS xuống dưới mức NFR3 của F2a trên iPhone mục tiêu hơn 15%; vượt thì hạ chất lượng bloom trước (kiểm tay TC-30).

## Acceptance Criteria
- **AC1.** Cờ (FR1, FR7, BR3): tắt cả năm cờ thì camera không có filter và ảnh chụp giống ảnh không hậu kỳ (sai khác trung bình ≤ 1/255); tắt từng cờ thì chỉ filter đó biến mất.
- **AC2.** LUT (FR2, BR4): LUT định danh không đổi màu (±2/255); `blendLut` tại t = 0 bằng LUT A, t = 1 bằng LUT B, t = 0,5 là trung bình; `lutBlend` ngoài [0,1] bị kẹp; kết quả shader trên ảnh chụp khớp hàm CPU (±3/255) ở ba giá trị t.
- **AC3.** Grain (FR3, BR5): trung bình sai khác so với ảnh gốc ≈ 0 (≤ 1/255); độ lệch chuẩn trong ±20% `grainAmplitude`; cùng tick cùng ảnh, khác tick khác ảnh; `grainAmplitude = 0` không đổi gì.
- **AC4.** Vignette (FR4): điểm giữa không đổi; góc tối hơn điểm giữa đúng `vignetteStrength` (±5%) trên nền phẳng; bán kính đổi vị trí bắt đầu tối.
- **AC5.** Chromatic aberration (FR5): tại tâm lệch 0; ở mép lệch `chromaticAberrationPx` (±0,5 px) giữa kênh đỏ và lam trên một đường kẻ trắng thẳng đứng.
- **AC6.** Bloom (FR6): quanh nguồn sáng trên nền tối, điểm ảnh gần nguồn sáng hơn bản không bloom; vùng tối xa nguồn không đổi; `bloomStrength = 0` không đổi gì.
- **AC7.** Phạm vi và tích hợp (FR7, BR2, NFR2): hai thanh letterbox vẫn đen thuần `#000` và giao diện không bị grain/LUT khi hậu kỳ bật; vị trí Lam/camera không đổi khi bật hay tắt; test F0W, F1a, F1b, F2a vẫn xanh; build dưới 3 MB.

## Out Of Scope
- Nội suy palette theo `ZoneStateMachine` (F6); chỉ cung cấp `setLutBlend`.
- LUT theo từng khu 2–6, LUT thật vẽ bằng công cụ chỉnh màu; chỉ ba LUT placeholder.
- Depth of field (đã làm bằng blur theo lớp ở F2a), god rays, phản chiếu nước.
- Màn hình tùy chọn (F9); chỉ cờ và tham số URL.
- Bloom HDR thật; chỉ "bloom giả" theo ngưỡng (Q3).

## Câu hỏi chờ duyệt (đều có mặc định)

**Q1. Spike khả thi.** *Mặc định:* T1 xác nhận trước khi viết gì thêm: Phaser 4.3.0 có cho viết filter shader tùy chỉnh (LUT, grain, CA) gắn vào `camera.filters.external` không, hoặc tổ hợp filter có sẵn (ColorMatrix, GradientMap, Vignette, Threshold, Blur, Blend) đủ dùng không. Nếu không có đường tự viết filter: đường lui là một lớp phủ `Shader` toàn màn hình đọc `RenderTexture` của thế giới; nếu cũng không: dừng, viết ADR mới, không tự đổi.

**Q2. Số liệu khởi đầu.** *Mặc định:* `lutBlend` 0; `grainAmplitude` 0.04, `grainSpeedHz` 24; `vignetteStrength` 0.45, `vignetteRadius` 0.55; `chromaticAberrationPx` 3; `bloomThreshold` 0.75, `bloomStrength` 0.5, `bloomRadiusPx` 12.

**Q3. Bloom giả.** *Mặc định:* ngưỡng + blur + cộng (không HDR). Phương án khác: bật HDR trong WebGL (không ổn trên iOS, loại).

**Q4. Định dạng LUT.** *Mặc định:* dải 256×16 (16 lát), sinh tất định bằng công cụ, commit PNG qua Git LFS. Phương án khác: LUT 3D (WebGL2 `TEXTURE_3D`), phức tạp và kém hỗ trợ.

**Q5. Cách thử palette trước F6.** *Mặc định:* `?lut=0..1` trên URL. Không gán phím debug (luật ADR 004: không đọc phím ngoài `src/core/input/`).

**Q6. Thứ tự chuỗi.** *Mặc định:* bloom → LUT → CA → vignette → grain như FR7; đổi thứ tự là tinh chỉnh bằng kiểm tay, không đổi spec.
