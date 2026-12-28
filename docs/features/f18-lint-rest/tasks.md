# Tasks F18

- Trạng thái: **Đã duyệt** (Claude, theo ủy quyền của người dùng). Test đỏ → cấu hình → sửa mã → xanh.
- Blast radius: `eslint.config.js` (+khối luật nhóm hạ tầng, `ignores` ba cảnh dev), `src/data_types/train_set_data.ts` (+`MIN_CAR_COUNT`, `MAX_CAR_COUNT`), `src/scenes/main_scene.ts` (`PHYSICS_HZ`, `SPARK_SPREAD_PX`), `src/scenes/boss_view.ts` (`MS_PER_S`), `tests/unit/tools/lint_rules.test.ts` (đảo F11-TC-03, thêm F18-TC-01…06), AGENTS.md, F11 spec. Giá trị mọi hằng giữ nguyên; mô phỏng và hình vẽ không đổi. Đã đo trước: 59 vi phạm ở scenes (35 ở cảnh dev), 6 ở data_types, 0 ở core/hud/autoload/main.ts.

## T1. Test đỏ (F18-TC-01…05) ✅ — 7 ca đỏ trước khi đổi cấu hình
## T2. `eslint.config.js` ✅ — còn đúng 6 lỗi như dự đoán
## T3. Đặt tên hằng ở 3 file (5 chỗ) ✅ → lint sạch
## T4. Test hằng giữ giá trị (F18-TC-06), sửa test cũ không còn đúng (F11-TC-03 bị gỡ, test "ngoài gameplay thì được" đổi tên) ✅
## T5. AGENTS.md, F11 spec, glossary không cần, backlog ✅
## T6. Chạy toàn bộ typecheck, lint, Vitest, e2e ✅ (xem validation)
