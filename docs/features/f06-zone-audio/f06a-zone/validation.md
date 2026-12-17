# Validation F6a

| Mã | AC | Ca | Kỳ vọng | Loại | Task |
| --- | --- | --- | --- | --- | --- |
| F6A-TC-01 | AC1 | `ZoneData` thật hợp lệ; trường sai/thiếu | Báo đúng tên trường | Tự động | T1 |
| F6A-TC-02 | AC1 | Chuyển trạng thái đủ vòng | RESTLESS → TRANSITIONING → ASLEEP; blend 0 → smoothstep → 1 | Tự động | T2 |
| F6A-TC-03 | AC1 | `beginTransition` ngoài RESTLESS; khu lạ | Bỏ qua, không ném | Tự động | T2 |
| F6A-TC-04 | AC1 | `forceState` | Blend 0/1 đúng, không cần step | Tự động | T2 |
| F6A-TC-05 | AC2 | Sự kiện | `zoneStateChanged` đúng from/to một lần; `zoneBlendChanged` mỗi tick đang chuyển; blend cuối 1 | Tự động | T2 |
| F6A-TC-06 | AC5 | `export` / `import` | Giữ trạng thái; TRANSITIONING → ASLEEP; không phát sự kiện khi import | Tự động | T2 |
| F6A-TC-07 | AC3 | Công thức màu đèn, alpha và số hạt mưa theo blend | Đúng ở 0, 0,5, 1 | Tự động | T3 |
| F6A-TC-08 | AC4 | Vào TRANSITIONING | Mọi quái còn sống thành `asleep`; quái `dozing` giữ nguyên | Tự động | T4 |
| F6A-TC-09 | AC5 | Ngồi ghế | `GameState.zones` ghi đúng; nạp ASLEEP không phát cảnh chuyển | Tự động | T4 |
| F6A-TC-10 | AC6 | `?zone=asleep` | Quái `asleep` ngay, blend 1, LUT blend 1 | Tự động (e2e) | T4 |
| F6A-TC-11 | AC6 | `?zone=transition` | Sau vài giây blend tăng dần tới 1, quái thành `asleep` | Tự động (e2e) | T4 |
| F6A-TC-30 | — | Xem cảnh chuyển khu | Màu, đèn, mưa chuyển mượt trong ~8 s; quái ngủ | Kiểm tay | T4 |
