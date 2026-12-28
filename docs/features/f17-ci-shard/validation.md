# Validation F17

| Mã | AC | Kiểm gì | Kết quả |
| --- | --- | --- | --- |
| F17-TC-01 | AC2 | `--list --shard=i/4` (i = 1..4): hợp = 71 ca, mỗi ca đúng một lần, khớp `--list` đầy đủ | ✅ cục bộ (21/16/19/15) |
| F17-TC-02 | AC1, AC3, AC4 | Workflow trên PR: `check`, `e2e (1..4)`, `test`; ghi thời gian | ⏳ chờ PR |
| F17-TC-03 | AC3, AC4 | Thất bại có kiểm soát: `test` đỏ, shard khác chạy xong, artifact có mặt | ⏳ chưa làm (cần đồng ý riêng, xem tasks) |
| F17-TC-04 | AC5 | typecheck, lint, Vitest cục bộ xanh; e2e đủ 71 ca (không đổi) | ✅ |
| F17-TC-05 | AC6 | AGENTS.md có lệnh `--shard` và mô tả CI | ✅ |
| F17-TC-30 | AC7 | Theo dõi thời gian thật từng shard qua vài PR | ⏳ Kiểm tay |

## Ghi chú

- Mục tiêu thời gian (AC1) chỉ đo được trên CI thật; kết quả sẽ ghi vào đây sau khi PR chạy.
- Tên check `test` được giữ bằng job tổng hợp. Tôi không đọc được branch protection (token 403), nên chưa biết quy tắc nào gắn với tên check.
