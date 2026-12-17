# Validation F7c

| Mã | AC | Ca | Kỳ vọng | Loại | Task |
| --- | --- | --- | --- | --- | --- |
| F7C-TC-01 | AC1 | Boss hết máu | `defeated`, hazard dọn, clock dừng, `onDefeated` một lần | Tự động | T1 |
| F7C-TC-02 | AC1 | Lam chết sau khi boss thua, hồi sinh | Boss vẫn thua | Tự động | T1 |
| F7C-TC-03 | AC3 | `mist_step`: quãng đường, thời gian, giữ độ cao | Đúng data | Tự động | T2 |
| F7C-TC-04 | AC3 | Lướt vào tường | Dừng ở tường | Tự động | T2 |
| F7C-TC-05 | AC3 | Hồi chiêu, lướt trên không 1 lần, hồi lại khi chạm đất | Đúng | Tự động | T2 |
| F7C-TC-06 | AC4 | Chưa có kỹ năng bấm `dash` | Không đổi state | Tự động | T2 |
| F7C-TC-07 | AC5 | Nút cảm ứng 💨 | Chỉ hiện khi có kỹ năng | Tự động | T3 |
| F7C-TC-08 | AC2,AC4 | `bossDefeated` → khu TRANSITIONING, kỹ năng có; ngồi ghế lưu; nạp lại còn | Đúng | Tự động | T4 |
| F7C-TC-09 | AC1–AC4 | e2e: thắng boss (ép máu), khu chuyển, lướt được | Đạt | Tự động (e2e) | T4 |
| F7C-TC-30 | — | Chơi hết trận trên iPhone: thắng, khu dịu lại, lướt thử | Đồng hồ dừng, mưa phùn, đèn ấm, Bước Sương cảm giác tốt | Kiểm tay | T4 |
