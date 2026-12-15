# ADR 008: Lint và format GDScript

- Status: Accepted (người dùng duyệt 2026-12-15)
- Date: 2026-12-15
- Người đề xuất: PM (Claude)

## Context
Quy trình SPDD yêu cầu chạy lint hoặc analyze trên file đã sửa sau mỗi task. Phụ thuộc ADR 001 (Godot 4.8 + GDScript có kiểu).
Đã kiểm (GitHub releases Scony/godot-gdscript-toolkit, 15/12/2026): gdtoolkit **4.8.0 ra ngày 13/12/2026**, khớp cú pháp Godot 4.8. Máy dev có Python 3.9.6 hệ thống, chưa có pipx.

## Options
1. **gdtoolkit (`gdlint` + `gdformat`) + cảnh báo kiểu của Godot**: `gdlint` bắt quy ước đặt tên và độ phức tạp; `gdformat --check` thống nhất format; `godot --headless --check-only` cùng project setting "untyped declaration = error" bắt lỗi kiểu. Nhược điểm: thêm phụ thuộc Python; gdtoolkit có thể chậm hơn Godot khi có cú pháp mới.
2. **Chỉ dùng cảnh báo của Godot** (warnings as errors, `--check-only`): không thêm phụ thuộc. Nhược điểm: không kiểm format, không kiểm quy ước đặt tên.
3. **Không lint, chỉ review**: không tốn công. Nhược điểm: trái quy trình SPDD.

## Decision
Chọn theo khuyến nghị: Phương án 1, ghim `gdtoolkit==4.8.*` trong `requirements-dev.txt`, cài vào virtualenv `.venv/` của repo.

## Consequences
- Lệnh lint ghi trong AGENTS.md; cấu hình ở `gdlintrc` tại gốc repo.
- Nâng Godot thì phải nâng gdtoolkit cùng nhánh phiên bản.
