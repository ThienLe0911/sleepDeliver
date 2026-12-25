# Tasks F16

- Trạng thái: **Đã duyệt** (Claude, theo ủy quyền của người dùng). Test đỏ → code → xanh → lint → chạy lại toàn bộ.
- Blast radius: mới `data/visuals/auto_quality.json`, `src/data_types/auto_quality.ts`, `src/visuals/frame_monitor.ts`, `tests/unit/visuals/frame_monitor.test.ts`, `tests/e2e/auto_effects.test.ts`; sửa `src/visuals/effect_flags.ts` (+`urlForcedEffects`, `withoutEffects`), `src/autoload/settings.ts` (+`autoEffects`, `autoOff`), `src/hud/pause_menu(.ts|_model.ts)`, `src/scenes/main_scene.ts` (`effectiveFlags`, `createFrameMonitor`, `monitorFrame`, `update`, `setPaused`, menu), `localization/text.csv`; e2e phòng nghệ thuật/`postfx=1` thêm `autofx=0` (`boot`, `boss`, `visuals`, `live_effects`, `pause`, `postfx_lut`, `postfx_scope`, `zone`). Mô phỏng không đổi.

## T1. Dữ liệu và loader `AutoQuality` ✅ (F16-TC-01)
## T2. `FrameMonitor` thuần ✅ (F16-TC-02)
## T3. `withoutEffects`, `urlForcedEffects` ✅ (F16-TC-03)
## T4. Settings `autoEffects`/`autoOff` ✅ (F16-TC-04)
## T5. Menu: ô tự giảm, dòng "đã tự tắt", văn bản ✅ (F16-TC-05)
## T6. Nối `MainScene`: đo hiệu `time`, áp dụng qua F14, ghim khi bật tay, đặt lại khi tiếp tục ✅
## T7. e2e: hiệu ứng tự tắt, bật tay/bỏ chọn ô, `?autofx=0`; thêm `autofx=0` cho e2e cũ ✅ (F16-TC-06, TC-07)
## T8. Docs, glossary, backlog ✅. Kiểm tay F16-TC-30 chờ người chơi.
