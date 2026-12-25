# Spec F16 — Tự giảm hiệu ứng khi máy chậm

- Trạng thái: **Đã duyệt** (người dùng duyệt spec F16 và ủy quyền duyệt tasks). Nguồn: F9 spec (Settings, menu hiệu ứng), F14 spec (hiệu ứng áp dụng tức thì; "Ngoài phạm vi: tự phát hiện máy yếu và tắt hiệu ứng"), F2a/F2b (8 hiệu ứng hình), ADR 006 (thông số trong `data/`). Mục tiêu nền tảng: chơi mượt trên iPhone iOS 17.5 (business_overview). Không thêm cơ chế gameplay, không đụng GDD; không cần ADR mới, không thêm sự kiện EventBus (ADR 009).

## Bối cảnh (Discovery)

- 8 cờ hiệu ứng (`EFFECT_NAMES`); người chơi tắt/bật tay trong menu (F9) và F14 cho đổi **tức thì** qua `MainScene.applyEffectFlags()` (Settings + `?fx=` → `visuals.setFlags` + `postFx.setEnabled`). Chưa có gì tự đo độ mượt.
- Mô phỏng chạy tick cố định 60 Hz, tách khỏi vẽ; khi vẽ chậm, `PauseController` giới hạn số bước mỗi khung nên **game chạy chậm lại** (không lệch logic, nhưng mất mượt). Máy yếu cần giảm tải vẽ, không phải giảm mô phỏng.
- Phần mềm render trong CI (Chromium không GPU) rất chậm (~2–7 tick/s ở phòng nghệ thuật). Nếu cơ chế tự giảm bật mặc định, nó **sẽ kích hoạt trong các e2e phòng nghệ thuật** và làm lệch ca kiểm tra hiệu ứng. Phải có công tắc tắt cho test (Q7).
- Chưa có số đo thật trên iPhone: ngưỡng và thứ tự giảm dưới đây là **giá trị khởi đầu**, chỉnh bằng dữ liệu sau khi chơi thử (F16-TC-30).

## Quyết định thiết kế

- **Q1. Đo theo thời gian khung vẽ thật**, không theo tick mô phỏng: hiệu hai lần `time` liên tiếp của `update` (ms). *Phát hiện khi làm:* `delta` Phaser đưa vào `update` bị làm mượt về ~16,7 ms kể cả khi vẽ rất chậm (đo ở phòng nghệ thuật render phần mềm: median = max = 16,7), nên không dùng được; hiệu `time` mới phản ánh khung thật. Cửa sổ liên tiếp `windowS` (không chồng); so **trung bình** với `slowFrameMs`. Khung dài bất thường (`> ignoreFrameMs` = 1000 ms: tab ẩn, dựng texture mờ lần đầu, đổi phòng) bị bỏ, không tính.
- **Q2. Chỉ giảm, không tự tăng lại** trong một phiên (tránh nhấp nháy bật/tắt). Mỗi lần vượt ngưỡng tắt **một** hiệu ứng theo danh sách thứ tự trong dữ liệu, rồi nghỉ `cooldownS` để đo lại trước bước tiếp. Danh sách hết thì dừng.
- **Q3. Danh sách tắt theo thứ tự** (khởi đầu, `data/visuals/auto_quality.json`): `bloom`, `lighting`, `chromaticAberration`, `grain`, `vignette`. **`lut` (tông màu), `rain` (mưa), `parallaxBlur` không nằm trong danh sách** vì là bản sắc hình ảnh của Ga Tàu Mưa và (với làm mờ nền) chi phí mỗi khung gần bằng không do đã dựng sẵn texture. Thứ tự là phỏng đoán về độ nặng, cần kiểm trên iPhone.
- **Q4. Lớp riêng, không ghi đè lựa chọn của người chơi.** Cờ hiệu lực = `resolveEffectFlags(Settings, ?fx=)` rồi trừ các hiệu ứng `autoOff`. Người chơi tắt tay thì vẫn tắt; bật tay thì bật (xem Q6). `?fx=` vẫn thắng: hiệu ứng có tên trong `?fx=` (cả `+` lẫn `-`) không bao giờ bị tự tắt.
- **Q5. Lưu `autoOff` trong Settings** để lần sau vào game không phải chịu giật rồi mới giảm lại. Bỏ chọn "Tự giảm hiệu ứng" thì xóa `autoOff` (khôi phục đầy đủ); đó cũng là cách đặt lại.
- **Q6. Người chơi bật lại một hiệu ứng đang bị tự tắt** (tích ô trong menu) thì hiệu ứng đó thoát khỏi `autoOff` và được **ghim** trong phiên: bộ đo không tự tắt nó lần nữa (đến khi tải lại trang). Người chơi biết rõ hơn máy.
- **Q7. Công tắc:** ô "Tự giảm hiệu ứng khi máy chậm" trong menu (`Settings.autoEffects`, mặc định **bật**); URL `?autofx=0` tắt hẳn bộ đo (cho test và nhà phát triển). Các e2e phòng nghệ thuật hiện có thêm `autofx=0` (xem Blast radius).
- **Q8. Báo cho người chơi:** khi có hiệu ứng bị tự tắt, menu hiện dòng "Đã tự tắt vì máy chậm: <tên…>". Không hiện thông báo giữa lúc chơi (không làm gián đoạn).
- **Q9. Thời gian ân hạn** `graceS` sau khi vào phòng hoặc tiếp tục từ tạm dừng: bộ đo chưa tính (dựng hình, đổi phòng, bake texture gây khung dài tạm thời). Khi tạm dừng không đo.

## Yêu cầu

- **FR1. Dữ liệu.** `data/visuals/auto_quality.json`: `slowFrameMs`, `windowS`, `cooldownS`, `graceS`, `ignoreFrameMs`, `order` (mảng tên hiệu ứng). Loader `loadAutoQuality` + `validate()` (số > 0, `order` chỉ chứa tên có trong `EFFECT_NAMES`, không trùng).
- **FR2. `FrameMonitor`** (logic thuần, `src/visuals/frame_monitor.ts`): `push(frameMs, nowS)`, `reset(nowS)` (vào ân hạn), trả `EffectName | null` là hiệu ứng nên tắt kế tiếp (đã bỏ qua tên trong `skip`) khi cửa sổ đã đầy `windowS`, trung bình `> slowFrameMs`, không trong ân hạn/nghỉ. Đếm bằng thời gian nhận vào (không đồng hồ thật), nên Vitest tất định.
- **FR3. `withoutEffects(flags, off)`** (hàm thuần ở `src/visuals/effect_flags.ts`): trả bản sao cờ với các hiệu ứng trong `off` đặt `false`.
- **FR4. Settings.** `autoEffects: boolean` (mặc định `true`) và `autoOff: string[]` (lọc tên lạ khi nạp, mặc định rỗng); nạp chịu được JSON hỏng như các trường khác.
- **FR5. Nối `MainScene`.** Mỗi khung `update` đẩy delta vào monitor (không khi tạm dừng, không khi `?autofx=0` hoặc `autoEffects` tắt); khi monitor báo tên thì thêm vào `autoOff`, lưu Settings, gọi `applyEffectFlags()` (F14, gồm `withoutEffects`). Đổi phòng đặt lại monitor (ân hạn); `autoOff` giữ nguyên qua phòng. `?fx=` loại tên khỏi tập được phép tắt.
- **FR6. Menu.** Thêm ô `autoEffects` (nhãn qua `text.csv`) và dòng trạng thái "đã tự tắt: …" khi `autoOff` không rỗng (`PauseMenu`, `pause_menu_model`, CSS tối thiểu). Tích ô hiệu ứng đang trong `autoOff` → FR Q6. Bỏ chọn `autoEffects` → xóa `autoOff` và áp dụng ngay.
- **FR7. Phòng hình khối** (`?plain=1`, không có `RoomVisuals`/`PostFx`): monitor không chạy, không lỗi.
- **FR8. Không phá cái cũ.** Mô phỏng và hành vi hiệu ứng khi `autoEffects` tắt/`autofx=0` giữ nguyên; toàn bộ test hiện có xanh.

## Ngoài phạm vi

Tự tăng lại hiệu ứng khi máy đủ mạnh; đổi độ phân giải hay chất lượng từng hiệu ứng; đo GPU/nhiệt/pin; cấu hình theo mẫu thiết bị; thanh hiển thị FPS cho người chơi; thêm hiệu ứng mới.

## AC

- **AC1.** `auto_quality.json` hợp lệ; `validate()` bắt từng lỗi (số ≤ 0, tên lạ, trùng).
- **AC2.** `FrameMonitor`: khung nhanh không bao giờ kích hoạt; khung chậm kéo dài đủ cửa sổ kích hoạt đúng một tên theo thứ tự; nghỉ `cooldownS` rồi mới bước kế; ân hạn không đo; khung `> ignoreFrameMs` bị bỏ; tên trong `skip` bị bỏ qua; hết danh sách thì ngừng; tất định.
- **AC3.** `withoutEffects` tắt đúng tập; không đổi các cờ khác; `?fx=` thắng (tên có trong URL không nằm trong tập được phép tắt).
- **AC4.** `Settings` nạp/lưu `autoEffects`, `autoOff`; JSON hỏng/sai kiểu dùng mặc định; tên lạ bị bỏ.
- **AC5.** Trong game thật (phòng nghệ thuật, render phần mềm chậm, `autoEffects` bật): sau một thời gian hiệu ứng đầu danh sách tự tắt (`postfx.active()`/`visuals.debug()` đổi), `Settings.autoOff` được lưu, không tải lại trang, không mất tiến trình.
- **AC6.** `?autofx=0` hoặc bỏ chọn ô trong menu: bộ đo không chạy; bỏ chọn khôi phục hiệu ứng đã tự tắt ngay.
- **AC7.** Tích bật lại hiệu ứng đang bị tự tắt: hiệu ứng bật và không bị tự tắt lại trong phiên.
- **AC8.** Menu hiện dòng "đã tự tắt: …" đúng tên khi `autoOff` không rỗng; ẩn khi rỗng.
- **AC9.** Phòng hình khối không lỗi; toàn bộ Vitest/e2e hiện có xanh (các e2e phòng nghệ thuật dùng `autofx=0`); lint `no-magic-numbers` sạch.
- **AC10 (kiểm tay).** Trên iPhone: chơi vài phút ở phòng nặng, ghi lại hiệu ứng nào bị tắt, có mượt hơn không, thứ tự và ngưỡng có hợp lý không; mở lại game thấy vẫn giữ trạng thái đã giảm; bật lại tay hiệu ứng thì giữ.

## Ca kiểm thử (sơ bộ; mã cuối ở `validation.md` sau khi duyệt)

| Mã | AC | Kiểm gì | Loại |
| --- | --- | --- | --- |
| F16-TC-01 | AC1 | `loadAutoQuality` + `validate()` bắt từng lỗi; file dữ liệu thật hợp lệ | Vitest |
| F16-TC-02 | AC2 | `FrameMonitor`: nhanh → không; chậm đủ cửa sổ → đúng tên; nghỉ; ân hạn; khung lạc bị bỏ; `skip`; hết danh sách | Vitest |
| F16-TC-03 | AC3 | `withoutEffects`; tập được phép tắt loại tên trong `?fx=` | Vitest |
| F16-TC-04 | AC4 | `Settings` nạp/lưu/lọc `autoEffects`, `autoOff` | Vitest |
| F16-TC-05 | AC8 | Mô hình menu: ô tự giảm, dòng "đã tự tắt" đúng/ẩn | Vitest |
| F16-TC-06 | AC5 | Phòng nghệ thuật chậm: hiệu ứng đầu danh sách tự tắt, `autoOff` lưu, không tải lại | Playwright |
| F16-TC-07 | AC6, AC7 | `?autofx=0` không tắt; bỏ chọn ô khôi phục; bật lại tay được ghim | Playwright |
| F16-TC-08 | AC9 | Phòng hình khối không lỗi; toàn bộ test cũ xanh; lint sạch | Vitest + Playwright + lint |
| F16-TC-30 | AC10 | Thử trên iPhone | Kiểm tay |

## Blast radius (dự kiến)

Mới: `data/visuals/auto_quality.json`, `src/data_types/auto_quality.ts`, `src/visuals/frame_monitor.ts`, test mới. Sửa: `src/visuals/effect_flags.ts` (+`withoutEffects`), `src/autoload/settings.ts` (+2 trường; mọi nơi dựng `SettingsData` trong test), `src/scenes/main_scene.ts` (`update`, `applyEffectFlags`, đổi phòng), `src/hud/pause_menu(.ts|_model.ts)`, `index.html` (CSS), `localization/text.csv`, `docs/glossary.md`. e2e phòng nghệ thuật cần `autofx=0`: `boot`, `boss`, `lighting_spike`, `postfx_basic`, `postfx_bloom`, `postfx_spike`, `visuals`, cùng `live_effects` và `pause` nếu dùng phòng nghệ thuật; sẽ grep chính xác khi lập tasks.

## Rủi ro và công sức

- Công sức vừa (khoảng 1–1,5 buổi), phần lớn là nối menu/Settings và sửa e2e.
- **Rủi ro chính:** ngưỡng sai khiến bật/tắt quá sớm (tắt hiệu ứng khi máy vẫn ổn) hoặc quá muộn. Giảm rủi ro bằng cửa sổ dài, chỉ giảm từng bước, người chơi bật lại được và ghim, và dữ liệu chỉnh được không cần sửa mã.
- Delta của Phaser bị làm mượt (đã kiểm, xem Q1) nên dùng hiệu `time`.
- Khung dài do dựng texture mờ lần đầu (F14 Q3) đã được `ignoreFrameMs` và ân hạn che, nhưng giá trị cụ thể chỉ biết sau khi đo trên iPhone.
- Mặc định bật có thể làm người dùng CI/e2e ngạc nhiên: có `?autofx=0` và danh sách test rõ ràng.

## Câu hỏi chờ duyệt

**Q1–Q9** như trên. Ba điều cần bạn xác nhận:
(a) Danh sách hiệu ứng được phép tự tắt và thứ tự (Q3): bloom → ánh sáng → lệch màu mép → hạt phim → tối viền; giữ nguyên tông màu, mưa, làm mờ nền xa.
(b) Mặc định **bật** "Tự giảm hiệu ứng" (Q7) và **lưu** `autoOff` giữa các lần chơi (Q5).
(c) Chỉ giảm, không tự tăng lại trong phiên (Q2).
