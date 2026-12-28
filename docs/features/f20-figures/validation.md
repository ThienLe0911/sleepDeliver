# Validation F20

| Mã | AC | Kết quả |
| --- | --- | --- |
| F20-TC-01 | AC1 | ✅ Vitest `tests/unit/visuals/figure_model.test.ts` |
| F20-TC-02 | AC1 | ✅ Vitest (validator báo lỗi theo tên trường) |
| F20-TC-03 | AC2 | ✅ Vitest (tất định, ảnh gương theo hướng nhìn) |
| F20-TC-04 | AC2 | ✅ Vitest (`show`, `anim.when`) |
| F20-TC-05 | AC2 | ✅ Vitest (biên độ `swing`, `bob`) |
| F20-TC-06 | AC3, AC4 | ✅ e2e `tests/e2e/khu1.test.ts`: hình mới của Lam, Bơ, quái có đa giác; hình chữ nhật cũ ẩn; vào trạng thái `hurt` thì hình Lam thêm lớp phủ đỏ |
| F20-TC-07 | AC5 | ✅ lint, typecheck, 774 Vitest, 73 e2e (14 phút) xanh cục bộ; CI chờ lần chạy trên PR |
| F20-TC-30 | AC6 | ⏳ Kiểm tay: chơi Khu 1, nhìn Lam (chạy, đánh, đỡ, đèn), ba loại quái, trùm, Bơ |

## Ảnh chụp tự rà (trình duyệt headless, 2026-12-28)

Lam mặc áo mưa vàng có mũ trùm, túi thư, ô giấy và đèn lồng; Bơ là con mèo phát sáng có tai và cánh; Quạ có hai cánh là ô rách xòe đập; Hành Khách là bóng người cao đội mũ, mặt nhợt; trùm mặc áo tím, đội mũ soát vé, mặt là đồng hồ nhà ga. Đây là hình minh họa vẽ bằng mã, chưa phải tranh họa sĩ.

## Thay đổi đi kèm

- `HURT_ZONE_ALPHA` 0,4 → 0,16 (`src/scenes/main_scene.ts`): vùng sát thương màu đỏ che gần hết hình quái khi chúng ra đòn.
- Các `Rectangle` cũ của Lam, quái, Bơ, trùm chỉ ẩn, không xóa (mã đồng bộ màu trạng thái vẫn dùng).
