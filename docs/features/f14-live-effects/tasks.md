# Tasks F14

- Trạng thái: **Đã duyệt** (Claude, theo ủy quyền của người dùng 2026-12-21). Test đỏ → code → xanh → lint → chạy lại toàn bộ.
- Blast radius: sửa `src/visuals/effect_flags.ts` (+`changedEffects`), `src/scenes/room_visuals.ts` (cờ đổi được, +`setFlags`, +`applyBlur`, `debug()` thêm `textureKey`), `src/scenes/main_scene.ts` (+`applyEffectFlags`, `onEffect` gọi nó), `localization/text.csv` (`ui.pause.effects_note`), `tests/unit/visuals/{effect_flags,post_fx_flags}.test.ts`; file mới `tests/e2e/live_effects.test.ts`; docs F9 Q3, glossary, backlog. Grep trước: mọi chỗ đọc `this.flags` trong `room_visuals.ts`, `resolveEffectFlags`, `setEnabled`. Không đổi `PostFx`, không thêm sự kiện EventBus, không cần ADR.

## T1. Test đỏ ✅
F14-TC-01 (`changedEffects`), TC-02 (`?fx=` thắng), TC-03 (`PostFx.setEnabled` đủ 5 tên và thứ tự).

## T2. `changedEffects` + `RoomVisuals.setFlags` ✅
Ánh sáng, mưa, làm mờ nền xa đổi ngay; chỉ đụng cờ đổi; texture mờ có bộ nhớ đệm.

## T3. Nối menu ✅
`MainScene.applyEffectFlags()` (Settings + URL) gọi `setFlags` và `postFx.setEnabled`; chạy cả khi tạm dừng; ghi chú menu "áp dụng ngay".

## T4. e2e ✅
F14-TC-04 (ánh sáng, mưa, làm mờ nền xa), TC-05 (5 hậu kỳ), TC-06 (không lệch mô phỏng khi tạm dừng), TC-07 (phòng hình khối), TC-02e (`?fx=` thắng).

## T5. Docs ✅
Validation, glossary, backlog, ghi chú ở F9 Q3. Kiểm tay F14-TC-30 chờ người chơi.
