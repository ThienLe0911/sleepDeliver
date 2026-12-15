# F0W — Validation

Trạng thái: **TC-01..10 đạt; TC-11 (kiểm tay) chưa chạy**.

| Mã | AC | Cách kiểm | Loại | Kết quả |
| --- | --- | --- | --- | --- |
| F0W-TC-01 | AC1 | `npm ci && npm run build`; đo gzip của `dist/` < 3 MB | Tự động | Đạt (2026-12-15) |
| F0W-TC-02 | AC2 | Playwright: có màn bắt đầu, bấm xong thấy `ui.boot.title` tiếng Việt | Tự động | Đạt (2026-12-15) |
| F0W-TC-03 | AC2 | Playwright: đổi viewport 1280×720, 800×800, 2560×1080; canvas luôn 16:9, nằm giữa | Tự động | Đạt (2026-12-15) |
| F0W-TC-04 | AC3 | Vitest: 11 action × phím và nút tay cầm | Tự động | Đạt (2026-12-15) |
| F0W-TC-05 | AC3 | Vitest: `justPressed` đúng một tick; deadzone 0,2 | Tự động | Đạt (2026-12-15) |
| F0W-TC-06 | AC4 | Vitest: 11 sự kiện đúng tham số; gỡ đăng ký | Tự động | Đạt (2026-12-15) |
| F0W-TC-07 | AC5 | Vitest: JSON sai bị từ chối kèm tên file và trường | Tự động | Đạt (2026-12-15) |
| F0W-TC-08 | AC6 | Vitest: thứ tự exit/enter, hàng đợi, forceReenter, một lần mỗi tick; đột biến bị bắt | Tự động | Đạt (2026-12-15) |
| F0W-TC-09 | AC7 | Fixture: số thô và đọc phím trực tiếp làm lint đỏ; mã nền xanh | Tự động | Đạt (2026-12-15) |
| F0W-TC-10 | AC7 | CI xanh trên nhánh | Tự động | Đạt (CI xanh, PR #5) |
| F0W-TC-11 | AC1, AC2 | Kiểm tay: mở link artifact trên Chrome và trên điện thoại hoặc Safari, bấm bắt đầu, thấy nhãn | Kiểm tay | Chưa chạy |

## Ghi chú chạy
- 62 test Vitest + 5 test Playwright xanh; `npm run lint` và `tsc --noEmit` sạch.
- Đột biến TC-08: bỏ `forceReenter` và bỏ hàng đợi đều làm test đỏ (ca hàng đợi cần thêm ca kiểm thứ tự lịch sử/onChanged mới bắt được).
- Spec FR6 ghi "một lần mỗi tick"; thực hiện theo BR1–BR5 của F0 (hàng đợi xử lý tuần tự, không đệ quy), không giới hạn theo tick.
- Playwright dùng `PW_CHROMIUM_PATH` khi máy không tải được trình duyệt riêng của Playwright (container này dùng `/opt/pw-browsers/chromium`).
- F0W-TC-12 (thêm sau M1): nút cảm ứng trên iPhone. Playwright giả lập iPhone 14 Pro Max nằm ngang trên Chromium: đạt. Chưa kiểm trên Safari iOS thật.
