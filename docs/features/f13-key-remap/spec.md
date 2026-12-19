# Spec F13 — Đổi phím (bàn phím)

- Trạng thái: **Đã duyệt** (người dùng duyệt spec F13 và ủy quyền duyệt tasks, 2026-12-19). Nguồn: ADR 004 ("lưu remap vào file settings"), architecture §3 (`Settings`: "remap input"), F0 spec (ghi "Remap phím trong game" là việc sau), F9 Q4 (ngoài F9). Phụ thuộc: F0, F9 (đã xong). Việc kỹ thuật sau slice, không thêm cơ chế ngoài GDD. Không làm trái ADR nào: ADR 004 đã dự kiến lưu remap trong settings; phần đọc phím vẫn chỉ nằm ở `src/core/input/`.

## Bối cảnh (Discovery)

- `data/input_map.json` khai báo mỗi action có `keys[]` (phím), `buttons[]` (tay cầm), `axes[]`. Mặc định: di chuyển `A/D/W/S` + mũi tên, nhảy `Space`, đánh `J`, đỡ `K`, đèn lồng `L`, tương tác `E`, Bước Sương `U`, gợi ý `H`, tạm dừng `Esc`.
- `ActionInput` giữ `map` readonly; `main_scene.ts` tạo một lần từ JSON. `Settings` (F9, `localStorage`) chưa có chỗ cho phím.
- ESLint cấm đọc phím ngoài `src/core/input/`; menu tạm dừng (`src/hud`) chỉ dùng chuột/chạm. Muốn "bấm một phím để gán" thì phần lắng nghe phím phải nằm trong `src/core/input/`.
- Phím `Esc` vừa là `pause` vừa là cách thường dùng để hủy: khi đang chờ người chơi bấm phím mới, `Esc` phải hủy việc gán chứ không được mở/đóng tạm dừng.
- Nút cảm ứng (iPhone) gọi thẳng action, không đi qua phím, nên đổi phím không ảnh hưởng. Tính năng này hữu ích cho người chơi bàn phím.

## Quyết định thiết kế

- **Q1. Chỉ đổi phím bàn phím.** Không đổi nút tay cầm, không đổi nút cảm ứng (ngoài phạm vi; ghi lại là việc sau).
- **Q2. Mỗi action đổi được có một "phím chính".** Phím chính thay `keys[0]`. Các phím phụ mặc định (mũi tên cho bốn hướng) giữ nguyên, trừ khi một action khác lấy chính phím đó làm phím chính (khi đó phím phụ bị gỡ để không một phím điều khiển hai action).
- **Q3. Xung đột thì hoán đổi.** Gán phím đang là phím chính của action B cho action A thì B nhận phím chính cũ của A. Không bao giờ có action không còn phím.
- **Q4. Action đổi được:** `move_left`, `move_right`, `move_up`, `move_down`, `jump`, `attack`, `guard`, `lantern`, `interact`, `dash`. **Cố định:** `pause` (Esc) và `hint` (chưa dùng trong slice).
- **Q5. Phím bị cấm gán** (dữ liệu, không viết cứng): `Escape`, `Tab`, `F1`–`F12`, `AltLeft/Right`, `ControlLeft/Right`, `MetaLeft/Right`, `ContextMenu` (trình duyệt hoặc hệ điều hành chiếm).
- **Q6. Áp dụng tức thì**, không cần tải lại (khác hiệu ứng hình): `ActionInput` nhận bản đồ mới ngay.
- **Q7. Không thêm ADR, không thêm sự kiện EventBus.**

## Yêu cầu

- **FR1. Dữ liệu.** `data/input/remap_tuning.json` (`RemapTuning`): `remappable` (danh sách action đổi được, đúng Q4) và `reservedKeys` (Q5). Kiểu và `validate()` ở `src/data_types/remap_tuning.ts`: action lạ hoặc trùng, `pause`/`hint` có trong `remappable`, mã phím rỗng bị bắt, có tên trường trong lỗi.
- **FR2. Hàm thuần `applyKeyBindings(map, overrides, tuning)`** ở `src/core/input/key_bindings.ts`: trả `InputMapData` mới (không sửa bản gốc) theo Q2. `overrides` là `Partial<Record<Action, string>>`. Bỏ qua mục không hợp lệ (action không đổi được, phím cấm, trùng phím chính giữa hai action: giữ mục đầu theo thứ tự `ACTIONS`).
- **FR3. `rebind(overrides, action, code, tuning)`** (hàm thuần cùng file): trả `overrides` mới sau khi gán `code` cho `action` theo Q3 (hoán đổi); từ chối (trả `null`) phím cấm hoặc action không đổi được; gán lại đúng phím hiện tại là không đổi.
- **FR4. Lưu trong `Settings`.** `SettingsData.keyBindings: Partial<Record<Action, string>>`, mặc định rỗng. `Settings.load()` chịu JSON hỏng: bỏ action lạ, giá trị không phải chuỗi, phím cấm, và mục trùng phím chính (giữ mục hợp lệ đầu tiên). Ghi cùng khóa `sleepdeliver.settings`, tương thích ngược (thiếu trường thì rỗng).
- **FR5. `ActionInput.setMap(map)`** thay bản đồ đang dùng ngay, giữ nguyên các phím đang giữ. `MainScene` dựng `ActionInput` từ `applyKeyBindings(input_map, settings.keyBindings)`.
- **FR6. Bắt phím (`KeyCapture`, `src/core/input/key_capture.ts`).** `begin(onResult)`: lắng nghe **một** phím tiếp theo ở pha bắt (capture) của `window`, `preventDefault()` và `stopImmediatePropagation()` để game không nhận phím đó; `Escape` trả `cancelled`; phím cấm trả `rejected` (vẫn chờ tiếp hoặc kết thúc, xem AC); phím hợp lệ trả `code`. Luôn gỡ người nghe sau khi xong hoặc khi `cancel()`; `isActive` đúng.
- **FR7. Tên phím hiển thị.** `keyLabel(code)` trong `src/core/input/key_label.ts`: `KeyJ` → `J`, `Digit1` → `1`, `Space` → `Space`, `ArrowLeft` → `←`, `ArrowUp` → `↑`, `ArrowRight` → `→`, `ArrowDown` → `↓`, `Numpad5` → `Num 5`, các mã khác giữ nguyên.
- **FR8. Menu tạm dừng (F9).** Thêm mục **Phím điều khiển** dưới "Hiệu ứng hình": mỗi action đổi được một hàng (nhãn + nút hiện `keyLabel` phím chính). Bấm nút → nút hiện "Bấm một phím…" và bắt phím (FR6). Có nút **Đặt lại phím mặc định**. Thay đổi lưu ngay và áp dụng tức thì (Q6). Mọi chữ qua `localization/text.csv` (`ui.pause.keys.*`). Ghi chú ngắn: "Chỉ dùng với bàn phím; Esc để hủy."
- **FR9. Phím `pause` và tạm dừng.** Khi đang bắt phím, `Esc` chỉ hủy việc gán, **không** đóng menu hay chuyển tạm dừng (do FR6 chặn phím trước khi tới `ActionInput`).
- **FR10. Không phá cái cũ.** Không có tùy chỉnh thì `input_map.json` giữ y nguyên hành vi; toàn bộ test và e2e dùng phím mặc định vẫn xanh.

## Ngoài phạm vi

Đổi nút tay cầm, nút cảm ứng, đổi phím `pause`/`hint`, nhiều phím cho một action, lưu bộ phím theo hồ sơ, hiển thị icon nút theo thiết bị.

## AC

- **AC1.** `remap_tuning.json` hợp lệ; `validate()` bắt đúng từng lỗi ở FR1.
- **AC2.** `applyKeyBindings`: không override → bản đồ giống gốc; override đổi phím chính; phím phụ mũi tên bị gỡ khi action khác dùng làm phím chính; không sửa đối tượng gốc; mục không hợp lệ bị bỏ qua.
- **AC3.** `rebind`: hoán đổi khi xung đột (không action nào mất phím); từ chối phím cấm và action cố định; gán lại phím hiện tại không đổi.
- **AC4.** `Settings` lưu và nạp lại `keyBindings`; JSON hỏng, action lạ, phím cấm, trùng phím đều bị lọc mà không văng lỗi; bản save cũ (không có trường) nạp được.
- **AC5.** `ActionInput.setMap` có hiệu lực ngay: phím cũ không còn kích hoạt action, phím mới kích hoạt; phím đang giữ không bị kẹt.
- **AC6.** `KeyCapture`: bắt đúng một phím rồi gỡ người nghe; `Escape` hủy; phím cấm không được nhận; phím bắt được **không** tới `ActionInput`.
- **AC7.** `keyLabel` đúng các ca ở FR7.
- **AC8.** Trong game thật: mở menu, đổi phím Đánh sang `N`, đóng menu, bấm `N` thì Lam vung đòn, bấm `J` thì không; tải lại trang vẫn giữ; "Đặt lại phím mặc định" trả `J`.
- **AC9.** Khi đang bắt phím, bấm `Esc` hủy mà menu vẫn mở và game vẫn tạm dừng.
- **AC10 (kiểm tay).** Trên máy tính: đổi một vài phím rồi chơi vài phút; hoán đổi hai phím hoạt động; nhãn trong menu khớp. Trên iPhone: menu hiển thị bình thường, nút cảm ứng không bị ảnh hưởng.

## Ca kiểm thử (sơ bộ; mã cuối ở `validation.md` sau khi duyệt)

| Mã | AC | Kiểm gì | Loại |
| --- | --- | --- | --- |
| F13-TC-01 | AC1 | `validate()` bắt từng lỗi; file thật hợp lệ | Vitest |
| F13-TC-02 | AC2 | `applyKeyBindings` các ca ở AC2 | Vitest |
| F13-TC-03 | AC3 | `rebind`: hoán đổi, từ chối, không đổi | Vitest |
| F13-TC-04 | AC4 | `Settings` lưu/nạp, lọc dữ liệu xấu, tương thích ngược | Vitest |
| F13-TC-05 | AC5 | `ActionInput.setMap` hiệu lực ngay, không kẹt phím | Vitest |
| F13-TC-06 | AC6 | `KeyCapture`: một phím, Esc hủy, phím cấm, gỡ người nghe, chặn lan tới input | Vitest (jsdom hoặc `EventTarget` giả) |
| F13-TC-07 | AC7 | `keyLabel` | Vitest |
| F13-TC-08 | AC8, AC9 | Đổi Đánh sang `N` trong menu thật, lưu qua tải lại, đặt lại; Esc khi bắt phím chỉ hủy | Playwright |
| F13-TC-30 | AC10 | Chơi thử bàn phím và iPhone | Kiểm tay |

## Rủi ro và công sức

- Công sức vừa (khoảng 1 buổi). Phần khó nhất là chặn phím bắt được lan tới `ActionInput` và `Esc` không mở/đóng tạm dừng; đã có hai ca (AC6, AC9) khóa.
- Người chơi iPhone không hưởng lợi; menu có thêm mục nhưng dài hơn một chút trên màn nhỏ (kiểm ở F13-TC-30).
- Bố cục bàn phím không phải QWERTY: dùng `event.code` (vị trí vật lý) như hiện nay, nên nhãn có thể khác ký tự trên keycap. Chấp nhận ở slice; ghi lại là việc sau.

## Câu hỏi chờ duyệt

**Q1–Q7** như trên. *Mặc định:* đồng ý; đặc biệt hai điều cần bạn xác nhận là (a) hoán đổi khi xung đột thay vì cảnh báo, (b) chỉ đổi phím bàn phím (không tay cầm).
