# Spec F20 — Hình dáng nhân vật, quái, trùm và Bơ

- Trạng thái: **Đã duyệt** (người dùng chọn "Merge và làm hình" sau lần chơi thử đầu; ủy quyền chung "thực hiện đến khi hoàn thành", tự duyệt trong phạm vi slice).
- Nguồn: phản hồi chơi thử 2026-12-28 ("nhân vật chính và quái chưa có hình dáng cụ thể"); GDD §Nhân vật (Lam: áo mưa vàng sờn, ô giấy dầu, đèn lồng; Bơ: đom đóm hình mèo), §Các khu vực > 1. Ga Tàu Mưa (Quạ Ô Rách, Bầy Vé Lạc, Hành Khách Đợi Mãi, Người Soát Vé Không Mặt có mặt là đồng hồ nhà ga); business_overview §3 (cảm giác cinematic).

## Bối cảnh (Discovery)

- Hiện Lam, quái, trùm vẽ bằng `Rectangle` một màu (`main_scene.ts` `body`, `enemyViews`; `boss_view.ts` `body`, `face`, `hand`), Bơ bằng một `Arc`. Màu hiện đóng vai trạng thái: nháy trắng khi trúng đòn, xanh khi ngủ thiếp, vàng cảnh báo (Hành Khách), mờ dần khi tan.
- Vật lý, hitbox, va chạm đều dựa trên `body` (hình chữ nhật) trong mô phỏng. **Hình vẽ không được đổi hitbox.**
- ADR 003 yêu cầu sprite đi cặp albedo + normal; các thực thể này hiện là hình Phaser vẽ trực tiếp, không phải sprite nên ADR không áp dụng; tài nguyên tranh thật (họa sĩ) là việc riêng, chừa chỗ.
- Luật ESLint `no-magic-numbers` bắt số thô trong mã: mọi tọa độ hình dạng phải nằm trong `data/`.

## Quyết định

- **Q1. Vẽ bằng dữ liệu.** Mỗi nhân vật là danh sách "bộ phận" (đa giác, hình elip, chữ nhật) ghi trong `data/visuals/figures.json`, tọa độ theo tỉ lệ khung thân (`body.w`, `body.h`), có thể kèm hoạt họa đơn giản (lắc, nhấp nhô, nhịp thở, xoay) gắn với trạng thái (chạy, đánh, đỡ, đèn lồng, đứng). Không có số tọa độ trong mã.
- **Q2. Mô hình thuần, vẽ bằng Phaser.** `FigureModel` (thuần, test bằng Vitest) tính các đa giác (điểm, màu, alpha) từ định nghĩa + thời gian + chuyển động; `FigureView` (Phaser `Graphics`) chỉ tô lại mỗi khung. Hướng nhìn lật trục x.
- **Q3. Giữ nguyên logic trạng thái màu.** Các `Rectangle` cũ vẫn còn nhưng ẩn (không vẽ, không bỏ vì code đồng bộ vị trí và màu đang dùng): màu và alpha của chúng được đọc để nhuộm và làm mờ hình mới (nháy trúng đòn, xanh ngủ, vàng cảnh báo, tan dần), nên không đổi luật nào.
- **Q4. Phạm vi nhân vật:** Lam, Quạ Ô Rách, Bầy Vé Lạc (thân lõi; các vé xoáy giữ nguyên), Hành Khách Đợi Mãi, Người Soát Vé Không Mặt (mặt là đồng hồ, kim giây giữ nguyên), Bơ (đom đóm hình mèo: tai, đuôi, cánh sáng). Hình đồ vật khác (ghế, thư, hình nộm) ngoài phạm vi.
- **Q5. Chỉ là hình minh họa vẽ bằng mã,** đủ nhận ra nhân vật và hướng nhìn. Tranh thật thay sau bằng sprite theo ADR 003 (ngoài phạm vi F20).
- **Q6. Không đổi hitbox, kích thước thân, thông số gameplay, luật hiệu ứng.** Hậu kỳ và ánh sáng giữ nguyên (hình mới là phần Phaser thường, không có normal map; ghi vào giới hạn).

## Yêu cầu

- **FR1. Dữ liệu.** `data/visuals/figures.json` (`FigureSet`): `ellipseSegments` và `figures` theo id (`lam`, `crow`, `ticket_swarm`, `passenger`, `boss_conductor`, `bo`). Mỗi figure có `parts[]`: `id`, `shape` (`rect`, `ellipse`, `poly`), `x`, `y`, `w`, `h` (tỉ lệ), `points` (cho `poly`), `color` (số nguyên hex dạng chuỗi `"#rrggbb"`), `alpha`, `rotDeg`, `pivotX`, `pivotY`, `show` (danh sách trạng thái hiện), `anim` (`kind`: `swing`, `bob`, `pulse`, `spin`; `amp`, `hz`, `phase`, `when`). Có `validate()` báo lỗi theo tên trường (hình lạ, thiếu điểm, màu sai, tần số ≤ 0, `show` lạ). Trạng thái hợp lệ: `still`, `moving`, `free` (không có hành động), `attack`, `guard`, `cast`, `hurt`.
- **FR2. `FigureModel`.** Nhận định nghĩa, kích thước thân, hướng nhìn (±1), thời gian (giây), chuyển động `{ moving: boolean, action: 'none'|'attack'|'guard'|'cast', hurt: boolean }`; trả về danh sách đa giác theo thứ tự vẽ, tọa độ pixel quanh gốc (giữa chân thân). Tất định, thuần.
- **FR3. `FigureView`.** Một `Graphics` cho mỗi nhân vật, tô lại mỗi khung theo vị trí thân, hướng nhìn và chuyển động từ mô phỏng; áp nhuộm và alpha từ hình chữ nhật cũ (Q3); độ sâu như hình cũ; ẩn khi quái `gone`.
- **FR4. Nối vào cảnh.** Lam (chạy, đánh, đỡ, đèn lồng), quái, trùm (`BossView`), Bơ. Hình chữ nhật cũ ẩn bằng `setVisible(false)`.
- **FR5. Hiệu năng.** Số điểm đa giác mỗi nhân vật nhỏ (≤ 64 bộ phận); không cấp phát lớn mỗi khung ngoài danh sách điểm.

## Ngoài phạm vi

Sprite và hoạt cảnh theo khung hình của họa sĩ; normal map cho nhân vật; hình ghế, thư, hình nộm; thêm hoạt cảnh mới ngoài các trạng thái đã có; thay đổi hitbox.

## AC

- **AC1.** `figures.json` hợp lệ và đủ 6 figure.
- **AC2.** `FigureModel` tất định, hoạt họa đúng trạng thái, lật hướng đúng.
- **AC3.** Lam, quái, trùm, Bơ hiển thị bằng hình mới; hình chữ nhật cũ không còn hiện.
- **AC4.** Mọi trạng thái màu cũ (trúng đòn, ngủ, cảnh báo, tan) vẫn nhìn thấy trên hình mới.
- **AC5.** Không đổi hitbox, mô phỏng; mọi test cũ xanh; luật no-magic-numbers xanh.
- **AC6.** Nhìn bằng mắt: nhận ra từng nhân vật.

## Ca kiểm thử

| Mã | AC | Kiểm gì | Loại |
| --- | --- | --- | --- |
| F20-TC-01 | AC1 | `figures.json` nạp được, đủ 6 figure, màu và điểm hợp lệ | Vitest |
| F20-TC-02 | AC1 | validator báo lỗi tên trường: hình lạ, `poly` thiếu điểm, màu sai, `hz` ≤ 0, `show` lạ | Vitest |
| F20-TC-03 | AC2 | cùng đầu vào cho cùng đa giác; `facing` −1 là ảnh gương của +1 | Vitest |
| F20-TC-04 | AC2 | bộ phận `show: ['guard']` chỉ có khi `action: 'guard'`; `anim.when: 'moving'` chỉ chuyển động khi `moving` | Vitest |
| F20-TC-05 | AC2 | hoạt họa `swing` quay đúng biên độ, `bob` nhấp nhô đúng biên độ theo thời gian | Vitest |
| F20-TC-06 | AC3, AC4 | e2e: Phaser có `Graphics` hình mới cho Lam và quái; hình chữ nhật cũ ẩn; nháy trúng đòn đổi màu hình mới | Playwright |
| F20-TC-07 | AC5 | toàn bộ test cũ, lint, e2e xanh | Lệnh + CI |
| F20-TC-30 | AC6 | **Kiểm tay**: chơi Khu 1, nhìn Lam (chạy, đánh, đỡ, đèn), ba loại quái, trùm, Bơ; nhận ra từng thứ; không che hitbox hay gây nhầm | Kiểm tay |

## Rủi ro

- Hình mới có thể đẹp kém mong đợi (không có họa sĩ): chỉnh trong `figures.json` không cần sửa mã; tranh thật thay sau.
- Vẽ lại `Graphics` mỗi khung tốn CPU trên iPhone: số bộ phận nhỏ, đa giác ít điểm; nếu giật thì tắt hoạt họa theo hiệu ứng (F16) trong việc sau.
