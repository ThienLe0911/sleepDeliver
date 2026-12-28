# F21: Thử sprite CC0 trong game

> **Đã nhập vào F22.** Sprite nay là mặc định, tham số `?art=sprites` đã bỏ; các ca e2e F21-TC-04/05 thay bằng F22-TC-08 và F22-TC-11.

Trạng thái: người dùng yêu cầu "Thử bộ CC0 trong game" (2026-12-28). Phần chi tiết tự duyệt theo ủy quyền chung.

GDD §Định hướng hình ảnh 2D cinematic (tranh vẽ tay). Đây là bản thử để đánh giá độ mượt, chưa thay mặc định.

## Yêu cầu

- FR1: nhập sheet CC0 của SpriteCanvas vào `public/assets/sprites/spritecanvas/`, mỗi sheet đi cặp `_albedo`/`_normal` (ADR 003), kèm `LICENSE.txt`. Công cụ: `tools/import_spritecanvas.py`.
- FR2: cắt đoạn, tốc độ, tỉ lệ, điểm chân nằm trong `data/visuals/sprite_actors.json` (ADR 006).
- FR3: chỉ khi URL có `?art=sprites`: Lam, Hành Khách, trùm dùng sprite; thêm hiệu ứng vệt chém và tia lửa khi trúng. Quạ, Bầy Vé, Bơ giữ hình F20. Không có tham số thì game như cũ, không nạp sheet.
- FR4: chỉ đổi phần vẽ; không đổi hitbox hay mô phỏng.

## Tiêu chí và ca kiểm

| AC | Nội dung | Ca |
| --- | --- | --- |
| AC1 | Chọn khung đúng cho clip lặp và clip một lần | F21-TC-01 |
| AC2 | Dữ liệu sai bị validator báo theo tên trường; mọi sheet có đủ cặp file | F21-TC-02 |
| AC3 | Trạng thái của Lam ánh xạ đúng clip | F21-TC-03 |
| AC4 | `?art=sprites`: sprite hiện, hình F20 tương ứng ẩn, không lỗi khi vào phòng và phòng trùm | F21-TC-04 (e2e) |
| AC5 | Không có tham số thì không tải sheet nào | F21-TC-05 (e2e) |
| AC6 | Mượt, đúng không khí | F21-TC-30 (kiểm tay) |

## Giới hạn đã biết

Không có nhân vật khớp cốt truyện: Lam cầm kiếm (không phải ô), đổi áo sang vàng; không có hoạt họa đỡ/đèn riêng. Trang nguồn là công cụ tạo sprite, tranh nhiều khả năng do AI tạo.
