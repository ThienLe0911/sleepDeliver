# ADR 012: Đổi bối cảnh sang Rừng Vĩnh Dạ, ảnh WebP, ngân sách tải 10 MB

**Trạng thái:** Accepted (2026-12-28, người dùng ủy quyền toàn bộ quyết định của game)

## Bối cảnh

Người dùng ưu tiên đồ họa và hoạt họa, cho phép đổi cốt truyện, yêu cầu "giữ cơ chế, đổi sang vibe khám phá fantasy thám hiểm" và dùng bộ sprite SpriteCanvas đã thử ở F21. Bộ này (CC0) gồm kiếm sĩ, yêu tinh, nấm, slime, golem, phù thủy: hợp rừng cổ, không hợp ga tàu.

## Quyết định

1. Bối cảnh Khu 1 là **Rừng Vĩnh Dạ**; cốt truyện mới ở `docs/game_design.md` §Bản cập nhật Rừng Vĩnh Dạ. Cơ chế, số liệu cân bằng, cách khu vực "ngủ" giữ nguyên.
2. **Id kỹ thuật không đổi** (`zone_rain_station`, `r1_sanh_ve`, `crow`, `ticket_swarm`, `passenger`, `ticket_inspector`, `letter_*`): bản lưu cũ vẫn đọc được. Bảng đối chiếu id và tên hiển thị nằm trong `docs/glossary.md`.
3. Nhân vật: sheet SpriteCanvas, nhập bằng `tools/import_spritecanvas.py`. Nền, khối, đạo cụ, HUD: sinh tất định bằng `tools/make_forest_art.py`. Cả hai chỉ dùng nguồn miễn phí.
4. Ảnh dùng **WebP** thay PNG (nhỏ hơn khoảng 3 lần; Safari 14 trở lên đọc được). Vẫn đi cặp albedo + normal (ADR 003), nhưng normal lưu **nửa cỡ**: hai ảnh chung tọa độ UV nên khớp khít.
5. Ngân sách tải của bản build tăng từ 3 MB lên **10 MB** gzip (F0W-TC-01). Trang tải trước ảnh ngay khi màn tiêu đề hiện, để người chơi ít phải chờ.

## Phương án đã loại

- Giữ ga tàu, chỉ đổi sprite: yêu tinh và golem lạc lõng giữa sân ga.
- Đổi hết id theo tên mới: làm hỏng bản lưu và sửa hàng trăm chỗ mà người chơi không thấy.
- Mua bộ asset hoặc tạo nhân vật riêng: có tính phí.

## Hệ quả

- `?plain=1` vẫn vẽ hình khối và hình F20 cho test nhanh; phòng thường luôn dùng sprite.
- Ảnh nguồn nhân vật do AI tạo (trang gốc ghi rõ); giấy phép CC0 lưu ở `public/assets/sprites/spritecanvas/LICENSE.txt`.
