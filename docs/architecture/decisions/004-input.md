# ADR 004: Input (bàn phím + tay cầm)

- Status: Accepted (người dùng duyệt 2026-12-15); Amended by 011 (phần dính Godot)
- Date: 2026-12-15
- Người đề xuất: PM (Claude)

## Context

Slice cần chơi được bằng bàn phím và tay cầm. Combat cần bộ đệm input: jump buffer, combo buffer cho 3 đòn ô giấy, cửa sổ parry khi giữ mở ô. Phụ thuộc ADR 001.

## Options

1. **InputMap có sẵn + lớp `InputBuffer` mỏng**: không phụ thuộc ngoài, hỗ trợ tay cầm sẵn, lưu remap vào file settings. Nhược điểm: phải tự viết buffer và cửa sổ thời gian (nhỏ, dễ test).
2. **Plugin G.U.I.D.E** (input theo ngữ cảnh, kiểu Enhanced Input): tách ngữ cảnh gameplay, menu và cutscene; hiện icon nút theo thiết bị. Nhược điểm: thêm phụ thuộc plugin, hơi thừa cho slice.
3. **Tự viết toàn bộ lớp input**: toàn quyền. Nhược điểm: làm lại thứ Godot đã có.

## Decision

Chọn theo khuyến nghị: Phương án 1. Tên action là tiếng Anh, khai báo trong InputMap: `move_left`, `move_right`, `move_up`, `move_down`, `jump`, `attack`, `guard`, `lantern`, `interact`, `hint`, `pause`. Gán phím mặc định chốt ở spec F1 và F3.

## Consequences

- Gameplay chỉ đọc action, không đọc phím trực tiếp, để chuyển sang G.U.I.D.E sau không phải sửa gameplay.
- Thông số buffer và cửa sổ thời gian nằm trong file data, không viết cứng.
