# Spec F5a — Lưu và nạp

- Trạng thái: **Đã duyệt** (Claude, theo ủy quyền của người dùng 2026-12-16). Kiến trúc §9 (Save), §6 (`GameState`, `SaveSystem`).

## Yêu cầu

- **FR1. Dữ liệu save** (`SaveData`, `version` 1): `lastBenchId` (chuỗi hoặc `null`), `zones` (`{ zoneId: 'RESTLESS'|'TRANSITIONING'|'ASLEEP' }`, F6 điền; F5 luôn `{}`), `lettersCollected` (mảng id, F8 điền), `abilities` (mảng id, F7 điền), `player: { health, lampOil }`. Có `validateSave()` trả danh sách lỗi nêu tên trường.
- **FR2. `GameState`.** Mở rộng khung có sẵn: giữ `lastBenchId`, `zones`, `abilities`, `player` (máu và dầu tại lần ngồi ghế). `export()` ⇒ `SaveData`; `import(data)` nạp lại (bỏ qua trường lạ, dùng mặc định khi thiếu).
- **FR3. `SaveSystem`.** `save(state)`, `load(): SaveData | null`, `clear()`. Khóa `sleepdeliver.save.0` trên `KeyValueStore` (thật: `localStorage`). `load` trả `null` khi chưa có hoặc JSON hỏng hoặc không hợp lệ (không ném lỗi, ghi cảnh báo). Hàm `migrate(raw)` nâng version cũ lên hiện tại; version lớn hơn hiện tại bị từ chối.
- **FR4. Nạp khi vào game.** `MainScene` gọi `load()` lúc khởi tạo: có save ⇒ `GameState.import`, đặt điểm hồi sinh và vị trí bắt đầu theo ghế cuối (F5b); không có ⇒ trạng thái mới.
- **FR5. Xóa save** để thử lại: tham số URL `?newgame=1` xóa save trước khi nạp.

## Quyết định

- **Q1. Nơi lưu.** `localStorage`; lỗi ghi (đầy, chế độ riêng tư) thì bỏ qua, game vẫn chạy, ghi cảnh báo.
- **Q2. Một ô lưu.** Chỉ `save.0` trong slice.
- **Q3. Dữ liệu của F6–F8.** Trường có sẵn trong schema nhưng F5 không ghi gì vào `zones`, `abilities`; `lettersCollected` giữ hành vi cũ.

## AC

- **AC1.** `export` rồi `import` cho trạng thái y hệt; `validateSave` bắt từng trường sai.
- **AC2.** `save` rồi `load` trả đúng dữ liệu; chưa có save ⇒ `null`.
- **AC3.** JSON hỏng, thiếu trường bắt buộc, `version` lớn hơn hiện tại ⇒ `null`, không ném lỗi; `version` cũ được migrate.
- **AC4.** `?newgame=1` xóa save.
- **AC5.** Lỗi ghi `localStorage` không làm sập game.

## Ghi chú triển khai (đồng bộ sau T4)

- `SaveData.player` có thể `null` (chưa ngồi ghế lần nào); `validateSave` chấp nhận.
- `migrate(raw, migrations)` nhận bảng migration để test; bảng thật `MIGRATIONS` rỗng vì mới có version 1.
- `MainScene` nạp ở đầu `create()`; `window.__game.save = { state, system }` cho e2e. Điểm xuất hiện theo ghế cuối làm ở F5b.

