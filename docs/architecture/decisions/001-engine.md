# ADR 001: Engine cho vertical slice và toàn dự án

- Status: Accepted (người dùng duyệt 2026-12-15)
- Date: 2026-12-15
- Người đề xuất: PM (Claude)

## Context
GDD §Hướng triển khai kỹ thuật > Chọn engine đề xuất Godot 4 nhưng chưa chốt. Slice (Khu 1 + boss Soát Vé) cần: ánh sáng 2D có normal map, parallax 6–8 lớp, shader hậu kỳ, nhạc phân lớp đồng bộ, và chạy test tự động không cần màn hình (headless).
Hiện trạng máy dev: chưa cài Godot, chưa cài git-lfs.
Phiên bản đã kiểm (GitHub releases godotengine/godot, 15/12/2026): **4.8-stable (10/12/2026)**, 4.7.2-stable (18/08/2026), 4.6.3-stable (20/05/2026).

## Options
1. **Godot 4 + GDScript**: miễn phí, mã nguồn mở, có hệ 2D riêng; có sẵn PointLight2D, CanvasTexture (normal map), LightOccluder2D, Parallax2D, glow 2D HDR; chạy headless được để test và CI. Nhược điểm: hậu kỳ 2D (DOF, grain, LUT) phải tự viết shader; port console phải qua bên thứ ba.
2. **Unity 6 (URP 2D, C#)**: 2D Renderer có đèn, bóng và Volume post-processing sẵn; asset store lớn; port console dễ. Nhược điểm: nặng, licence phức tạp, khó chạy test headless trong môi trường agent, có nhiều thứ thừa cho game 2D.
3. **Web (PixiJS hoặc Phaser + TypeScript)**: lặp nhanh, chơi ngay trên trình duyệt. Nhược điểm: đèn 2D, normal map và nhạc đồng bộ đều phải tự dựng. Chỉ hợp cho prototype, không hợp cho slice cinematic.

Phụ: chọn ngôn ngữ trong Godot. GDScript gọn và lặp nhanh. C# có kiểu mạnh hơn, nhưng build nặng hơn và không xuất bản web được.

## Decision
Chọn theo khuyến nghị: Phương án 1, dùng GDScript có khai báo kiểu (static typing bật cảnh báo). Chọn **4.8-stable** và ghim đúng phiên bản trong `project.godot`, README và CI. Đường lui là 4.7.2 nếu 4.8 có lỗi chặn trong 2 tuần đầu.

## Consequences
- Người dùng cài Godot 4.8 (ví dụ `brew install --cask godot`); agent cần đường dẫn binary để chạy test headless.
- Phải tự viết shader hậu kỳ (xem ADR 003).
- Port console để sau và cần bên thứ ba (ngoài phạm vi slice).
