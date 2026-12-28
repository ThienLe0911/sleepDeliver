# Tasks F17

- Trạng thái: **Đã duyệt** (Claude, theo ủy quyền của người dùng).
- Blast radius: `.github/workflows/ci.yml` (viết lại: `check`, `e2e` ma trận 4 shard, `test` tổng hợp), `AGENTS.md` (+lệnh `--shard`), chú thích trong `playwright.config.ts`, docs. Không đổi `src/`, test hay hành vi `npm run e2e` cục bộ. `pages.yml` không đổi.

## T1. Workflow: job `check` ✅
## T2. Workflow: job `e2e` ma trận 4 shard, `fail-fast: false`, artifact khi đỏ ✅
## T3. Workflow: job tổng hợp `test` (giữ tên check) ✅
## T4. AGENTS.md + chú thích config ✅
## T5. Kiểm cục bộ: hợp 4 shard = 71 ca, không trùng (F17-TC-01) ✅; typecheck/lint/test xanh (F17-TC-04) ✅
## T6. Kiểm trên CI thật qua PR (F17-TC-02): ghi thời gian từng job. Chờ PR.
## T7. F17-TC-03 (thất bại có kiểm soát): chưa làm; cần người dùng đồng ý riêng khi mở PR (không đẩy nhánh khác ngoài `feature/f00-foundation-6hfe00`).
