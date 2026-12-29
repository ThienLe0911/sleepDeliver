# ADR 015: Mở phạm vi sang Khu 2 và nhiều khu trong một bản đồ

- Trạng thái: Accepted (2026-12-29, người dùng ủy quyền: "làm tiếp đi")

## Bối cảnh

Vertical slice chỉ có Khu 1; `AGENTS.md` cấm code Khu 2–6. Người chơi đã xác nhận nhịp chơi, hình và nhạc của Khu 1, và muốn làm tiếp. Mã đang gắn cứng một khu, một trùm, một bộ nhạc trong `MainScene`.

## Quyết định

- Mở phạm vi cho **Khu 2 – Rừng Đèn Lồng Rêu** (F30–F32). Khu 3–6, trùm cuối, câu cá, máy hát, hậu game vẫn ngoài phạm vi.
- `ZoneData` là nơi khai mọi thứ riêng của một khu: nhạc, trùm, kỹ năng và bùa thưởng, khóa chữ đoạn kết. `src/zones/zone_catalog.ts` tra theo `zoneId` của phòng; `MainScene` không còn nhắc tên khu nào.
- `ZoneStateMachine` đăng ký **mọi** khu, vì `export()` ghi đè `GameState.zones`: chỉ đăng ký khu đang đứng sẽ làm mất trạng thái khu kia.
- Trùm có hai cách thua, khai bằng `BossData.defeat`: `health` (đánh) và `lanterns` (thắp đèn). Cách thứ hai vẫn trừ `Boss.health`, nên `BossRunner` và việc đổi pha không đổi.
- Bản lưu thêm trường tùy chọn `lanternsLit`; vắng thì là rỗng. **Không tăng version**: bản lưu cũ vẫn hợp lệ và không cần bù gì.
- Nhạc đổi khu bằng cách dựng `MusicSynth` mới trên cùng `AudioContext` rồi cho bản cũ tắt dần.
- Ảnh chỉ một khu dùng có trường `zone` và chỉ nạp khi vào khu đó. Trần 10 MB gzip của ADR 012 từ nay tính cho **mỗi khu**, vì đó là lượng người chơi phải tải để vào chơi.

## Hệ quả

- Khu 3 trở đi: thêm một `ZoneData`, bộ nhạc, phòng và trùm; không sửa `MainScene` nếu trùm dùng hai cách thua trên.
- Đếm hạt mơ, trang, "tìm hết" tính theo khu; số tim vẫn tính trên tổng.
