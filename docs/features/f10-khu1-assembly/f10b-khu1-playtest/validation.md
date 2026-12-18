# Validation F10b

| Mã | AC | Ca | Kỳ vọng | Loại | Task |
| --- | --- | --- | --- | --- | --- |
| F10B-TC-01 | AC2,AC3 | `pathReachability` với tuning thật và dữ liệu giả (khe quá rộng, bệ quá cao) | Tính đúng khả thi; khe vượt nhảy nhưng trong Bước Sương nhận ra là "chỉ Bước Sương" | Tự động | T1 |
| F10B-TC-02 | AC1 | Bản đồ thật | 7 phòng, 2 ghế, 5 thư (mỗi lá một lần), mỗi loại quái ≥ 2 phòng, đúng 1 boss, không `idle_test` | Tự động | T1, T3 |
| F10B-TC-03 | AC1 | Từng phòng R1–R6 qua `loadRoom` | Hợp lệ; `kind` quái tồn tại; đèn có id duy nhất (ngân sách đèn do `maxLights` cắt theo khoảng cách); `cameraZones` hợp lệ | Tự động | T2, T3 |
| F10B-TC-04 | AC2,AC3 | Đường chính R1 → đấu trường; khe của `letter_umbrella` | Đường chính khả thi không cần Bước Sương; thư bí mật cần Bước Sương | Tự động | T3 |
| F10B-TC-05 | AC4,AC5 | e2e: R1 → R3, ngồi ghế, tải lại; boss đang đánh không đổi phòng được; hạ boss, quay lại R4 lấy thư | Đúng từng bước | Tự động (e2e) | T4 |
| F10B-TC-30 | AC6 | Chơi trọn Khu 1 trên iPhone 15–20 phút, theo `playtest.md` | Cinematic (parallax, đèn, DOF giả, quán tính camera, letterbox ở boss); khu chìm vào giấc ngủ (màu, nhạc, mưa, quái hiền); combat cốt lõi (combo, parry, đèn lồng, ngủ thiếp); thời gian và số lần chết ghi lại | Kiểm tay | T6 |
