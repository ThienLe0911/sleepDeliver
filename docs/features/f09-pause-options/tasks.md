# Tasks F9

- Trạng thái: **Đã duyệt** (Claude, theo ủy quyền). Test đỏ → code → xanh → lint → chạy lại toàn bộ.
- Blast radius: file mới `data/settings/settings_tuning.json`, `src/data_types/settings_tuning.ts`, `src/hud/{pause_controller,pause_menu,pause_menu_model}.ts`, `src/hud/pause_menu.css` (hoặc style trong `index.html`), test mới ở `tests/unit/{autoload,hud,audio}/`, `tests/e2e/pause.test.ts`; sửa `src/autoload/settings.ts` (+nạp an toàn), `src/visuals/effect_flags.ts` (xuất danh sách tên), `src/audio/audio_director.ts` (+`setUserMusicVolume`), `src/core/input/touch_controls.ts` (+nút ☰, `onPause`), `src/scenes/main_scene.ts` (một `Settings` chung, vòng tick, menu), `localization/text.csv` (`ui.pause.*`), `docs/glossary.md`. Grep trước khi sửa: mọi chỗ `new Settings(`, `resolveEffectFlags`, `setMasterGain`, `attachTouchControls`.

## T1. `SettingsTuning` + `Settings` nạp an toàn ✅
`data/settings/settings_tuning.json` (`volumeStep`, `volumeFadeS`, mặc định `musicVolume`, `sfxVolume`), loader + `validate()`; `Settings` kẹp 0..1, bỏ tên lạ, chịu JSON hỏng; `effect_flags.ts` xuất `EFFECT_NAMES`. Test F9-TC-01, F9-TC-02.

## T2. `AudioDirector.setUserMusicVolume` ✅
Nhân vào gain tổng, kể cả ngồi ghế, đổi tức thì (fade ngắn). Test F9-TC-03 bằng `FakeBackend`.

## T3. `PauseController` + vòng tick `MainScene` ✅
Logic thuần `toggle`, `paused`, cổng "đang khóa input"; `MainScene.update` bỏ tick và không cộng accumulator khi dừng, tự `input$.tick()` để bắt lần bấm `pause`. Test F9-TC-04, F9-TC-05.

## T4. Mô hình + menu DOM ✅
`pauseMenuModel(settings, locked flags)` thuần; `PauseMenu` dựng DOM từ model, đổi giá trị → `Settings.save()` + callback (`onGentleChanged`, `onMusicVolume`); key `ui.pause.*` trong `text.csv`; kiểm mọi key tồn tại. Test F9-TC-06, F9-TC-07.

## T5. Nối `MainScene` + nút ☰ + e2e + docs ✅
Một `Settings` dùng chung; Đêm Nhẹ áp dụng ngay (+`?gentle` thắng); nút ☰ trong `touch_controls`; e2e F9-TC-08..11; cập nhật tasks ✅, ghi chú triển khai trong spec, glossary (Menu tạm dừng, `PauseController`, `Settings`, `EFFECT_NAMES`, Âm lượng nhạc người dùng).
