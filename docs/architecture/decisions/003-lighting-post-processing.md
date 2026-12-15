# ADR 003: Ánh sáng 2D và hậu kỳ

- Status: Accepted (người dùng duyệt 2026-12-15); Amended by 011 (phần dính Godot)
- Date: 2026-12-15
- Người đề xuất: PM (Claude)

## Context

GDD §Định hướng hình ảnh 2D cinematic yêu cầu: normal map cho sprite, đèn lồng chiếu sáng động, bóng mềm, god rays, depth of field giả, phản chiếu mặt nước, film grain, vignette, chromatic aberration, bloom. Mọi hiệu ứng phải tắt được. Palette đổi theo trạng thái khu (GDD §Màu và hậu kỳ). Art trong slice là placeholder, nhưng pipeline phải hỗ trợ normal map và parallax ngay từ đầu. Phụ thuộc ADR 001.

## Options

1. **Đèn có sẵn + shader hậu kỳ tự viết**: dùng PointLight2D cho đèn lồng và đèn ga, CanvasTexture cho normal map, LightOccluder2D cho bóng mềm, WorldEnvironment glow (HDR 2D) cho bloom. Palette dùng LUT trong shader hậu kỳ, nội suy giữa 2 LUT theo trạng thái khu. DOF giả bằng blur theo từng lớp parallax (`textureLod` hoặc mipmap). Grain, vignette và chromatic aberration gộp trong một shader toàn màn hình, mỗi hiệu ứng có cờ bật tắt. Nhược điểm: phải tự viết và tối ưu shader; nhiều đèn có bóng thì tốn GPU.
2. **Tự dựng light buffer trong SubViewport**: kiểm soát hoàn toàn, volumetric đẹp hơn. Nhược điểm: rất tốn công, phải tự xử lý normal map và bóng.
3. **Vẽ sẵn ánh sáng vào art + sprite cộng sáng**: rẻ, đẹp nếu họa sĩ giỏi. Nhược điểm: ánh sáng không động, trái yêu cầu normal map của GDD.

## Decision

Chọn theo khuyến nghị: Phương án 1. Palette theo trạng thái là dữ liệu: mỗi khu có 2 resource palette (LUT, màu đèn, màu mưa, cường độ grain), ZoneStateMachine nội suy giữa chúng.
Pipeline sprite: mỗi sprite là cặp `*_albedo.png` + `*_normal.png`. Placeholder sinh normal map tự động (ví dụ bằng Laigter, như GDD gợi ý).

## Consequences

- Cần ngân sách hiệu năng: tối đa N đèn có bóng mỗi màn hình (chốt ở spec F2).
- Mỗi lớp parallax gắn với một mức blur, nên quy ước lớp được ghi trong architecture.md.
- Thêm sau shader có đổ bóng hoặc phản chiếu không phải làm lại asset.
