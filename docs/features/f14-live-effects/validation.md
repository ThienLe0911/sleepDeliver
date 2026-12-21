# Validation F14

| Mã | AC | Kiểm gì | Kết quả |
| --- | --- | --- | --- |
| F14-TC-01 | AC2 | `changedEffects` trả đúng tập cờ đổi | ✅ Vitest |
| F14-TC-02 | AC3 | `?fx=` thắng Settings; bỏ ép thì theo Settings | ✅ Vitest; e2e F14-TC-02e |
| F14-TC-03 | AC4 | `PostFx.setEnabled` đủ 5 tên, đúng thứ tự | ✅ Vitest |
| F14-TC-04 | AC1, AC2 | Ánh sáng, mưa, làm mờ nền xa tắt/bật ngay, không tải lại, texture mờ về đúng | ✅ Playwright |
| F14-TC-05 | AC1, AC4 | 5 hậu kỳ khớp `postfx.active()` | ✅ Playwright |
| F14-TC-06 | AC5 | Đổi hiệu ứng khi tạm dừng: tick và vị trí Lam không đổi | ✅ Playwright |
| F14-TC-07 | AC6 | Phòng hình khối: đổi hiệu ứng không lỗi | ✅ Playwright |
| F14-TC-30 | AC7 | iPhone: bật/tắt từng hiệu ứng khi chơi; đo giật khi bật "Làm mờ nền xa" lần đầu; bật/tắt nhiều lần không chậm dần | ⏳ Kiểm tay |

## Ghi chú

- AC6 phần "đổi phòng sau khi đổi hiệu ứng thì phòng mới theo `Settings`" dựa vào việc phòng mới luôn dựng từ `Settings` + URL (không có trạng thái riêng); chưa có ca e2e riêng.
- Chưa đo chi phí dựng texture mờ lần đầu trên iPhone.
