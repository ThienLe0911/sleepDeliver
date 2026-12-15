# F0W — Tasks

Trạng thái: **Đã duyệt** (2026-12-15). Mỗi task: viết test đỏ → code → xanh; commit riêng.

| # | Task | Test (AC) | Ghi chú |
| --- | --- | --- | --- |
| T1 | Gỡ Godot (theo Q1), sửa AGENTS.md (môi trường, lệnh, quy ước, test), architecture.md §2–8 thuật ngữ web, glossary, đánh dấu ADR 001/007/008 Superseded; thêm `package.json`, `tsconfig`, `.nvmrc`, `.gitignore` | `npm ci` + `npm run typecheck` xanh | Chỉ làm sau khi ADR 011 Accepted |
| T2 | Vite + Phaser: màn "Bấm để bắt đầu", scene `Main`, Scale FIT 1920×1080, nạp `text.csv` | AC1, AC2 (Playwright) | Kiểm kích thước gzip |
| T3 | `data/input_map.json` + `core/input/actions.ts` | AC3 (Vitest, tick giả) | Gamepad qua lớp bọc có thể giả |
| T4 | `EventBus` 11 sự kiện + `Settings`, `GameState`, `ContentDB` khung + `validate()` | AC4, AC5 | |
| T5 | `StateMachine` + `State` | AC6 (kèm đột biến: bỏ forceReenter, bỏ hàng đợi) | Port từ bản GDScript |
| T6 | ESLint (no-magic-numbers theo thư mục, cấm đọc phím), Prettier, CI, `tools/publish_web.md`, đưa bản build lên artifact | AC7 (fixture lint bị bắt) | |
