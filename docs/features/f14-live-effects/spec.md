# Spec F14 — Hiệu ứng hình áp dụng tức thì

- Trạng thái: **Đã duyệt** (người dùng duyệt spec F14 và ủy quyền duyệt tasks, 2026-12-21). Nguồn: F9 spec Q3 ("Đổi thành áp dụng tức thì là việc riêng nếu playtest thấy cần"), F2a/F2b (hiệu ứng hình), ADR 009, ADR 011 (hậu kỳ). Phụ thuộc: F2, F9 (đã xong). Việc kỹ thuật sau slice, không thêm cơ chế ngoài GDD.

## Bối cảnh (Discovery)

- 8 cờ hiệu ứng (`EFFECT_NAMES`): `parallaxBlur`, `lighting`, `rain` (do `RoomVisuals` dùng) và `lut`, `grain`, `vignette`, `chromaticAberration`, `bloom` (do `PostFx` dùng). Cờ hiệu lực = `resolveEffectFlags(Settings.effects, ?fx=…)`; URL thắng Settings.
- Hiện đổi ô trong menu chỉ lưu `Settings`; cờ được đọc **một lần** khi dựng phòng nên phải tải lại trang (menu ghi chú "tiến trình chưa ngồi ghế đá sẽ mất"). Đây là điểm bất tiện lớn nhất của F9: bật/tắt để so sánh hay chỉnh cho iPhone đỡ giật mà mất tiến trình.
- **Năm hậu kỳ đã sẵn:** `PostFx.setEnabled(name, on)` dựng lại chuỗi filter ngay (có test F2B cũ).
- **Ba hiệu ứng còn lại** đọc cờ trong `RoomVisuals` (readonly): ánh sáng (`scene.lights.enable/disable`, `setLighting` trên khối đặc và cột đèn, `renderLights`), mưa (`setVisible` hai `Graphics`, bước và vẽ giọt), làm mờ nền xa (chọn texture đã làm mờ khi dựng lớp). `tile.setLighting` và `setVisible` đổi được lúc chạy; texture làm mờ dựng sẵn bằng `bakeBlurred` có bộ nhớ đệm theo tên.
- Khi tạm dừng, `update()` vẫn gọi `syncView()` nên `RoomVisuals.render` vẫn chạy: người chơi thấy hiệu ứng đổi ngay sau lưng menu.
- **Không cần sự kiện EventBus hay ADR mới.** (Ghi chú sửa: trước đó tôi từng ước cần ADR mới; sau khi đọc code thì `MainScene` đã sở hữu cả `RoomVisuals` lẫn `PostFx` và gọi trực tiếp, giống cách đổi Đêm Nhẹ và âm lượng nhạc ở F9, nên không đụng ADR 009.)

## Quyết định thiết kế

- **Q1. Gọi trực tiếp từ `MainScene`**, không qua EventBus: menu → `onEffect` → lưu `Settings` → tính lại cờ hiệu lực → `visuals.setFlags(flags)` và `postFx.setEnabled(...)`.
- **Q2. `?fx=` vẫn thắng.** Cờ hiệu lực luôn tính lại bằng `resolveEffectFlags` (Settings + URL). Nếu URL ép một cờ thì đổi ô trong menu vẫn lưu `Settings` nhưng hiệu lực không đổi (như hiện nay sau khi tải lại), và ô hiển thị giá trị đã lưu.
- **Q3. Làm mờ nền xa:** đổi texture của từng lớp ngay, dựng texture mờ **lần đầu khi bật** (có thể giật khung một lần, đã có bộ nhớ đệm nên các lần sau không tốn). Không dựng trước cả hai bản lúc vào phòng để không tăng thời gian vào phòng và bộ nhớ khi người chơi không bật.
- **Q4. Không áp dụng lại khi đổi phòng.** Phòng mới dựng từ `Settings` + URL như hiện nay; không có trạng thái riêng cần giữ.
- **Q5. Ghi chú trong menu** đổi thành báo "áp dụng ngay"; bỏ cảnh báo mất tiến trình. Nếu URL ép (`?fx=`) thì không thêm cảnh báo riêng (người dùng URL là nhà phát triển).

## Yêu cầu

- **FR1. `RoomVisuals.setFlags(flags)`.** `flags` thành trường đổi được (bản sao nội bộ). Với mỗi cờ đổi:
  - `lighting`: `scene.lights.enable()` hoặc `disable()`, `setLighting(on)` cho mọi `litObjects`; `renderLights` chỉ chạy khi bật (đã có).
  - `rain`: `setVisible(on)` cho hai `Graphics`; khi tắt thì `clear()` để không giữ nét vẽ cũ; `tick`/`render` mưa chỉ chạy khi bật (đã có).
  - `parallaxBlur`: với từng lớp có `blurLevel` định nghĩa, đổi texture của `sprite` giữa bản gốc và bản mờ (dựng bằng `bakeBlurred` nếu chưa có), cập nhật `blurred`.
  - Cờ không đổi thì không làm gì.
- **FR2. Hậu kỳ.** `MainScene` gọi `postFx.setEnabled` cho cả 5 tên khi cờ đổi (hàm đã có; không sửa `PostFx`).
- **FR3. Nối menu.** `onEffect(name, on)` lưu `Settings` rồi gọi `applyEffectFlags()`: tính `resolveEffectFlags(settings.effects, location.search)` và áp dụng FR1 + FR2. Mọi thứ chạy ngay cả khi game đang tạm dừng.
- **FR4. Phòng chơi không có hình ảnh (`?plain=1`, phòng hình khối).** Không có `RoomVisuals`: `visuals` null thì FR1 bỏ qua; `postFx` null thì FR2 bỏ qua; không văng lỗi.
- **FR5. Văn bản.** `ui.pause.effects_note` đổi thành câu báo áp dụng ngay (qua `text.csv`).
- **FR6. Không phá cái cũ.** Cờ ban đầu, `?fx=`, hành vi khi vào phòng và toàn bộ test hiện có giữ nguyên; tick mô phỏng không đổi.

## Ngoài phạm vi

Đổi chất lượng hiệu ứng theo thiết bị, tự phát hiện máy yếu và tắt hiệu ứng, thêm hiệu ứng mới, áp dụng khi đang đổi phòng giữa chừng, xem trước hiệu ứng trong menu.

## AC

- **AC1.** Tắt rồi bật lại từng hiệu ứng trong menu: 8 hiệu ứng đều đổi ngay, không tải lại, không mất tiến trình (vị trí Lam, máu, thư giữ nguyên).
- **AC2.** `RoomVisuals.setFlags`: ánh sáng bật/tắt đúng (đèn, `setLighting` của khối đặc), mưa ẩn và xóa nét khi tắt, lớp nền đổi sang texture mờ và quay lại, lớp không có `blurLevel` không bị đụng; gọi với cờ không đổi không tạo texture hay lệnh mới.
- **AC3.** `?fx=` thắng: ép `-rain` rồi bật ô Mưa trong menu thì mưa vẫn tắt; bỏ ép thì theo Settings.
- **AC4.** Hậu kỳ: bật/tắt từng filter khớp `postFx.active()`; thứ tự chuỗi giữ nguyên (đã có test, chạy lại).
- **AC5.** Đổi hiệu ứng khi tạm dừng rồi tiếp tục: mô phỏng không lệch (số tick, vị trí Lam như không đổi hiệu ứng).
- **AC6.** Không lỗi ở phòng hình khối và ở phòng nghệ thuật; đổi phòng sau khi đổi hiệu ứng thì phòng mới theo `Settings`.
- **AC7 (kiểm tay).** Trên iPhone: bật/tắt từng hiệu ứng khi chơi, ghi lại độ giật khi bật "Làm mờ nền xa" lần đầu và hiệu ứng nào nặng nhất; bật/tắt vài lần liên tiếp không rò bộ nhớ rõ rệt (game không chậm dần).

## Ca kiểm thử (sơ bộ; mã cuối ở `validation.md` sau khi duyệt)

| Mã | AC | Kiểm gì | Loại |
| --- | --- | --- | --- |
| F14-TC-01 | AC2 | Logic chọn thay đổi: hàm thuần `diffFlags(old, new)` trả đúng tập cờ đổi (tách khỏi Phaser để test được) | Vitest |
| F14-TC-02 | AC3 | `resolveEffectFlags` + áp dụng: URL ép thắng Settings sau khi đổi | Vitest |
| F14-TC-03 | AC4 | `PostFx.setEnabled` đủ 5 tên; thứ tự chuỗi (chạy lại test F2B hiện có) | Vitest |
| F14-TC-04 | AC1, AC2 | Phòng nghệ thuật thật: tắt/bật ánh sáng, mưa, làm mờ nền xa qua menu → `visuals.debug()` đổi đúng, không tải lại | Playwright |
| F14-TC-05 | AC1, AC4 | Tắt/bật 5 hậu kỳ qua menu → `postfx.active()` đúng | Playwright |
| F14-TC-06 | AC5 | Đổi hiệu ứng khi tạm dừng: số tick và vị trí Lam không đổi | Playwright |
| F14-TC-07 | AC6 | Phòng hình khối (`?plain=1`): đổi hiệu ứng không lỗi | Playwright |
| F14-TC-30 | AC7 | Thử trên iPhone | Kiểm tay |

## Rủi ro và công sức

- Công sức vừa (khoảng 1 buổi). Rủi ro chính là làm mờ nền xa: đổi texture của `tileSprite` giữa chừng có thể làm lệch kích thước hoặc `tilePosition`; `renderLayers` đặt lại kích thước mỗi khung nên dự kiến an toàn, nhưng cần ca e2e kiểm.
- Dựng texture mờ lần đầu khi bật có thể giật khung (box blur trên ảnh lớn); iPhone cần đo (AC7). Nếu quá nặng sẽ cân nhắc dựng trong lúc rảnh hoặc giữ nhắc "có thể giật một lần".
- Lỗi tiềm ẩn: bật `lighting` khi `lights` đã dựng nhưng đèn chưa cập nhật vị trí; `renderLights` chạy mỗi khung nên tự sửa sau một khung.

## Câu hỏi chờ duyệt

**Q1–Q5** như trên. *Mặc định:* đồng ý; điểm cần bạn xác nhận là (a) dựng texture mờ lần đầu khi bật (chấp nhận giật một lần) thay vì dựng sẵn, và (b) tính năng này **không cần ADR mới**.
