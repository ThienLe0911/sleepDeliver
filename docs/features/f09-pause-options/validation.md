# Validation F9

| Mã | AC | Ca | Kỳ vọng | Loại | Task |
| --- | --- | --- | --- | --- | --- |
| F9-TC-01 | AC1 | Mặc định; lưu rồi nạp lại | Giá trị khớp `settings_tuning.json`; nạp lại giữ nguyên | Tự động | T1 |
| F9-TC-02 | AC1 | JSON hỏng; kiểu sai; âm lượng −1 và 3; tên hiệu ứng lạ; `settings_tuning.json` sai | Không lỗi, dùng mặc định / kẹp 0..1 / bỏ tên lạ; loader báo đúng tên trường | Tự động | T1 |
| F9-TC-03 | AC4 | `setUserMusicVolume(0.5)` lúc đứng và lúc ngồi ghế; đổi tiếp | Gain tổng = `masterGain × duck × 0.5`, áp dụng ngay (`atS = now`) | Tự động | T2 |
| F9-TC-04 | AC2 | `PauseController.toggle` hai lần; đang khóa input | Dừng rồi chạy; khóa thì không dừng | Tự động | T3 |
| F9-TC-05 | AC2 | Vòng tick giả: dừng 120 khung rồi tiếp | Số tick không đổi lúc dừng; tiếp thì chỉ chạy thêm đúng số tick của thời gian sau khi tiếp | Tự động | T3 |
| F9-TC-06 | AC3 | `pauseMenuModel` từ `Settings` đủ trường | 2 thanh trượt, Đêm Nhẹ, 8 hiệu ứng, nút Tiếp tục; giá trị khớp `Settings` | Tự động | T4 |
| F9-TC-07 | AC3 | Mọi key `ui.pause.*`, `ui.touch.pause` | Có trong `text.csv`, không rỗng | Tự động | T4 |
| F9-TC-08 | AC2,AC7 | e2e: Esc mở menu, tick đứng yên, Esc đóng | Menu hiện/ẩn; `tickCount` không đổi lúc dừng | Tự động (e2e) | T5 |
| F9-TC-09 | AC3,AC4 | e2e: kéo thanh nhạc | `localStorage` có `musicVolume` mới; backend nhận gain mới | Tự động (e2e) | T5 |
| F9-TC-10 | AC5 | e2e: bật Đêm Nhẹ rồi nhận một đòn; `?gentle=0` thắng | Sát thương đúng hệ số / theo URL | Tự động (e2e) | T5 |
| F9-TC-11 | AC6,AC7 | e2e: tắt `rain` trong menu rồi tải lại; nút ☰ với `?touch=1` | `debug().rainVisible` false; ☰ mở menu | Tự động (e2e) | T5 |
| F9-TC-12 | AC2 | Cú chạm phím/nút ngắn hơn một khung (bấm và nhả trước tick) | Tính là bấm đúng một tick; giữ phím không bấm lại; khóa input bỏ cú chạm | Tự động | T3 |
| F9-TC-30 | — | Chơi trên iPhone | ☰ dễ bấm, thanh trượt kéo được, chữ đọc được, nhạc nhỏ/to ngay, tiếp tục không bị tua | Kiểm tay | T5 |
