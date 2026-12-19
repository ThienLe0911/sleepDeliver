# Tasks F13

- Trạng thái: **Đã duyệt** (Claude, theo ủy quyền của người dùng 2026-12-19). Test đỏ → code → xanh → lint → chạy lại toàn bộ.
- Blast radius: file mới `data/input/remap_tuning.json`, `src/data_types/remap_tuning.ts`, `src/core/input/{key_bindings,key_capture,key_label}.ts`, `tests/unit/core/input/key_remap.test.ts`, `tests/e2e/key_remap.test.ts`; sửa `src/core/input/actions.ts` (+`setMap`), `src/autoload/settings.ts` (+`keyBindings`, tham số `RemapContext`), `src/hud/{pause_menu,pause_menu_model}.ts`, `src/scenes/main_scene.ts` (dựng `ActionInput` sau khi nạp `Settings`, bắt phím, áp dụng tức thì), `index.html` (CSS nút phím), `localization/text.csv` (`ui.pause.keys*`), `tests/unit/autoload/settings.test.ts` và `tests/unit/hud/pause_menu_model.test.ts` (thêm trường), `docs/glossary.md`, backlog. Grep trước: mọi `new ActionInput(`, `new Settings(`, `pauseMenuModel(`, `createPauseMenu(`. Không đổi `input_map.json`, không thêm sự kiện EventBus, không cần ADR.

## T1. Dữ liệu `RemapTuning` ✅
`data/input/remap_tuning.json`, loader + `validate()`. Test F13-TC-01.

## T2. Hàm thuần `key_bindings` + `key_label` ✅
`sanitizeKeyBindings`, `applyKeyBindings`, `rebind` (hoán đổi, từ chối), `keyLabel`. Test F13-TC-02, 03, 07.

## T3. `Settings.keyBindings` + `ActionInput.setMap` ✅
Lọc khi nạp (JSON hỏng, action lạ, phím cấm, trùng); `setMap` không làm kẹt phím. Test F13-TC-04, 05.

## T4. `KeyCapture` ✅
Bắt một phím ở pha bắt của `window`, chặn lan tới `ActionInput`, Esc hủy, phím cấm từ chối, gỡ người nghe. Test F13-TC-06.

## T5. Menu và nối `MainScene` ✅
Mục "Phím điều khiển" (10 hàng + đặt lại), văn bản `text.csv`, áp dụng tức thì, hủy bắt phím khi đóng menu. e2e F13-TC-08 (kèm AC9).

## T6. Docs ✅
Validation, glossary, backlog. Kiểm tay F13-TC-30 chờ người chơi.
