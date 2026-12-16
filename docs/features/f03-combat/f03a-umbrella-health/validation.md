# F3a — Validation

- Trạng thái: **Đã duyệt** (Claude duyệt theo ủy quyền của người dùng, 2026-12-16); chưa chạy.
- Spec: [spec.md](spec.md). Tasks: [tasks.md](tasks.md).
- Cột "Loại": **Tự động** = Vitest hoặc Playwright; **Kiểm tay** = người chạy theo bước và ghi kết quả. Ca kiểm tay không được coi là đạt khi chưa chạy.
- Mã ca: `F3A-TC-NN`; tên test chứa mã. 1 tick = 1/60 s. Test dùng tuning dựng trong test (ví dụ combo: đòn 1 startup 0.1, active 0.1, recovery 0.2; `attackBufferS` 0.2; `maxHealth` 5; `invulnerableAfterHitS` 1.0).

## Ca kiểm thử

| Mã | AC / BR | Điều kiện / input | Kết quả mong đợi | Loại | Task |
| --- | --- | --- | --- | --- | --- |
| F3A-TC-01 | AC1 | Nạp `combat_tuning.json` thật | Hợp lệ | Tự động | T1 |
| F3A-TC-02 | AC1, BR6 | Mỗi trường sai: `maxHealth` 0 và 2,5; thời gian âm; `attacks` 2 phần tử; `damage` 0; `reachPx` 0; `hitStopS` 0,3; `shakeStrength` âm; `dummy.attack.intervalS` ≤ `telegraphS + activeS` | Mỗi ca báo lỗi nêu đúng tên trường | Tự động | T1 |
| F3A-TC-03 | AC2 | `damage(1)` trên máu 5 | Mất 1, còn 4, bất khả xâm phạm bắt đầu | Tự động | T2 |
| F3A-TC-04 | AC2 (biên) | Đang bất khả xâm phạm, `damage(1)`; sau `invulnerableAfterHitS` thì `damage(1)` | Lần đầu mất 0; lần sau mất 1 | Tự động | T2 |
| F3A-TC-05 | AC2 (biên) | Máu 1, `damage(5)`; rồi `damage(1)` khi đã 0; `heal(99)` | Còn 0, `isDead`; không âm; hồi kẹp ở `max` | Tự động | T2 |
| F3A-TC-06 | AC2 | `damage(1, 0.5)`; `damage(3, 0.5)`; `damage(0, 1)` | Mất 1 (làm tròn lên, tối thiểu 1); mất 2; mất 0 | Tự động | T2 |
| F3A-TC-07 | AC3 | Hitbox Lam hướng phải và hướng trái, hình nộm ở hai phía | Chỉ trúng hình nộm ở đúng phía mặt; hình nộm ngoài tầm không trúng | Tự động | T2 |
| F3A-TC-08 | AC3, BR3 | Cùng một `swingId` qua 5 tick *active*; hitbox đồng phe; vung mới | Trúng đúng 1 lần; đồng phe không trúng; vung mới (`swingId` khác) trúng lại | Tự động | T2 |
| F3A-TC-09 | AC4 | Bấm `attack` đứng yên | Vào `attack_1`; hitbox không có trong *startup*, có đúng trong *active* (tick đầu *active* trúng, BR7), không có trong *recovery* | Tự động | T3 |
| F3A-TC-10 | AC4 | Bấm đúng nhịp trong *recovery* của đòn 1, rồi đòn 2 | 1 → 2 → 3, mỗi đòn gây `damage` theo bảng `attacks` (1, 1, 2) | Tự động | T3 |
| F3A-TC-11 | AC4 (biên) | Bấm trong *active* (đòn 1) | Lệnh được giữ trong buffer, nối sang đòn 2 ngay khi vào *recovery* | Tự động | T3 |
| F3A-TC-12 | AC4 (biên) | Bấm sau khi *recovery* hết (muộn) | Về `idle` trước, bấm mới vào `attack_1` (không nhảy cóc sang đòn 2) | Tự động | T3 |
| F3A-TC-13 | AC4 (biên) | Bấm liên tục trong và sau đòn 3 | Đòn 3 xong về `idle`/`fall`; không có đòn 4 | Tự động | T3 |
| F3A-TC-14 | AC4 | Đang `hurt` hoặc `dead`, bấm `attack` | Không vào `attack_*` | Tự động | T3 |
| F3A-TC-15 | AC4 | Vào đòn khi đang nhảy; vào đòn đứng yên | Vẫn vào được; Lam lao tới `stepPxS` × thời gian lao đúng hướng mặt; hướng không đổi giữa đòn dù bấm ngược | Tự động | T3 |
| F3A-TC-16 | AC5 | Đòn trúng với `hitStopS` 0,05 | Mô phỏng chiến đấu đứng yên đúng 3 tick; sau đó chạy tiếp (không treo) | Tự động | T4 |
| F3A-TC-17 | AC5 (biên) | Hai đòn trúng liên tiếp, cái sau ngắn hơn | Bộ đếm lấy max, không cộng dồn | Tự động | T4 |
| F3A-TC-18 | AC5 | `cameraShakeRequested(6, 0.18)` | Độ lệch luôn ≤ 6 px; giảm đơn điệu về 0 sau 0,18 s; cùng chuỗi tick cho cùng chuỗi lệch | Tự động | T4 |
| F3A-TC-19 | AC5 (biên) | Rung mạnh rồi rung yếu chồng lên | Lấy cái mạnh hơn đến khi hết; không cộng | Tự động | T4 |
| F3A-TC-20 | AC6 | Đòn hình nộm trúng Lam | Mất 1 máu; vào `hurt` đúng `hurtStunS`; bị hất lùi ngược hướng đòn; bất khả xâm phạm | Tự động | T5 |
| F3A-TC-21 | AC6 (biên) | Đòn thứ hai trúng trong lúc bất khả xâm phạm | Không mất máu, không vào `hurt` lần nữa | Tự động | T5 |
| F3A-TC-22 | AC6, BR5 | Lam mất hết máu | Vào `dead`; `playerDied` phát đúng 1 lần; sau `deathDurationS` về điểm xuất hiện, máu đầy, bất khả xâm phạm | Tự động | T5 |
| F3A-TC-23 | FR7 | Đánh hình nộm tới hết máu | Nằm xuống `down`; sau `resetAfterS` hồi đầy máu; trong lúc `down` không nhận đòn | Tự động | T5 |
| F3A-TC-24 | FR7 | Hình nộm `attacks: true` | Cứ `intervalS` báo hiệu `telegraphS` rồi hitbox sống đúng `activeS` về phía Lam đã đối mặt; không vung khi `attacks: false` | Tự động | T5 |
| F3A-TC-25 | AC7 | Nạp `f02a_test_room` và `f01b_test_room` | Hợp lệ; có `dummies`; phòng cũ không có trường này vẫn nạp được | Tự động | T6 |
| F3A-TC-26 | AC7 | Playwright `?room=plain`: bấm J gần hình nộm | Máu hình nộm giảm; hit-stop và rung xảy ra (đọc qua móc `__game.combat`) | Tự động | T6 |
| F3A-TC-27 | AC7 | Playwright: đứng trong tầm hình nộm có đòn | Lam mất máu, vào `hurt`, rồi hồi sinh sau khi hết máu; test F0W, F1, F2 vẫn xanh; build dưới 3 MB | Tự động | T6 |
| F3A-TC-30 | US1–US4 | **Kiểm tay** trên iPhone 17.5 (nút ✦) và máy tính (J): chém combo 3 đòn vào hình nộm; thử bấm sớm, đúng nhịp, muộn; để hình nộm đánh vào Lam | Combo có "chắc tay" không (hit-stop, rung có quá nhẹ hay quá tay không); cửa sổ nối đòn có dễ không; hất lùi và bất khả xâm phạm có công bằng không; số nào cần chỉnh | Kiểm tay | T6 |
