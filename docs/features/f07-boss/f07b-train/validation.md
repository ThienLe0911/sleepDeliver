# Validation F7b

| Mã | AC | Ca | Kỳ vọng | Loại | Task |
| --- | --- | --- | --- | --- | --- |
| F7B-TC-01 | AC1 | Dữ liệu thật; trường sai/thiếu | Báo đúng tên trường | Tự động | T1 |
| F7B-TC-02 | AC1 | `TrainSet`: toa, `carIndexAt`, điểm hồi, toa cuối đứng | Đúng tọa độ | Tự động | T2 |
| F7B-TC-03 | AC2 | Rơi khỏi toa 2 | −1 máu, về giữa toa 2, một lần | Tự động | T2 |
| F7B-TC-04 | AC2 | Rơi lúc bất khả xâm phạm | Đặt lại nhưng không mất máu | Tự động | T2 |
| F7B-TC-05 | AC3 | Cột: nhảy qua / đứng yên; gầm cầu: đứng yên / nhảy | Trúng đúng ca cần trúng | Tự động | T3 |
| F7B-TC-06 | AC3 | Lịch sinh chướng ngại, `finished` khi hết | Đúng thời điểm và thứ tự | Tự động | T3 |
| F7B-TC-07 | AC4,AC5 | `BossFight` chuyển pha 2 | Dời đúng chỗ, khóa/nhả, letterbox bật/tắt | Tự động | T4 |
| F7B-TC-08 | AC4,AC5 | e2e: ép máu boss ≤ 50% | Pha 2, Lam trên tàu, `phase2` | Tự động (e2e) | T4 |
| F7B-TC-30 | — | Chơi pha 2 trên iPhone | Cuộn nhanh, đọc được chướng ngại, rơi khỏi tàu công bằng | Kiểm tay | T4 |
