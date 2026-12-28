# Validation F17

| Mã | AC | Kiểm gì | Kết quả |
| --- | --- | --- | --- |
| F17-TC-01 | AC2 | `--list --shard=i/4` (i = 1..4): hợp = 71 ca, mỗi ca đúng một lần, khớp `--list` đầy đủ | ✅ cục bộ (21/16/19/15) |
| F17-TC-02 | AC1, AC3 | Workflow trên PR #29: `check`, `e2e (1..4)`, `test` đều xuất hiện và xanh; tổng ~6,5 phút (xem Ghi chú) | ✅ CI thật (AC4 phần artifact khi đỏ chưa thử, xem TC-03) |
| F17-TC-03 | AC3, AC4 | Thất bại có kiểm soát: `test` đỏ, shard khác chạy xong, artifact có mặt | ✅ đã chứng minh ở F19-TC-06 (PR #31): `test` đỏ, shard khác chạy xong, artifact `e2e-results-4` có mặt |
| F17-TC-04 | AC5 | typecheck, lint, Vitest cục bộ xanh; e2e đủ 71 ca (không đổi) | ✅ |
| F17-TC-05 | AC6 | AGENTS.md có lệnh `--shard` và mô tả CI | ✅ |
| F17-TC-30 | AC7 | Theo dõi thời gian thật từng shard qua vài PR | ⏳ Kiểm tay |

## Ghi chú

- Mục tiêu thời gian (AC1) chỉ đo được trên CI thật; kết quả sẽ ghi vào đây sau khi PR chạy.
- Tên check `test` được giữ bằng job tổng hợp. Tôi không đọc được branch protection (token 403), nên chưa biết quy tắc nào gắn với tên check.

## Số đo trên CI thật (PR #29, 28/12)

Tổng từ lúc bắt đầu đến khi `test` xanh: **~6,5 phút** (trước đó ~22 phút, F16) → đạt AC1 (< 12 phút).

| Job | Thời gian |
| --- | --- |
| `check` | ~0,6 phút |
| `e2e (1)` | ~4,5 phút |
| `e2e (2)` | ~2,1 phút |
| `e2e (3)` | ~5,1 phút |
| `e2e (4)` | ~6,3 phút |
| `test` (tổng hợp) | vài giây |

Shard lệch nhau (2,1 đến 6,3 phút, hơn 2× giữa shard 2 và shard 4) nên theo AC7 có thể chỉnh cách chia sau vài PR nữa. Tên check `test` vẫn có mặt như cũ; chưa rõ branch protection có quy tắc nào gắn với tên check.
