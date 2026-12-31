# ADR 017: Hình nhân vật lấy từ bộ hình của người chơi

Trạng thái: Accepted (người dùng yêu cầu, 2026-12-31). Thay mục "Nhân vật" của ADR 012.

## Bối cảnh

Người chơi tự tạo một bộ hình thống nhất cho toàn bộ nhân vật và muốn dùng nó thay các nguồn cũ. Bộ là ba ảnh JPEG có nền, mỗi động tác 4–5 khung nhỏ: chưa đủ mượt nếu phát thẳng.

## Quyết định

1. Ảnh nguồn giữ nguyên ở `tools/art_src/user_set/`; mọi sprite sinh lại được bằng `tools/make_user_set.py` và `tools/make_user_bosses.py`, chỉ cần Pillow và NumPy.
2. Khung hình dựng bằng uốn theo khớp trên hình gốc, không vẽ lại nét, để giữ đúng tay vẽ của bộ.
3. Mẹ Rễ và Kình Ngư là một ảnh liền, uốn lúc chạy bằng `Mesh2D` của Phaser: mượt theo tần số màn hình mà chỉ tốn một ảnh.
4. Thú chồi xanh và hiệu ứng lửa giữ SpriteCanvas (CC0) vì bộ mới không có.

## Hệ quả

Bản tải nhẹ hơn trước. Độ nét bị giới hạn bởi cỡ hình nguồn; khi có ảnh lớn hơn chỉ cần thay file nguồn và tọa độ ô trong `tools/art/user_poses.py`.
