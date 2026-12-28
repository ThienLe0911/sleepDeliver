# Validation F16

| Mã | AC | Kiểm gì | Kết quả |
| --- | --- | --- | --- |
| F16-TC-01 | AC1 | `auto_quality.json` hợp lệ; `validate()` bắt từng lỗi | ✅ Vitest |
| F16-TC-02 | AC2 | `FrameMonitor`: nhanh không kích hoạt; chậm đủ cửa sổ tắt đúng thứ tự; cooldown; ân hạn; khung lạc bị bỏ; skip/pin; nhớ đã tắt; hết danh sách | ✅ Vitest |
| F16-TC-03 | AC3 | `withoutEffects`; `urlForcedEffects` | ✅ Vitest |
| F16-TC-04 | AC4 | `Settings` nạp/lưu/lọc `autoEffects`, `autoOff` | ✅ Vitest |
| F16-TC-05 | AC8 | Mô hình menu: ô tự giảm, danh sách đã tự tắt | ✅ Vitest |
| F16-TC-06 | AC5 | Phòng nghệ thuật chậm: `bloom` tự tắt, `autoOff` lưu, không tải lại | ✅ Playwright |
| F16-TC-07 | AC6, AC7 | Bật tay thoát danh sách; bỏ chọn ô xóa `autoOff` và bật lại `bloom`; `?autofx=0` không tắt | ✅ Playwright |
| F16-TC-08 | AC9 | Toàn bộ test hiện có xanh; lint `no-magic-numbers` sạch | ✅ (xem lần chạy toàn bộ) |
| F16-TC-30 | AC10 | Thử trên iPhone: hiệu ứng nào bị tắt, có mượt hơn không, ngưỡng hợp lý không | ⏳ Kiểm tay |

## Ghi chú

- `delta` Phaser bị làm mượt về ~16,7 ms kể cả khi vẽ chậm (đo thật: median = max = 16,7 ms ở phòng nghệ thuật render phần mềm), nên bộ đo dùng hiệu `time` giữa hai lần `update`.
- `ignoreFrameMs` = 1000 (không phải 250): render phần mềm cho khung ~500 ms, nếu bỏ chúng thì bộ đo không bao giờ kích hoạt.
- Ngưỡng/thứ tự là giá trị khởi đầu; chỉnh trong `data/visuals/auto_quality.json` sau khi chơi thử trên iPhone.
