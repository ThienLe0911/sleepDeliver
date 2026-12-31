# Trạng thái vertical slice

Đối chiếu phạm vi slice (`docs/vision/business_overview.md` §3) với những gì đã làm, bằng chứng và giới hạn đã biết. Cập nhật lần cuối ở F40 (toàn bộ nhân vật theo bộ hình của người chơi), trước đó F39 (gợi ý ở lại tới khi đọc xong), F38 (chuyện mở đầu), F37 (hốc bùa rõ lối vào), F36 (Lam thành Cáo Rêu, Ma Trơi và nụ hoa mới). Bảng dưới đây dùng tên cũ của slice; tên mới tra ở [glossary](glossary.md).

<!-- slice-facts: rooms=17 letters=13 benches=6 enemyKinds=9 bosses=3 -->

**Sau slice:** Khu 2, **Rừng Đèn Lồng Rêu**, chơi được trọn vòng (5 phòng, 4 trang nhật ký, 2 trại lửa, 3 loại quái mới, 21 đèn lồng, trùm Mẹ Rễ thắng bằng cách thắp đèn, kỹ năng Dây Leo Đom Đóm); phạm vi mở ở ADR 015. Khu 3, **Chợ Nổi Hoàng Hôn**, cũng chơi được trọn vòng (5 phòng, 4 trang nhật ký, 2 trại lửa, 3 loại quái mới, 25 đèn ghe, trùm Kình Ngư, kỹ năng Ghe Giấy); phạm vi mở ở ADR 016.

**Tóm tắt:** Khu 1, nay là **Rừng Vĩnh Dạ**, chơi được trọn vòng từ màn tiêu đề tới đoạn kết (7 phòng, 5 trang nhật ký, 2 trại lửa, 3 loại quái, 1 trùm 2 pha, rừng chìm vào giấc ngủ khi thắng) trên trình duyệt máy tính và iPhone. Phần tự động (Vitest, Playwright, CI) xanh. **Chưa đạt "xong" theo định nghĩa của slice cho đến khi người chơi hoàn thành các ca kiểm tay** trong [danh sách chơi thử](playtest_checklist.md); trước đây người dùng đã chơi thử Khu 1 trên iPhone và nhận xét "mượt và ổn", "không khó, chơi khá tốt".

## 1. Ba điều slice phải chứng minh

| # | Điều | Đã có | Bằng chứng tự động | Còn chờ người chơi |
| --- | --- | --- | --- | --- |
| 1 | Cảm giác cinematic | 7 lớp parallax có làm mờ theo độ xa; đèn lồng chiếu khối theo normal map; mưa; 5 hậu kỳ (LUT, hạt phim, tối viền, lệch màu, tỏa sáng) tắt/bật tức thì; camera quán tính, vùng zoom, letterbox 21:9 và cú máy giới thiệu trùm; nhạc 4 stem đổi theo nhịp; tiếng hiệu ứng và bước chân theo mặt đất | F2A/F2B (hình), F1B (camera), F6B (nhạc), F12/F15 (tiếng), F14/F16 (hiệu ứng) | Độ đẹp, độ mượt trên iPhone (F2A-TC-30, F10B-TC-30, F14/F16-TC-30) |
| 2 | Khu chìm vào giấc ngủ | `ZoneStateMachine` RESTLESS → TRANSITIONING → ASLEEP khi hạ trùm: palette, đèn, mưa, nhạc đổi; quái chuyển sang ngủ, kể cả phòng cũ khi quay lại | F6A-TC-10/11, F7C-TC-09 | Cảm giác chuyển cảnh (F6A-TC-30, F7C-TC-30) |
| 3 | Combat cốt lõi | Combo ô giấy 3 đòn, đỡ và parry (0,15 s) làm quái choáng, chiêu đèn lồng tốn Dầu Đèn và nạp lại khi đánh trúng, quái "ngủ thiếp" rồi tan thành đốm sáng, Đêm Nhẹ | F3A–F3E, F4A–F4D | Cảm giác "đã tay", độ công bằng (các ca F3/F4-TC-30) |

## 2. Nội dung trong slice

| Hạng mục (business overview §3) | Trạng thái | Feature | Ghi chú |
| --- | --- | --- | --- |
| Lam (di chuyển, nhảy, coyote, jump buffer) | Xong | F1 | |
| Bơ (đồng hành, sáng báo thư) | Xong | F1B, F8 | |
| Ba loại quái Khu 1 | Xong | F4 | mỗi loại có mặt ở ít nhất 2 phòng |
| Trùm Người Soát Vé Không Mặt, 2 pha, cú máy | Xong | F7 | pha 2 trên toa tàu; mở Bước Sương khi thắng |
| Ghế đá: lưu, hồi, zoom xa, ngủ gật, Bơ cuộn | Xong | F5 | lưu chỉ khi ngồi ghế |
| Lá thư (nhặt, đọc, lưu) | Xong | F8 | 5 thư, 1 lá chỉ lấy được sau khi có Bước Sương |
| Nhạc 4 stem | Xong (nhạc tổng hợp bằng Web Audio, không phải bản thu) | F6B | |
| Tạm dừng, tùy chọn, Đêm Nhẹ | Xong | F9 | |
| Lắp ráp Khu 1, 7 phòng | Xong | F10, F23 | sáu phòng rừng dựng lại ở F23 sau góp ý chơi thử |
| Phần việc kỹ thuật sau slice | Xong | F11–F18 | tiếng hiệu ứng, đổi phím, hiệu ứng tức thì, bước chân, tự giảm hiệu ứng, CI shard, lint |

## 3. Danh sách feature đã làm

| Feature | Nội dung | Thư mục tài liệu |
| --- | --- | --- |
| F0 | Nền tảng (Phaser 4 + Vite, CI, Pages) | `docs/features/f00w-web-foundation/` |
| F1 | Di chuyển, camera, Bơ | `docs/features/f01-movement-camera/` |
| F2 | Parallax, ánh sáng, hậu kỳ | `docs/features/f02-visuals/` |
| F3 | Combat: combo, parry, đèn lồng, đẩy lùi, va chạm | `docs/features/f03-combat/` |
| F4 | Ba loại quái | `docs/features/f04-enemies/` |
| F5 | Ghế đá và lưu game | `docs/features/f05-bench/` |
| F6 | Trạng thái khu và nhạc | `docs/features/f06-zone-audio/` |
| F7 | Trùm 2 pha | `docs/features/f07-boss/` |
| F8 | Lá thư | `docs/features/f08-letters/` |
| F9 | Tạm dừng và tùy chọn | `docs/features/f09-pause-options/` |
| F10 | Lắp ráp Khu 1, đi qua cửa | `docs/features/f10-khu1-assembly/` |
| F11 | Luật no-magic-numbers (đợt 1) | `docs/features/f11-lint-magic-numbers/` |
| F12 | Bus tiếng hiệu ứng | `docs/features/f12-sfx-bus/` |
| F13 | Đổi phím | `docs/features/f13-key-remap/` |
| F14 | Hiệu ứng hình tức thì | `docs/features/f14-live-effects/` |
| F15 | Bước chân theo mặt đất | `docs/features/f15-footsteps/` |
| F16 | Tự giảm hiệu ứng khi máy chậm | `docs/features/f16-auto-effects/` |
| F17 | CI chia shard | `docs/features/f17-ci-shard/` |
| F18 | Luật no-magic-numbers (phần còn lại) | `docs/features/f18-lint-rest/` |
| F19 | Hoàn thiện slice và tài liệu (file này) | `docs/features/f19-slice-docs/` |
| F20 | Hình dáng nhân vật, quái, trùm, Bơ | `docs/features/f20-figures/` |
| F21 | Bản thử sprite CC0 (đã nhập vào F22) | `docs/features/f21-sprite-trial/` |
| F22 | Rừng Vĩnh Dạ: bối cảnh, hình ảnh, hoạt họa, lời dẫn, tiêu đề, đoạn kết | `docs/features/f22-evernight-forest/` |
| F23 | Đường Xuyên Rừng: vật cản, nhảy đôi, hạt mơ, dựng lại sáu phòng, góc nhìn rộng | `docs/features/f23-forest-trail/` |
| F24 | Tầng Tán Cây: tầng rừng thứ hai, Cổng Nguyệt, chỉ dẫn sau trùm, kết trọn vẹn | `docs/features/f24-canopy-tier/` |
| F25 | Rừng Rậm: khối lá đặc, hốc giấu bùa, tầng thấp dày | `docs/features/f25-dense-forest/` |
| F26 | Bùa Rừng và Rèn: tám bùa, bụi mơ, rèn ba món, Sổ tay | `docs/features/f26-charms-forge/` |
| F27 | Mộc Linh: Lam thành linh thú rêu và gỗ | `docs/features/f27-wood-spirit/` |
| F28 | Nắng Loang: bóng tán lá, cột nắng tỏ mờ | `docs/features/f28-dappled-light/` |
| F29 | Nhạc Rừng: hai bộ nhạc mới, nhạc cụ có vang | `docs/features/f29-forest-music/` |
| F30 | Rừng Đèn Lồng Rêu (Khu 2): năm phòng, đèn lồng, ba loại quái, nhạc riêng | `docs/features/f30-lantern-moss/` |
| F31 | Trùm Mẹ Rễ: thắng bằng ánh sáng | `docs/features/f31-mother-root/` |
| F32 | Dây Leo Đom Đóm | `docs/features/f32-firefly-vine/` |
| F33 | Chợ Nổi Hoàng Hôn (Khu 3): năm phòng trên nước, ba loại quái, nhạc riêng | `docs/features/f33-dusk-market/` |
| F34 | Trùm Kình Ngư: lặn và trồi | `docs/features/f34-debt-whale/` |
| F35 | Ghe Giấy | `docs/features/f35-paper-boat/` |
| F36 | Hồn nhân vật: Cáo Rêu, Ma Trơi, nụ hoa đu dây | `docs/features/f36-lam-soul/` |
| F37 | Hốc bùa rõ lối vào: vách rễ, cửa sáng, đom đóm | `docs/features/f37-clear-nooks/` |

## 4. Kiểm tra tự động

Vitest (logic thuần, tất định theo tick 60 Hz, dữ liệu, tài liệu) và 97 ca Playwright chạy game thật trong Chromium; CI chạy cả hai trên mỗi PR, chia e2e thành 6 shard song song (~6,5 phút). Typecheck, ESLint (có luật no-magic-numbers toàn `src/`) và Prettier bắt lỗi tĩnh.

## 5. Giới hạn đã biết

- **Chưa chơi thử đủ trên thiết bị thật:** các ca kiểm tay của F8–F17 (iPhone, bàn phím) đang chờ. Đổi phòng bằng khởi động lại scene chưa đo trên iPhone (ngưỡng `restartBudgetMs` 1500 ms trong `data/world/room_travel_tuning.json`).
- **Rừng rậm nặng hơn F24 khoảng 10–25%** khi vẽ bằng CPU (số đo ở `docs/features/f25-dense-forest/validation.md`), chưa đo trên điện thoại thật.
- **Hiệu năng:** hậu kỳ và làm mờ nền là phần nặng; máy yếu dựa vào bộ tự giảm hiệu ứng (F16), ngưỡng tự giảm (`data/visuals/auto_quality.json`) chưa chỉnh theo máy thật.
- **Nguồn hình và tiếng:** Lam, Bơ, thầy An, nhân vật phụ, quái và ba trùm dựng từ bộ hình của người chơi (F40, `tools/art_src/user_set/`); thú chồi xanh và hiệu ứng lửa là SpriteCanvas (CC0); nền và đạo cụ sinh bằng `tools/make_forest_art.py`; nhạc và tiếng hiệu ứng tổng hợp bằng Web Audio, chưa phải bản thu. Nhạc F29 soạn theo luật hòa âm và đo bằng máy, chưa có người nghe xác nhận.
- **Độ khó đường đi chưa có số đo người chơi:** người máy dò đường chứng minh mọi chỗ tới được (F23-TC-09), không chứng minh vừa tay.
- **Cân bằng bùa và rèn mới tính trên giấy:** tổng bụi mơ kiểm bằng phép cộng (F26-TC-06), máu trùm tăng theo ước lượng; chưa có người chơi xác nhận.
- **Ít nội dung để ở lại lâu:** hai khu, hai trùm, sáu loại quái.
- **Chưa có menu chính:** màn tiêu đề chỉ có nút bắt đầu; chơi lại từ đầu bằng `?newgame=1`.
- **Phím gợi ý (H) chưa dùng;** đổi nút tay cầm và nút cảm ứng chưa làm (F13 chỉ bàn phím).
- **Đã biết chưa chứng minh:** F17-TC-03 (CI thất bại có kiểm soát) được kiểm ở PR của F19, xem `docs/features/f17-ci-shard/validation.md`.

## 6. Ngoài phạm vi (không làm trong slice)

Khu 4–6 và các trùm của chúng, trùm cuối, câu cá, máy hát, hậu game, NPC có hội thoại (Bà Rêu và Kiếm khách ở F22 chỉ đứng cảnh), các kỹ năng khác ngoài Cánh Đom Đóm, Bước Sương, Dây Leo Đom Đóm và Ghe Giấy, dịch tiếng Anh. Chỗ chừa theo `docs/architecture/architecture.md` §10. Mở rộng ra ngoài slice cần sửa `AGENTS.md` và có sự đồng ý riêng của người dùng.
