# Tasks F11

- Trạng thái: **Đã duyệt** (Claude, theo ủy quyền của người dùng 2026-12-19). Test đỏ → code → xanh → lint → chạy lại toàn bộ.
- Blast radius: `eslint.config.js` (thêm 5 thư mục vào khối `no-magic-numbers`); `src/audio/quantize.ts` (+export `SECONDS_PER_MINUTE`), `src/audio/web_audio_backend.ts` (+`OCTAVE_RATIO`, dùng hằng chung), `src/camera/cinematic_director.ts` (+`LAST_SEGMENT_OFFSET`); `tests/unit/tools/lint_rules.test.ts`. Grep: `nextBoundary`, `SECONDS_PER_MINUTE` chỉ dùng trong `src/audio/`. Không đổi giá trị hay `data/`.

## T1. Test khóa luật (đỏ) ✅
F11-TC-01…04 trong `lint_rules.test.ts`; 5 ca TC-01 đỏ trước khi đổi cấu hình.

## T2. Mở luật và đặt tên hằng ✅
Thêm 5 thư mục vào `eslint.config.js`; sửa bốn vi phạm bằng hằng có tên. Chạy lại: typecheck, lint, Vitest (672 xanh), build, e2e (CI).

## T3. Docs ✅
Spec/tasks/validation F11, backlog.
