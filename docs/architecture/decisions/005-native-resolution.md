# ADR 005: Độ phân giải gốc và chế độ co giãn

- Status: Accepted (người dùng duyệt 2026-12-15); Amended by 011 (phần dính Godot)
- Date: 2026-12-15
- Người đề xuất: PM (Claude)

## Context

Art painterly (không phải pixel art). Khung 16:9 khi chơi, letterbox 21:9 khi vào boss hoặc cutscene (GDD §Camera). Mục tiêu chơi trên PC.

## Options

1. **1920×1080, stretch `canvas_items`, aspect `keep`**: hợp art HD; lên 1440p hay 4K vẫn co giãn sạch; letterbox 21:9 làm trong game bằng 2 thanh đen chạy tween (1920×823 vùng nhìn). Nhược điểm: asset nặng hơn; màn ultrawide có viền đen hai bên.
2. **1280×720, `canvas_items`**: asset nhẹ, vẽ placeholder nhanh. Nhược điểm: mất chi tiết trên 4K; 720 → 1080 là ×1.5 nên kém nét.
3. **640×360 phóng ×3 (pixel art)**: rất nhẹ. Nhược điểm: sai phong cách painterly của GDD.

## Decision

Chọn theo khuyến nghị: Phương án 1, mục tiêu 60 FPS, physics 60 Hz.

## Consequences

- Camera và UI tính theo 1920×1080; letterbox là node UI riêng, không đổi viewport.
- Hỗ trợ ultrawide thật (aspect `expand`) để sau, khi có art đủ rộng.
