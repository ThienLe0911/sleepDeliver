# Spec F17 — CI nhanh hơn: chia e2e thành nhiều job song song

- Trạng thái: **Đã duyệt** (người dùng duyệt spec F17 và ủy quyền duyệt tasks). Nguồn: AGENTS.md §Lệnh/§Test, `.github/workflows/ci.yml`, `playwright.config.ts` (chú thích `workers: 1` trên CI), F16 (lần CI bị hủy vì chạm `timeout-minutes: 15`). Việc kỹ thuật hạ tầng, không đổi gameplay, không đổi mã `src/`, không cần ADR; không thêm sự kiện EventBus.

## Bối cảnh (Discovery)

- Một job `test` chạy tuần tự: `npm ci` → typecheck → lint → Vitest → build → cài Chromium → **toàn bộ e2e (71 ca, 26 file) với `workers: 1`**. Playwright phải chạy một worker trên CI vì render phần mềm (SwiftShader) tranh CPU giữa các worker làm ca camera/ánh sáng quá giờ (chú thích trong `playwright.config.ts`).
- Thời gian CI tăng theo số ca e2e (trên nhánh này): ~10 phút (19/12) → ~11 phút (21/12) → ~15 phút (25/12) → **~22 phút** (28/12, F16). Lần 28/12 đầu bị **hủy** vì chạm giới hạn 15 phút; đã nâng tạm lên 30 phút, nhưng mỗi feature thêm vài ca e2e nữa thì sẽ lại chạm. Mỗi PR chờ ~20 phút trước khi merge.
- Phần nhanh (typecheck, lint, Vitest, build) chỉ vài chục giây đến vài phút; **e2e chiếm gần hết** thời gian.
- Repo công khai nên số phút runner không bị tính; không có branch protection đọc được qua API (403 với token hiện tại), nên chưa rõ có yêu cầu check tên `test` hay không. Phải giữ tên check `test` để không làm vỡ quy tắc đó nếu có.
- Playwright chia theo `--shard=i/N` (theo nhóm test/file, mỗi shard chạy trên **một runner riêng** nên có CPU riêng, không tranh CPU nhau). Đã đo cục bộ bằng `--list`: N=4 cho 21 / 16 / 19 / 15 ca (tổng 71, mỗi ca đúng một lần).

## Quyết định thiết kế

- **Q1. Chia e2e thành ma trận shard** trên các runner riêng, mỗi shard vẫn `workers: 1` (giữ độ ổn định đã có). Mặc định **N = 4**; N là một giá trị trong workflow, đổi một chỗ.
- **Q2. Tách job nhanh khỏi e2e:** job `check` (typecheck, lint, Vitest, build) chạy riêng và song song với các shard e2e (shard tự `build` qua `webServer` của Playwright như hiện nay). Lỗi lint/typecheck báo sớm, không phải chờ e2e.
- **Q3. Giữ tên check `test`:** thêm job tổng hợp `test` (`needs: [check, e2e]`, `if: always()`) thất bại nếu job nào trong `needs` thất bại/bị hủy/bị bỏ qua. Nhờ vậy mọi quy tắc "bắt buộc check `test`" (nếu có) vẫn hoạt động.
- **Q4. Không đổi test, không đổi `workers`, không thêm retry.** Ca phụ thuộc thời gian vẫn là vấn đề riêng; không bỏ/tắt ca nào.
- **Q5. Lưu bằng chứng khi đỏ:** shard nào thất bại thì tải lên `test-results/` (ảnh chụp, log) làm artifact giữ 7 ngày, để chẩn đoán không phải chạy lại cục bộ. Chỉ khi thất bại.
- **Q6. Giới hạn thời gian từng job theo nhu cầu thật:** `check` 15 phút, mỗi shard e2e 20 phút (đủ rộng cho 1/4 tập), job tổng hợp 5 phút. Bỏ giới hạn 30 phút chung.
- **Q7. Không cache Chromium/Playwright trong vòng này** (tránh lỗi cache cũ; thêm sau nếu thấy tốn nhiều). `npm` vẫn cache như hiện nay.
- **Q8. Tài liệu:** AGENTS.md ghi thêm cách chạy một phần e2e (`npm run e2e -- --shard=1/4`) và rằng CI chia 4 shard.

## Yêu cầu

- **FR1.** `.github/workflows/ci.yml`: job `check` (checkout LFS, setup-node, `npm ci`, typecheck, lint, `npm test`, build).
- **FR2.** Job `e2e` với `strategy.matrix.shard: [1, 2, 3, 4]` và `fail-fast: false` (một shard đỏ không hủy các shard còn lại để thấy hết lỗi): checkout LFS, setup-node, `npm ci`, cài Chromium, `npx playwright test --shard=${{ matrix.shard }}/4`. Số 4 lấy từ một biến (`env`/`matrix`) để không lệch giữa chỗ khai báo và chỗ dùng.
- **FR3.** Job `test` tổng hợp như Q3 (tên hiển thị `test`).
- **FR4.** Artifact `e2e-results-<shard>` khi thất bại (Q5).
- **FR5.** `timeout-minutes` theo Q6.
- **FR6.** `playwright.config.ts` không đổi hành vi; chỉ cập nhật chú thích nếu cần (nay "mỗi shard một runner").
- **FR7.** AGENTS.md cập nhật theo Q8.
- **FR8.** Không đổi `npm run e2e` cục bộ: chạy đủ 71 ca như cũ.

## Ngoài phạm vi

Tăng tốc từng ca e2e (giảm timeout chờ, tối ưu render); cache Chromium; đổi sang runner mạnh hơn trả phí; thay `workers: 1`; sửa ca không ổn định; cài đặt branch protection (cần quyền quản trị, ngoài phạm vi của token này); đổi `pages.yml`.

## AC

- **AC1.** Với cùng một lần chạy, thời gian từ lúc push đến lúc có kết quả tổng `test` **dưới ~12 phút** (mục tiêu ≈ 7–9 phút: ~2 phút chuẩn bị + ~5 phút e2e mỗi shard), giảm rõ so với ~22 phút hiện nay.
- **AC2.** Hợp của 4 shard chạy đúng 71 ca, mỗi ca đúng một lần (kiểm bằng `--list --shard=i/4` và số ca đã chạy trong log CI).
- **AC3.** Check có tên `test` vẫn tồn tại và chỉ xanh khi `check` và cả 4 shard xanh; thất bại hoặc bị hủy ở bất kỳ job nào thì `test` đỏ.
- **AC4.** Một shard đỏ không làm các shard khác bị hủy; artifact `e2e-results-<shard>` có mặt khi shard đó đỏ, không có khi xanh.
- **AC5.** Không ca e2e hay unit nào bị bỏ, tắt hay sửa để qua; `npm run e2e` cục bộ vẫn chạy đủ 71 ca.
- **AC6.** AGENTS.md ghi đúng lệnh chạy một phần và mô tả CI mới.
- **AC7 (kiểm tay).** Sau vài PR: ghi lại thời gian thật của từng shard; nếu lệch nhiều (một shard > 2× shard khác) thì chỉnh N hoặc cách chia.

## Ca kiểm thử (sơ bộ; mã cuối ở `validation.md` sau khi duyệt)

| Mã | AC | Kiểm gì | Loại |
| --- | --- | --- | --- |
| F17-TC-01 | AC2 | `npx playwright test --list --shard=i/4` cho i = 1..4: tổng 71, không trùng, không sót so với `--list` đầy đủ | Lệnh cục bộ |
| F17-TC-02 | AC1, AC3, AC4 | Chạy workflow trên PR: các job `check`, `e2e (1..4)`, `test` xuất hiện; `test` xanh khi tất cả xanh; ghi thời gian từng job | CI thật (PR) |
| F17-TC-03 | AC3, AC4 | Thử thất bại có kiểm soát (nhánh thử tạm, một test cố ý đỏ rồi xóa): `test` đỏ, các shard khác vẫn chạy xong, artifact có mặt; nhánh thử không merge | CI thật (nhánh tạm) |
| F17-TC-04 | AC5 | `npm run typecheck`, `lint`, `test`, `e2e` cục bộ vẫn xanh, 71 ca | Lệnh cục bộ |
| F17-TC-05 | AC6 | AGENTS.md có lệnh `--shard` và mô tả CI | Đọc |
| F17-TC-30 | AC7 | Theo dõi thời gian thật qua vài PR | Kiểm tay |

## Rủi ro và công sức

- Công sức nhỏ (khoảng nửa buổi): chủ yếu viết lại một file workflow rồi đo trên CI thật; không thể kiểm hoàn toàn cục bộ.
- **Rủi ro chính:** chia theo số ca không cân theo thời gian (ca art mode nặng hơn ca khối phẳng), nên một shard có thể chậm hơn hẳn; chỉnh N sau khi đo. Thời gian chuẩn bị mỗi runner (checkout LFS, `npm ci`, cài Chromium, ~1,5–2 phút) lặp 4 lần song song, nên không giảm đến 1/4 mà chỉ xuống còn khoảng một phần ba.
- Nếu có quy tắc "check bắt buộc" gắn với tên `test`, Q3 giữ nó; nếu quy tắc gắn với tên khác thì chủ repo cần sửa trong Settings (ngoài quyền của phiên này). Tôi sẽ báo rõ sau lần chạy đầu.
- Đổi workflow chỉ có tác dụng đầy đủ sau khi workflow mới chạy trên PR (chạy lần đầu cũng là lần kiểm F17-TC-02).
- TC-03 tạo nhánh thử tạm đẩy lên remote. Tôi chỉ cần làm khi bạn đồng ý; nếu không muốn nhánh thử, bỏ TC-03 và chỉ tin vào `if: always()` đã đọc kỹ (rủi ro nhỏ hơn nhưng không chứng minh được).

## Câu hỏi chờ duyệt

**Q1–Q8** như trên. Ba điều cần bạn xác nhận:
(a) N = 4 shard (ước tính xuống còn ~7–9 phút), chia theo Playwright `--shard`.
(b) Giữ tên check `test` bằng job tổng hợp (Q3), vì tôi không đọc được cấu hình branch protection.
(c) F17-TC-03: cho phép tôi đẩy một nhánh thử tạm (có test cố ý đỏ) để chứng minh hành vi khi thất bại, rồi xóa nhánh đó; hay bỏ ca này.
