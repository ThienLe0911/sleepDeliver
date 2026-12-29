# Validation F25

| Mã | AC | Cách kiểm |
| --- | --- | --- |
| F25-TC-01 | AC1, BR1 | Vitest `tests/unit/world/trail_rooms_*.test.ts` (người máy dò đường, cùng ca F23-TC-09): mọi hạt, trang, cửa, bệ tới được, bốn hạt cần Bước Sương vẫn cần; `tests/unit/world/dense_forest.test.ts`: khối rậm không tính là mặt đất |
| F25-TC-02 | AC2 | Vitest `tests/unit/world/dense_forest.test.ts`: năm phòng ngang, quá nửa chiều dài đường dưới đất có trần dưới 1000 px |
| F25-TC-03 | AC3 | Vitest `trail_rooms_*.test.ts`: từ mọi cửa vào, mọi chỗ đứng được đều còn đường tới một cửa ra |
| F25-TC-04 | AC4 | Vitest `trail_rooms_*.test.ts`: sáu hốc bùa tới được bằng Cánh Đom Đóm; Cửa Rừng và Đồng Ma Trơi không cần kỹ năng |
| F25-TC-05 | AC5 | Vitest `dense_forest.test.ts`: chỉ mép hở có lá, rải lá tất định |
| F25-TC-30 | AC6 | Kiểm tay, chờ người chơi (`docs/playtest_checklist.md` §C6) |

Ghi nhận: khi **chưa** có Cánh Đom Đóm, Lam có thể rơi xuống lòng chảo giữa hai vách ở Trại Cổ Mộc. Miếu nhận Cánh Đom Đóm nằm ngay trong lòng chảo đó (F10B-TC-04 `r3_hanh_lang_cho` kiểm nhận được khi tay không), nên người chơi không kẹt.

Người máy dò nay nhớ kết quả từng chỗ đứng theo phòng và kỹ năng, và chỉ xét khối trong tầm một lần đi; kết quả như cũ, thời gian chạy giảm từ hơn hai phút xuống khoảng 40 giây trên máy bốn nhân.

Dò thêm bằng tay với bùa Gió Lá (F26, chạy nhanh 1,15 lần): không có chỗ kẹt, trang bí mật và ba hạt vẫn cần Bước Sương; riêng hạt `r2_6` ở Đồng Ma Trơi với tới được khi gắn bùa này. Giữ nguyên, coi là phần thưởng cho người tìm ra.

## Khung hình

Đo trên Chromium vẽ bằng CPU (không GPU, tắt hậu kỳ), ms mỗi khung, sai số khoảng 30: Cửa Rừng trước F25 khoảng 220, nay khoảng 270; Trại Cổ Mộc 235 và 265. Số không tăng dần theo thời gian chạy. Phần thêm là công tô điểm ảnh của 30–80 chùm lá trong khung nhìn; ảnh lá đã cắt sát viền trong suốt (trước đó trên nửa diện tích ảnh là viền rỗng vẫn bị tính ánh sáng). **Chưa đo trên điện thoại thật**; nếu giật thì bộ tự giảm hiệu ứng (F16) tắt tỏa sáng rồi tới ánh sáng.

CI của PR từng đỏ hai ca chờ theo tick (F23-TC-12, F22-TC-10): khi khung chậm game chỉ chạy khoảng một tick mỗi khung, nên thời gian trong game trôi chậm theo và quá hạn chờ. Đã cắt ảnh lá, và tắt ánh sáng ở các ca đường đi, bùa và đoạn kết vì chúng không kiểm ánh sáng; F2A và F22-TC-08 vẫn chạy với ánh sáng bật.
