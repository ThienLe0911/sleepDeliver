# Tasks F20

- Trạng thái: **Đã duyệt** (Claude, theo ủy quyền của người dùng).
- Blast radius: thêm `src/data_types/figure_data.ts`, `src/visuals/figure_model.ts`, `src/scenes/figure_view.ts`, `data/visuals/figures.json`; sửa `src/scenes/main_scene.ts` (view Lam, quái, Bơ) và `src/scenes/boss_view.ts`. Không đổi `src/player`, `src/enemies`, `src/combat`, hitbox. Test dựa trên `fillColor` của hình chữ nhật cũ: e2e visuals/zone/bench (kiểm khi chạy).

- [x] T1. Test đỏ: F20-TC-01…05 (`tests/unit/visuals/figure_model.test.ts`)
- [x] T2. `figure_data.ts` (kiểu, `loadFigureSet`, `validateFigureSet`)
- [x] T3. `figure_model.ts`
- [x] T4. `figures.json` (6 figure)
- [x] T5. `figure_view.ts` + nối vào `main_scene.ts` và `boss_view.ts`
- [x] T6. e2e F20-TC-06
- [ ] T7. Kiểm tra toàn bộ, ảnh chụp để rà bằng mắt
- [ ] T8. Docs: glossary, backlog, validation, hướng dẫn chơi/dev; PR
