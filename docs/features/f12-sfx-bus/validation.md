# Validation F12

| Mã | AC | Kiểm gì | Kết quả |
| --- | --- | --- | --- |
| F12-TC-01 | AC1 | Bank hợp lệ, đủ 12 cue; `validate()` bắt từng lỗi | ✅ Vitest |
| F12-TC-02 | AC1 | Mọi cue id dùng trong `src/` có trong bank | ✅ Vitest |
| F12-TC-03 | AC2 | gain = cue × sfxVolume | ✅ Vitest |
| F12-TC-04 | AC2 | Chặn theo `minIntervalS` và `maxVoices` | ✅ Vitest |
| F12-TC-05 | AC2 | `sfxVolume = 0` không phát; đổi âm lượng có hiệu lực ngay | ✅ Vitest |
| F12-TC-06 | AC3 | Vung đòn, trúng đòn, Lam đau: đúng một cue mỗi sự kiện | ✅ Vitest |
| F12-TC-06b | AC3 | Quái ngủ thiếp phát đúng một lần | ✅ Vitest |
| F12-TC-07 | AC3 | Parry, thư, ghế, boss, chết nối EventBus → đúng cue, một lần (`wireSfxToEventBus`) | ✅ Vitest |
| F12-TC-08 | AC4 | Tiếng hiệu ứng không đụng master nhạc | ✅ Vitest (backend giả); nối dây `GainNode` kiểm bằng đọc code, nghe thử F12-TC-30 |
| F12-TC-09 | AC5 | Menu đổi `sfxVolume` → `SfxPlayer` | ⚠️ Nối trong `MainScene`; kiểm tay |
| F12-TC-10 | AC6, AC7 | Backend thật: vung đòn phát cue; toàn bộ test cũ vẫn xanh | ✅ Playwright |
| F12-TC-30 | AC8 | Nghe thử trên iPhone | ⏳ Kiểm tay: bấm đánh, parry, nhặt thư, ngồi ghế, hạ boss; kéo thanh "Âm lượng hiệu ứng" trong menu |
