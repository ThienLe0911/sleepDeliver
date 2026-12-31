# Spec F8 — Lá thư

- Trạng thái: **Đã duyệt** (Claude, theo ủy quyền của người dùng ngày 2026-12-17: "Mở PR và F8"). Nguồn: GDD §Cốt truyện (thư chưa gửi, "đọc hay bỏ qua đều được"), §Vòng chơi (nhặt thư); architecture §9 (văn bản, `letters.json`, `ContentDB`); backlog F8 và B1 (5 lá placeholder). Phụ thuộc: F0, F5 (đã xong).

## Yêu cầu

- **FR1. `LetterData`** (`data/letters/letters.json`, `src/data_types/letter_data.ts`): mảng `letters[]` gồm `id`, `zoneId`, `titleKey`, `bodyKey`, `recipientId` (để trống `""` trong slice), `pickupId`. Đúng **5 lá** cho Khu 1. `validateLetters(letters, hasKey)` nêu tên trường: `id` hoặc `pickupId` trùng, `titleKey`/`bodyKey` thiếu trong `text.csv`, `zoneId` rỗng.
- **FR2. Văn bản.** `localization/text.csv` có `letter.<id>.title` và `letter.<id>.body` cho cả 5 lá; mỗi lá 3–5 câu theo gợi ý GDD (bà cụ lo cho cháu đi xa, cậu sinh viên sợ trượt môn…), đánh dấu `[PLACEHOLDER]` để người dùng viết lại; không thêm nhân vật mới (B1). `text.ts` bổ sung `hasKey(key)`.
- **FR3. Điểm đặt thư.** `RoomData.letters[]` (`pickupId`, `x`, `y` — giữa chân, y là mặt đất; mặc định rỗng). Mỗi `pickupId` trong phòng phải có trong `letters.json`; mỗi lá được đặt đúng một lần trong tất cả phòng hiện có (kiểm bằng test). Slice đặt tạm vào các phòng thử: 2 ở `f01b`, 2 ở `f02a`, 1 ở phòng đấu boss (F10 dựng lại Khu 1 hoàn chỉnh).
- **FR4. `LetterSystem`** (logic thuần, `src/world/letter_system.ts`): mỗi tick nhận vị trí Lam; thư chưa nhặt ở trong tầm `pickupRangePx` thì **tự nhặt** (đi tới là nhặt): ghi `GameState.lettersCollected`, phát `letterCollected(letterId)` một lần, mở trạng thái **đọc** với tiêu đề và nội dung. Thư đã nhặt (kể cả nạp từ save) không hiện lại.
- **FR5. Đọc hay bỏ qua đều được.** Khi đang đọc, game **không dừng** và không khóa input. Bảng đọc đóng khi bấm `interact` hoặc khi Lam đã đi xa (F39; trước đó là sau `autoCloseS` giây); nhặt thư mới khi đang đọc thì thay nội dung. Không có sổ thư trong slice (đọc lại nằm ngoài phạm vi).
- **FR6. Lưu.** Thư chỉ lưu khi ngồi ghế (F5): `BenchSystem` đã ghi `GameState.export()` gồm `lettersCollected`; nạp save thì các thư đó không còn trên bản đồ. Chết/hồi sinh trong phiên giữ thư đã nhặt (chưa lưu thì mất khi đóng trang, giống boss — Q7 của F7).
- **FR7. Bơ phát sáng gần thư.** `CompanionBo.setGlowTarget(0..1)`: khi Lam trong `glowRangePx` của một thư chưa nhặt thì mục tiêu 1, ngược lại 0; `glow` đi theo mục tiêu mượt (`glowRiseS`); Bơ sáng hơn và to hơn theo `glow`. `glowRangePx > pickupRangePx` để Bơ báo trước. Thông số trong `data/companion/companion_bo.json` và `data/letters/letter_tuning.json` (`pickupRangePx`, `minReadS`, `leavePx`).
- **FR8. Hiển thị.** Thư trên bản đồ là phong bì nhỏ (hình khối tạm) nhấp nhô nhẹ; bảng đọc ở `HudScene` (tiêu đề + nội dung xuống dòng, ở dưới giữa màn hình); ẩn khi ngồi ghế hoặc có cú máy.
- **FR9. `ContentDB` kiểm dữ liệu** lúc chạy test: thiếu key văn bản, `id`/`pickupId` trùng, thư không được đặt hoặc đặt trùng, điểm đặt tham chiếu `pickupId` lạ đều làm test đỏ.

## Quyết định

- **Q1.** Không dùng action mới: nhặt bằng cách đi tới, đóng bảng đọc bằng `interact` (đã có, và nút cảm ứng ✋).
- **Q2.** Không có `recipientId` thật trong slice (GDD "gửi đúng người nhận để nhận quà" nằm ngoài slice).
- **Q3.** Không thêm sự kiện mới (ADR 009 đã có `letterCollected`).

## AC

- **AC1.** Dữ liệu thật hợp lệ (5 lá, key đủ, id không trùng); mỗi lỗi bị `validateLetters` báo đúng tên trường.
- **AC2.** Mọi lá được đặt đúng một lần trong các phòng; điểm đặt không tham chiếu `pickupId` lạ.
- **AC3.** Đi vào tầm thì nhặt đúng một lần, phát `letterCollected`, ghi `GameState`, mở bảng đọc; đã nhặt thì không nhặt lại.
- **AC4.** Bảng đọc đóng bằng `interact` hoặc khi đi xa (F39); game không bị dừng; nhặt tiếp thì thay nội dung.
- **AC5.** Lưu ở ghế rồi nạp lại: thư đã nhặt không còn trên bản đồ.
- **AC6.** Bơ sáng dần khi gần thư chưa nhặt, tắt dần khi xa hoặc sau khi nhặt.

## Ghi chú triển khai

- `LetterSystem` (`src/world/letter_system.ts`) là mô phỏng thuần; `MainScene` truyền `interact` qua `ActionInput.justPressed`, không đọc phím trực tiếp. Phong bì là hình khối tạm nhấp nhô; bảng đọc nằm ở `HudScene` qua registry key `LETTER_READING_KEY` và ẩn khi ngồi ghế hoặc cú máy (camera HUD đã ẩn).
- Khoảng cách tính từ chân Lam tới điểm đặt thư (cùng tọa độ sàn). `glowRangePx` (520) > `pickupRangePx` (90).
- Nội dung thư là `[PLACEHOLDER]` chờ biên kịch.
