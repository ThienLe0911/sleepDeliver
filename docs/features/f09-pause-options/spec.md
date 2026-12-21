# Spec F9 — Tạm dừng + tùy chọn

- Trạng thái: **Đã duyệt** (Claude, theo ủy quyền của người dùng ngày 2026-12-18: "soạn spec f9, cấp uỷ quyền"). Nguồn: GDD §Cơ chế thư giãn (Độ khó "Đêm Nhẹ"), GDD §Phong cách hình ảnh ("Mọi hiệu ứng đều có tùy chọn tắt"); architecture §4 (`Settings`); backlog F9 và Q4 (Đêm Nhẹ vào slice). Phụ thuộc: F2 (cờ hiệu ứng), F3 (`setGentleNight`), F6 (`AudioDirector`) — đã xong.
- Hiện trạng: `Settings` chỉ là khung (`musicVolume`, `sfxVolume`, `difficultyGentleNight`, `effects`), lưu `localStorage['sleepdeliver.settings']`; `resolveEffectFlags` và `setGentleNight` đã đọc nó lúc vào scene; action `pause` (Esc / nút Start tay cầm 9) đã khai báo trong `input_map.json` nhưng chưa ai dùng; chưa có menu. Game chưa có nguồn SFX nào (chỉ có nhạc F6).

## Yêu cầu

- **FR1. `Settings` hoàn chỉnh** (`src/autoload/settings.ts`, giá trị mặc định ở `data/settings/settings_tuning.json`): `musicVolume`, `sfxVolume` (0..1), `difficultyGentleNight` (bool), `effects` (tên cờ → bool; vắng mặt = bật). `load()` chịu được JSON hỏng hoặc kiểu sai (dùng mặc định, không ném lỗi), kẹp âm lượng vào 0..1, bỏ tên hiệu ứng lạ. `save()` ghi ngay mỗi lần đổi. Chỉ một `Settings` dùng chung trong `MainScene` (thay 3 chỗ `new Settings(...)` hiện nay).
- **FR2. Tạm dừng.** `PauseController` (logic thuần, `src/hud/pause_controller.ts`): `toggle()`, `paused`. Bấm `pause` (Esc/Start) hoặc nút ☰ cảm ứng thì bật; bấm lần nữa hoặc nút "Tiếp tục" thì tắt. Khi tạm dừng `MainScene` **không chạy tick mô phỏng** (người chơi, quái, boss, đồng hồ, camera, hit-stop, rung đều đứng yên) và không cộng dồn thời gian — bỏ tạm dừng không tua nhanh. Vì `ActionInput.tick()` chạy trong tick của Lam nên lúc dừng `MainScene` tự gọi `tick()` mỗi khung để bắt lần bấm `pause` kế tiếp; khi mô phỏng chạy, đọc `justPressed('pause')` sau bước của Lam. Không tạm dừng được lúc input bị khóa (cú máy, chuyển pha boss) — `ActionInput.setLocked` đã làm mọi action thành không bấm; riêng nút ☰ cảm ứng cũng bị bỏ qua lúc đó (`MainScene` kiểm). Tạm dừng **không lưu game** (vẫn chỉ lưu ở ghế đá).
- **FR3. Menu tạm dừng** (`src/hud/pause_menu.ts`, DOM phủ lên canvas cùng kiểu `touch-controls`, để iOS dùng thanh trượt và ô chọn gốc): tiêu đề; nút **Tiếp tục**; thanh trượt **Âm lượng nhạc** và **Âm lượng hiệu ứng** (bước `volumeStep`); ô chọn **Đêm Nhẹ** kèm dòng mô tả; nhóm **Hiệu ứng hình** gồm 8 ô chọn (`parallaxBlur, lighting, rain, lut, grain, vignette, chromaticAberration, bloom`) kèm dòng ghi chú "áp dụng khi tải lại trang". Mọi chữ qua `text.csv` (key `ui.pause.*`, `ui.touch.pause`). Dựng từ model thuần `pauseMenuModel(settings)` (danh sách hàng + giá trị) để test không cần DOM.
- **FR4. Âm lượng nhạc.** `AudioDirector.setUserMusicVolume(v)` nhân thêm `v` vào gain tổng: `masterGain × (ngồi ghế ? benchDuckFactor : 1) × v`; đổi `v` áp dụng ngay (không chờ ranh giới nhịp, `fadeS` ngắn lấy từ `settings_tuning.json`). Mặc định đọc từ `Settings` lúc khởi tạo. Nhạc vẫn chạy khi tạm dừng để người chơi nghe thanh trượt.
- **FR5. Âm lượng hiệu ứng.** `sfxVolume` được lưu, hiện thanh trượt và nạp lại đúng, nhưng slice **chưa có SFX nào để áp dụng** (Q2). Giá trị chỉ lộ ra qua `Settings`; nối vào bus SFX khi có âm thanh hiệu ứng.
- **FR6. Đêm Nhẹ áp dụng ngay.** Đổi ô chọn → `Settings` lưu và `combatWorld.setGentleNight(on)` gọi tại chỗ; hệ số 0,5 vẫn ở `combat_tuning.json`. `?gentle=0|1` trên URL vẫn thắng Settings (như hiện nay) và ô chọn phản ánh giá trị đang dùng.
- **FR7. Hiệu ứng hình lưu và áp dụng ở lần tải sau.** Đổi ô chọn → `Settings.data.effects[name]` lưu; `resolveEffectFlags` (đã có) đọc lại khi vào scene, `?fx=` vẫn thắng. Không tái dựng scene giữa chừng (Q3). Menu ghi chú rõ để người chơi biết.
- **FR8. Nút ☰ cảm ứng.** `attachTouchControls` thêm nút ☰ (góc trên phải, cạnh HUD) gọi `onPause`; có mặt ở mọi thiết bị cảm ứng (`?touch=1` cũng bật). Khi menu mở, các nút điều khiển bị menu che.
- **FR9. Không phá vỡ cái cũ.** Mặc định không có `settings` trong localStorage thì mọi thứ y như hiện nay (âm lượng 1, Đêm Nhẹ tắt, mọi hiệu ứng bật). Không thêm action mới (`pause` có sẵn), không thêm sự kiện `EventBus` (ADR 009), không đọc phím trực tiếp (menu chỉ dùng chuột/chạm; phím qua `ActionInput`).

## Quyết định

- **Q1.** Menu là DOM, không phải Phaser: iOS Safari cần thanh trượt/ô chọn gốc, và nút cảm ứng đã là DOM. `HudScene` giữ nguyên.
- **Q2.** `sfxVolume` lưu nhưng chưa áp dụng vì slice chưa có SFX; thêm bus SFX giả để "có tác dụng" là bịa cơ chế. Ghi vào ghi chú triển khai và bàn giao.
- **Q3.** Hiệu ứng hình áp dụng khi tải lại (đơn giản, an toàn; `RoomVisuals` dựng lớp, đèn, mưa một lần lúc vào). Đổi thành áp dụng tức thì là việc riêng nếu playtest thấy cần. **Cập nhật (F14): đã đổi thành áp dụng tức thì, xem `docs/features/f14-live-effects/spec.md`.**
- **Q4.** Không có remap input, chọn khu/phòng, "thoát về menu chính", chơi lại hay xóa save trong F9 (ngoài backlog). Architecture §4 nhắc remap input nhưng backlog F9 không có; để sau slice.
- **Q5.** Tạm dừng khi tab bị ẩn (`visibilitychange`) không làm trong F9; Phaser đã dừng vòng lặp khi tab ẩn.
- **Q6.** Khóa lưu giữ nguyên `sleepdeliver.settings` (localStorage thay `user://settings.cfg` — ADR 011). Không đổi định dạng nên không cần migrate.

## AC

- **AC1.** `Settings`: mặc định đúng; lưu rồi nạp lại giữ nguyên; JSON hỏng, kiểu sai, âm lượng ngoài 0..1, tên hiệu ứng lạ đều được xử lý không lỗi.
- **AC2.** Bấm `pause` thì mô phỏng đứng yên (số tick không tăng, vị trí Lam/boss không đổi); bấm lần nữa thì chạy tiếp, không tua nhanh; không tạm dừng được khi input bị khóa.
- **AC3.** Menu dựng đúng từ `Settings` (2 thanh trượt, ô Đêm Nhẹ, 8 ô hiệu ứng, nút Tiếp tục, mọi chữ có trong `text.csv`); đổi giá trị cập nhật `Settings` và lưu.
- **AC4.** `AudioDirector` nhân âm lượng nhạc người dùng vào gain tổng, kể cả khi ngồi ghế; đổi tức thì.
- **AC5.** Bật Đêm Nhẹ trong menu thì sát thương nhận vào giảm đúng hệ số ngay; tắt thì về 1; `?gentle=` vẫn thắng.
- **AC6.** Tắt một hiệu ứng trong menu rồi tải lại: cờ tương ứng tắt; `?fx=+name` vẫn thắng.
- **AC7.** Nút ☰ cảm ứng mở/đóng menu; mọi thứ khác (mặc định, `?touch=0`) y như cũ.

## Ghi chú triển khai

- `Settings` nhận `SettingsTuning` (mặc định âm lượng); tên hiệu ứng nằm ở `src/data_types/effect_names.ts` (autoload không được import `visuals/`). `MainScene` giữ một `Settings` dùng chung.
- `PauseController` giữ luôn bộ cộng dồn tick: `feed`/`takeTick` trả 0 tick khi dừng. Lúc dừng `MainScene.update` tự gọi `pollGamepad` và `ActionInput.tick()` mỗi khung để bắt lần bấm `pause` kế tiếp; bật dừng ở cuối tick đang chạy rồi thoát vòng (không bỏ dở tick). `ActionInput.isLocked` mới để chặn việc bật dừng lúc cú máy.
- `AudioDirector.setUserMusicVolume` áp dụng gain ngay (`atS = now`) vì lúc dừng `update()` không chạy.
- Nút ☰ là `button.touch-menu` (không có `data-action`, không tính vào 7 nút điều khiển); menu là `#pause-menu` DOM.
- `sfxVolume` chỉ lưu (Q2). Hiệu ứng hình áp dụng khi tải lại (Q3).
- Ca kiểm tay F9-TC-30 (iPhone) chưa chạy.
- Sửa sau CI: `ActionInput` giữ cú chạm ngắn hơn một khung (`tapped`), vì trên máy chậm (render phần mềm trên CI) phím bấm và nhả giữa hai khung làm lỡ lần bấm `pause`; áp dụng cho mọi action (F9-TC-12).
