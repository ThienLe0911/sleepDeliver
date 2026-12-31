# F40 — Thay nhân vật theo bộ hình của người chơi

Trạng thái: Accepted (người chơi, 2026-12-31: "tôi vừa tạo 1 bộ asset mới. dựa theo bộ này thế cho nhân vật hiện tại. nhân vật nào còn thiếu thì báo tôi"; spec duyệt theo ủy quyền nền)

## Bối cảnh

Người chơi gửi ba bảng hình 2000×1125 có nền, mỗi động tác 4–5 khung. Trước F40 mỗi nhóm nhân vật một phong cách: Lam vẽ bằng mã, quái Khu 1 từ SpriteCanvas, quái Khu 2–3 và hai trùm sau tạc bằng Python.

## Yêu cầu

- **FR1 Thay toàn bộ:** Lam, Bơ, thầy An, Bà Gỗ, Kiếm Khách, chín loại quái và ba trùm lấy hình từ bộ mới, trong game, tranh mở đầu và màn tiêu đề. Lối chơi, hitbox, thời lượng đòn giữ nguyên.
- **FR2 Mượt hơn số khung gốc:** động tác dựng bằng cách gắn khớp và uốn hình gốc, 8–40 khung mỗi động tác; nét gốc giữ nguyên. Thạch Vệ thêm dáng nổi giận nứt lửa ở nửa sau.
- **FR3 Hai trùm liền khối:** Mẹ Rễ và Kình Ngư cắt từ tranh lớn, uốn bằng lưới ngay trong game: tán lá rung, ngực thở, tay quay hộp nhạc, mắt mở và khép; cá vẫy đuôi, sổ nợ trên lưng sáng theo máu.
- **FR4 Thay chứ không cộng:** hình cũ gỡ khỏi bản tải; mỗi khu vẫn dưới 10 MB gzip.
- **FR5 Báo phần thiếu:** ghi rõ hình nào bộ mới chưa có và cách đang bù.

## Phần bộ hình còn thiếu

| Nhân vật | Thiếu | Đang bù bằng |
| --- | --- | --- |
| Thú chồi xanh (sinh vật nhỏ làm cảnh) | cả nhân vật | giữ hình cũ (SpriteCanvas) |
| Lam | đỡ đòn, trúng đòn, đu dây, lướt ghe, phanh, quay người, vui, sợ | uốn từ khung gần nhất |
| Mọi quái và ba trùm | trúng đòn | uốn từ dáng đứng |
| Hươu Mục | cào đất, thở mệt | uốn từ dáng bước và dáng đứng |
| Yêu Tinh Đá, Thạch Vệ | bước đi, hạ chùy nhiều khung | uốn từ hình lớn, chuyển mờ giữa hai dáng |
| Mẹ Rễ | mắt mở, dáng ngủ toàn thân, hình nền trong | vẽ thêm mắt mở; dùng một tranh cho cả trận |
| Kình Ngư | mắt nhắm, ngọn sóng đuôi | vẽ thêm mí mắt; giữ ngọn sóng cũ |
| Thầy An | dáng quỳ | dùng dáng đứng cầm đèn trong tranh 3 |

Quái Khu 2 và 3 chỉ có hình 60–120 px nên hơi mềm khi lên màn hình. Muốn nét hơn cần ảnh nền trong, mỗi khung từ 256 px, cùng mốc chân.

## Tiêu chí nghiệm thu

- **AC1:** mọi nhân vật trỏ tới bộ mới, chỉ trừ thú chồi xanh và hai hiệu ứng lửa; ảnh cũ không còn trong bản tải.
- **AC2:** tên động tác, thời lượng đòn một lần giữ như trước.
- **AC3:** Thạch Vệ đổi dáng nổi giận ở nửa sau.
- **AC4:** hai trùm lớn hiện và uốn liên tục trong game thật, không lỗi tải ảnh.
- **AC5:** mỗi khu dưới 10 MB gzip.
- **AC6:** hình mới đẹp, rõ, liền mạch với rừng khi chơi (kiểm tay).

## Ngoài phạm vi

Mèo của Bà Gỗ, hồn thầy An, các dáng phân thân, bão và rễ của Thạch Vệ: bộ có hình nhưng game chưa có cơ chế tương ứng.
