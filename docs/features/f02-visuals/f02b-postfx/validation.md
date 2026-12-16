# F2b — Validation

- Trạng thái: **Đã duyệt**; T1 xong (TC-30 đạt); các ca còn lại chưa chạy.
- Spec: [spec.md](spec.md). Tasks: [tasks.md](tasks.md).
- Cột "Loại": **Tự động** = Vitest hoặc Playwright; **Kiểm tay** = người chạy theo bước và ghi kết quả. Ca kiểm tay không được coi là đạt khi chưa chạy.
- Mã ca: `F2B-TC-NN`; tên test chứa mã. Ca so điểm ảnh dùng cảnh nền phẳng/đơn giản dựng cho test và dung sai ghi trong cột kết quả.

## Ca kiểm thử

| Mã | AC / BR | Điều kiện / input | Kết quả mong đợi | Loại | Task |
| --- | --- | --- | --- | --- | --- |
| F2B-TC-01 | AC1, BR3 | `?fx=-lut,-grain,-vignette,-chromaticAberration,-bloom` | Camera không còn filter; ảnh chụp giống ảnh gốc (trung bình ≤ 1/255) | Tự động | T3 |
| F2B-TC-02 | AC1 | Tắt từng cờ một | Chỉ filter đó biến mất, bốn cái kia còn | Tự động | T3 |
| F2B-TC-03 | AC3, BR5 | Nền xám phẳng, grain bật, hai tick cố định | Trung bình lệch ≤ 1/255; độ lệch chuẩn trong ±20% `grainAmplitude`; cùng tick cùng ảnh; khác tick khác ảnh | Tự động | T4 |
| F2B-TC-04 | AC3 | `grainAmplitude = 0` | Ảnh không đổi | Tự động | T4 |
| F2B-TC-05 | AC4 | Nền trắng phẳng, vignette bật | Tâm không đổi; góc tối hơn tâm đúng `vignetteStrength` (±5%); đổi `vignetteRadius` đổi chỗ bắt đầu tối | Tự động | T4 |
| F2B-TC-06 | AC5 | Đường kẻ trắng thẳng đứng gần mép, CA bật | Kênh đỏ và lam lệch nhau `chromaticAberrationPx` (±0,5 px) | Tự động | T4 |
| F2B-TC-07 | AC5 (biên) | Đường kẻ ở giữa màn hình | Lệch 0 | Tự động | T4 |
| F2B-TC-08 | BR6 | Nạp `postfx_tuning.json` thật | Hợp lệ | Tự động | T2 |
| F2B-TC-09 | BR6 (ca sai) | Mỗi lần một lỗi: `lutBlend` 1,2; `grainAmplitude` âm; `grainSpeedHz` 0; `vignetteRadius` 0; `chromaticAberrationPx` âm; `bloomRadiusPx` 0; `lutA` không có trong manifest | Báo lỗi nêu đúng tên trường | Tự động | T2 |
| F2B-TC-10 | AC2 | `applyLut` với LUT định danh trên lưới màu | Không đổi (±2/255) | Tự động | T2 |
| F2B-TC-11 | AC2, BR4 | `blendLut(A, B, t)` t = −1, 0, 0.5, 1, 2; chạy công cụ LUT hai lần | t kẹp [0,1]; 0 = A, 1 = B, 0.5 = trung bình; hai lần sinh cùng byte | Tự động | T2 |
| F2B-TC-12 | AC2 | Ảnh chụp với `lutBlend` 0 | Khớp `applyLut(·, lutA)` (±3/255) | Tự động | T3 |
| F2B-TC-13 | AC2 | `lutBlend` 1 | Khớp `applyLut(·, lutB)` (±3/255) | Tự động | T3 |
| F2B-TC-14 | AC2 | `lutBlend` 0.5; và `?lut=` ngoài [0,1] | Khớp trung bình hai LUT; giá trị ngoài bị kẹp | Tự động | T3 |
| F2B-TC-15 | AC6 | Nguồn sáng nhỏ trên nền tối, bloom bật so với tắt | Điểm ảnh gần nguồn sáng hơn bản tắt; điểm xa nguồn không đổi | Tự động | T5 |
| F2B-TC-16 | AC6 | `bloomStrength = 0` | Ảnh không đổi | Tự động | T5 |
| F2B-TC-17 | AC7 | Bật hết, letterbox 21:9 đã ra đủ | Thanh đen là `#000` thuần ở mọi điểm; không có grain trong thanh | Tự động | T6 |
| F2B-TC-18 | AC7, BR2 | Lam chạy cùng một chuỗi input, bật rồi tắt hết hậu kỳ | Vị trí Lam và camera giống hệt | Tự động | T6 |
| F2B-TC-19 | AC7 | Chạy toàn bộ test F0W, F1a, F1b, F2a; build | Xanh; gzip dưới 3 MB | Tự động | T6 |
| F2B-TC-30 | Spike (T1) | Filter tùy chỉnh tối thiểu trên `camera.filters.external` | Ghi lại chạy được hay không, cách đăng ký | Tự động | T1 |
| F2B-TC-31 | NFR3 | **Kiểm tay** trên iPhone 17.5 và máy tính: mở Pages, thử `?lut=0`, `?lut=0.5`, `?lut=1`, rồi tắt từng hiệu ứng bằng `?fx=` | Tông màu có hợp "xám lạnh ↔ xanh ấm" không; grain/CA có quá tay không; FPS; số nào cần chỉnh | Kiểm tay | T6 |

## Spike (T1)
Chạy 2026-12-15 trong Chromium headless (WebGL phần mềm): **đạt** (F2B-TC-30). Scene `src/scenes/postfx_spike_scene.ts`, mở bằng `/?scene=postfx_spike`.
- **Filter tùy chỉnh chạy được, không cần sửa Phaser.** Công thức: lớp con của `Phaser.Filters.Controller` (gọi `super(camera, 'TênNode')`) cộng một render node là lớp con của `Phaser.Renderer.WebGL.RenderNodes.BaseFilterShader` (`super(tên, manager, undefined, mãGLSL)`), đăng ký bằng `renderer.renderNodes.addNodeConstructor(tên, lớp)` (hoặc `renderNodes` trong config game); gắn `camera.filters.external.add(controller)`; gỡ bằng `.clear()`. Mã GLSL bắt đầu bằng `#pragma phaserTemplate(shaderName)`, dùng `uMainSampler` và `varying vec2 outTexCoord`. Tham số truyền qua `setupUniforms(controller)`; texture thứ hai qua `setupTextures(controller, textures)` (gán `textures[1]`), rồi đặt uniform sampler = 1. Khi lớp TypeScript ghi đè hai phương thức này cần từ khóa `override`.
- **LUT làm texture thứ hai chạy đúng**: LUT định danh trả lại màu gốc (±6/255), LUT đảo đỏ ↔ lam đổi đúng hai kênh. Lưu ý: texture tạo bằng `textures.createCanvas` bị **lật dọc** trong filter, nên shader đang dùng `v = 1 − v`. Với LUT nạp từ file PNG bằng loader, T3 phải đo lại cờ lật (ca F2B-TC-12) trước khi chốt.
- **Filter có sẵn dùng được:** `camera.filters.external.addVignette(x, y, bán_kính, độ_mạnh)` làm góc tối, tâm giữ nguyên. Vignette có sẵn tính khoảng cách theo tọa độ uv chưa chỉnh tỉ lệ khung, nên vùng "giữ nguyên" nhỏ hơn bán kính danh nghĩa (ghi chú cho T4).
- **Bloom:** Phaser không có filter bloom trọn gói (có Glow, Threshold, Blur, Blend nhưng ghép lại cần nhiều lượt). Bloom giả một lượt tự viết (cộng phần sáng hơn ngưỡng của 25 mẫu quanh điểm ảnh, trọng số giảm theo khoảng cách) chạy được: ô đen sát nguồn sáng sáng thêm, vùng tối xa không đổi. Chất lượng và giá thành (25 lần lấy mẫu mỗi điểm ảnh) sẽ đo ở T5 và TC-31.
- **Chưa kiểm trên iPhone 17.5** (kiểm tay): mở `…/?scene=postfx_spike` sau khi merge; chưa có nút đổi chế độ trên trang nên mốc kiểm này chỉ làm được khi T6 đưa các hiệu ứng vào cảnh chính.

## Kết quả kiểm tay
Chưa chạy.

## T3 (2026-12-15)
- Đạt: F2B-TC-01, 02 (logic cờ và thứ tự chuỗi FR7 trên filter giả; `tests/unit/visuals/post_fx_flags.test.ts`), 12, 13, 14 (`tests/e2e/postfx_lut.test.ts`, nền phẳng của `?room=plain&postfx=1`, sai khác ≤ 3/255 so với `applyLut`/`blendLut`). Đột biến "bỏ `uBlend` khỏi shader" bị ca TC-12/13/14 bắt.
- **LUT nạp từ file PNG cũng bị lật dọc trong filter** (như texture canvas ở spike): shader dùng `v = 1 − v`. Hai LUT chạy ở texture unit 1 và 2 đều đúng.
- Shader LUT trộn hai LUT ngay trong một lượt (`mix(grade(A), grade(B), uBlend)`), nên `setLutBlend` chỉ đổi một uniform.
- TC-02 "tắt từng cờ" kiểm đủ năm cờ trên filter giả; bốn filter còn lại (grain, vignette, CA, bloom) mới thật ở T4–T5, lúc đó ca e2e đo lại trên camera thật.
- Phạm vi gắn: `MainScene` gắn `PostFx` ở phòng chính; phòng `?room=plain` chỉ gắn khi có `?postfx=1` (giữ test di chuyển/camera nhẹ trên WebGL phần mềm).

## T4 (2026-12-16)
- Đạt: F2B-TC-03, 04, 05, 06, 07 (`tests/e2e/postfx_basic.test.ts`, cảnh thử `?scene=postfx_test` với nền phẳng và đường kẻ trắng; bật từng filter thật qua `PostFx`). Ba đột biến cùng lúc (grain bỏ tick, CA bỏ hệ số ×2, vignette bắt đầu tối từ tâm) làm cả ba ca đỏ.
- Grain: nhiễu một kênh cộng vào cả ba kênh, phân bố đều có độ lệch chuẩn 1 nhân `grainAmplitude`; hạt giống = `floor(tick × grainSpeedHz / 60) mod 4096`, nên cùng tick cùng ảnh trên cùng GPU (hàm băm `sin` có thể khác giữa GPU, chỉ ảnh hưởng hình hạt, không ảnh hưởng mô phỏng).
- Vignette tự viết thay filter có sẵn (đã ghi chú ở spike): khoảng cách chuẩn hóa 0 ở tâm, 1 ở góc, `smoothstep(vignetteRadius, 1, d)`, nên góc tối đúng `vignetteStrength`.
- Chromatic aberration: đỏ lấy mẫu `+off/2`, lam `−off/2`, `off = (uv − 0,5) × 2 × px`; chênh lệch trọng tâm đỏ–lam đo được khớp `px × hệ số vị trí` (±0,5 px).
- Hệ quả cho test cũ: khi mọi hậu kỳ bật mặc định, ca F2A-TC-21/22 (đo ánh sáng) và ca LUT bị vignette/grain làm lệch, nên các ca này tắt hậu kỳ không liên quan qua `?fx=`.

## T5 (2026-12-16)
- Đạt: F2B-TC-15, 16 (`tests/e2e/postfx_bloom.test.ts`, nguồn sáng 10×10 trắng trên nền đen của `?scene=postfx_test`): ô đen sát nguồn sáng sáng thêm hơn 10/255 khi bật bloom, ô xa nguồn không đổi, `bloomStrength = 0` không đổi gì. Đột biến "ép độ mạnh về 0 trong shader" làm ca đỏ.
- Bloom là filter một lượt tự viết (25 mẫu, trọng số `1/(1 + i² + j²)`, trải tới `bloomRadiusPx` mỗi hướng), đứng đầu chuỗi (FR7) nên LUT chỉnh màu cả phần sáng tỏa ra.
- Giá thành: 25 lần lấy mẫu mỗi điểm ảnh; chưa đo FPS trên iPhone (kiểm tay F2B-TC-31). Nếu chậm, giảm số mẫu hoặc tắt bằng `?fx=-bloom`.
- Hậu kỳ mặc định bật nên bloom cũng làm sáng đèn lồng/đèn ga ở phòng chính; các ca đo ánh sáng F2a đã tắt hậu kỳ qua `?fx=`.

## T6 (2026-12-16)
- Đạt: F2B-TC-17 (`tests/e2e/postfx_scope.test.ts`: bật đủ năm filter, letterbox 21:9 ra đủ, 64×64 điểm ảnh trong thanh đều là 0,0,0; đột biến đổi màu thanh sang `#010101` làm ca đỏ), F2B-TC-18, F2B-TC-19.
- F2B-TC-18: e2e so vị trí Lam và zoom camera giữa bật đủ và tắt hết hậu kỳ (≤ 0,5 px, zoom ≤ 0,01); thêm `tests/unit/visuals/post_fx_isolation.test.ts` chứng minh cấu trúc: `core`, `player`, `camera`, `companion`, `data_types`, `autoload` không import `visuals/`, và `visuals/` không import mô phỏng. **Giới hạn:** vị trí lò xo camera (`rig.x/y`) không so được giữa hai lần chạy, vì trên WebGL phần mềm mô phỏng chạy chậm và camera còn dao động khi đo; cách ly cấu trúc thay thế phần đó.
- F2B-TC-19: 253 test Vitest, 24 ca Playwright (F0W, F1a, F1b, F2a, F2b) xanh; `npm run build` ra gzip tổng khoảng 0,5 MB (< 3 MB).
- Ảnh chụp: `test-results/f2b-cinema.png`, `f2b-clearing-on.png`, `f2b-clearing-off.png` (không commit, theo AGENTS.md).
- **F2B-TC-31 (kiểm tay) chưa chạy.** Bước làm: sau khi merge và Pages đăng bản mới, mở `https://thienle0911.github.io/sleepDeliver/?lut=0`, rồi `?lut=0.5`, `?lut=1` trên iPhone iOS 17.5 và máy tính; sau đó thử tắt từng hiệu ứng: `?fx=-bloom`, `?fx=-grain`, `?fx=-vignette`, `?fx=-chromaticAberration`, `?fx=-lut`. Ghi lại: tông màu có hợp "xám lạnh ↔ xanh ấm" không; grain và chromatic aberration có quá tay không; FPS; số nào trong `data/visuals/postfx_tuning.json` cần chỉnh.
