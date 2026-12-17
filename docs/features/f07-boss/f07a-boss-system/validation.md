# Validation F7a

| Mã | AC | Ca | Kỳ vọng | Loại | Task |
| --- | --- | --- | --- | --- | --- |
| F7A-TC-01 | AC1 | Dữ liệu thật; id pattern lạ; ngưỡng pha không giảm; timeline rỗng; số âm | Báo đúng tên trường | Tự động | T1 |
| F7A-TC-02 | AC2 | `BossClock` 600 tick | `tickIndex` = 10 (secondS 1), `justTicked` đúng tick | Tự động | T2 |
| F7A-TC-03 | AC3 | Vòng: trước/đúng/sau cửa sổ | Hại chỉ trong `activeS` từ nhịp `tạo + telegraphTicks` | Tự động | T3 |
| F7A-TC-04 | AC3 | Vòng khóa x của Lam lúc tạo | Lam chạy đi sau đó thì vòng không đuổi | Tự động | T3 |
| F7A-TC-05 | AC4 | Timeline tuần tự, lặp | Thứ tự pattern đúng | Tự động | T4 |
| F7A-TC-06 | AC4 | Máu rơi qua ngưỡng pha 2 | `abort`, dọn hazard, `onPhaseChanged('phase2')` một lần | Tự động | T4 |
| F7A-TC-07 | AC5 | Lam đánh boss, vòng trúng Lam (qua `CombatWorld`) | Boss mất máu; Lam mất máu | Tự động | T4 |
| F7A-TC-08 | AC6 | `CinematicDirector`: nội suy, tổng 4–6 s; shot sai độ dài bị từ chối | Đúng khung ở mốc | Tự động | T5 |
| F7A-TC-09 | AC6 | `ActionInput.setLocked` | Khóa thì mọi action false, nhả thì lại bình thường | Tự động | T5 |
| F7A-TC-10 | AC6,AC7 | `BossFight`: waiting→intro→fighting, letterbox, khóa, chết→reset | Đúng trạng thái và sự kiện | Tự động | T6 |
| F7A-TC-11 | AC5–AC8 | e2e: vào cửa đấu trường, intro, đánh được boss, vòng hiện | Boss `fighting`, máu giảm | Tự động (e2e) | T7 |
| F7A-TC-30 | — | Chơi trận pha 1 trên iPhone | Cú máy mượt, vòng đọc được theo nhịp, thanh máu rõ, nhạc căng | Kiểm tay | T7 |
