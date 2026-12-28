# Validation F23

| Mã | AC | Cách kiểm |
| --- | --- | --- |
| F23-TC-01 | AC1 | Vitest `tests/unit/world/trail_world.test.ts`: bệ một chiều nhảy xuyên từ dưới, đứng được, không chặn ngang |
| F23-TC-02 | AC1 | Vitest: đảo trôi chở Lam ngang và dọc, quay lại sau một chu kỳ |
| F23-TC-03 | AC1 | Vitest: bệ mục yên khi chưa giẫm, sụp đúng hạn, mọc lại |
| F23-TC-04 | AC1 | Vitest: nấm nảy hất đúng độ cao |
| F23-TC-05 | AC1 | Vitest: hố, gai, rơi quá sâu mất một tim và về chỗ an toàn; hết tim thì chết |
| F23-TC-06 | AC2 | Vitest: nhảy trên không đúng một lần, cần kỹ năng, coyote không mất lượt |
| F23-TC-07 | AC3 | Vitest: nhặt một lần, đủ 12 hạt thêm một tim, vào lại phòng không hiện lại |
| F23-TC-08 | AC3 | Vitest: bản lưu 1 → 2, cấp Cánh Đom Đóm nếu đã ngồi trại |
| F23-TC-09 | AC4 | Vitest `trail_rooms_low.test.ts`, `trail_rooms_high.test.ts`: người máy đi hết từng phòng hai chiều |
| F23-TC-10 | AC5 | Vitest: chỉ đi bộ thì không tới được cửa kế |
| F23-TC-11 | AC6 | Vitest: lỗi dữ liệu nêu tên trường; Yêu Tinh ở yên trên đất của nó |
| F23-TC-12 | AC7 | e2e `tests/e2e/trail.test.ts`: zoom mới, rơi hố, nhặt hạt, nhận kỹ năng, không lỗi trang |
| F23-TC-30 | AC8 | Kiểm tay, chờ người chơi (`docs/playtest_checklist.md` §C4) |

## Người máy dò đường

`explore` chạy đúng lớp `Player` và `TrailWorld` của game, thử các chuỗi đi, nhảy, nhảy đôi và lướt từ mỗi chỗ đứng được. Nó chứng minh một chỗ **tới được**, không đo độ khó với người thật và không tính quái. Những lỗi bố cục nó tìm ra trước khi phát hành:

| Lỗi | Sửa |
| --- | --- |
| Đồng Ma Trơi: hạt dành cho Bước Sương lấy được chỉ bằng nhảy đôi | Dời hạt lên cao |
| Trại Cổ Mộc: chiều về không lên được vách đá | Thêm nấm nảy ở chân vách |
| Đường Tán Cao: hạt dành cho Bước Sương lấy được khi rơi từ trên xuống | Dời bệ ra xa |

## Rà hình bằng Chromium

| Lỗi thấy trên ảnh | Sửa |
| --- | --- |
| Hố sáng chói như lối đi | Phủ bóng sâu dần |
| Bụi gai chìm vào nền tối | Không nhận ánh đèn, thêm quầng đỏ |
| Đường Tán Cao: ngọn và gốc cây cụt ngang khi leo cao | Ngọn và gốc tan dần vào sương |
