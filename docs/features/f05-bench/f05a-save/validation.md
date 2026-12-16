# Validation F5a

| Mã | AC | Ca | Kỳ vọng | Loại | Task |
| --- | --- | --- | --- | --- | --- |
| F5A-TC-01 | AC1 | `validateSave` từng trường sai | Báo đúng tên trường | Tự động | T1 |
| F5A-TC-02 | AC3 | `migrate` version cũ / lớn hơn | Cũ được nâng; lớn hơn bị từ chối | Tự động | T1 |
| F5A-TC-03 | AC1 | `GameState.export` → `import` | Giống hệt; trường thiếu dùng mặc định | Tự động | T2 |
| F5A-TC-04 | AC2 | `save` → `load` bằng store bộ nhớ | Trả đúng; chưa có ⇒ `null` | Tự động | T3 |
| F5A-TC-05 | AC3 | JSON hỏng / thiếu trường | `null`, không ném | Tự động | T3 |
| F5A-TC-06 | AC5 | Store ném lỗi khi ghi | `save` không ném | Tự động | T3 |
| F5A-TC-07 | AC4 | `?newgame=1` xóa save | Sau khi vào game save rỗng | Tự động (e2e) | T4 |
| F5A-TC-08 | AC2 | Tải lại trang sau khi có save | Trạng thái được nạp (đủ khi F5b có ghế) | Tự động (e2e) | T4 |
