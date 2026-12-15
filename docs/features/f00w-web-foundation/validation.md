# F0W — Validation

Trạng thái: **Chưa chạy**.

| Mã        | AC       | Cách kiểm                                                                                     | Loại     | Kết quả   |
| --------- | -------- | --------------------------------------------------------------------------------------------- | -------- | --------- |
| F0W-TC-01 | AC1      | `npm ci && npm run build`; đo gzip của `dist/` < 3 MB                                         | Tự động  | Chưa chạy |
| F0W-TC-02 | AC2      | Playwright: có màn bắt đầu, bấm xong thấy `ui.boot.title` tiếng Việt                          | Tự động  | Chưa chạy |
| F0W-TC-03 | AC2      | Playwright: đổi viewport 1280×720, 800×800, 2560×1080; canvas luôn 16:9, nằm giữa             | Tự động  | Chưa chạy |
| F0W-TC-04 | AC3      | Vitest: 11 action × phím và nút tay cầm                                                       | Tự động  | Chưa chạy |
| F0W-TC-05 | AC3      | Vitest: `justPressed` đúng một tick; deadzone 0,2                                             | Tự động  | Chưa chạy |
| F0W-TC-06 | AC4      | Vitest: 11 sự kiện đúng tham số; gỡ đăng ký                                                   | Tự động  | Chưa chạy |
| F0W-TC-07 | AC5      | Vitest: JSON sai bị từ chối kèm tên file và trường                                            | Tự động  | Chưa chạy |
| F0W-TC-08 | AC6      | Vitest: thứ tự exit/enter, hàng đợi, forceReenter, một lần mỗi tick; đột biến bị bắt          | Tự động  | Chưa chạy |
| F0W-TC-09 | AC7      | Fixture: số thô và đọc phím trực tiếp làm lint đỏ; mã nền xanh                                | Tự động  | Chưa chạy |
| F0W-TC-10 | AC7      | CI xanh trên nhánh                                                                            | Tự động  | Chưa chạy |
| F0W-TC-11 | AC1, AC2 | Kiểm tay: mở link artifact trên Chrome và trên điện thoại hoặc Safari, bấm bắt đầu, thấy nhãn | Kiểm tay | Chưa chạy |
