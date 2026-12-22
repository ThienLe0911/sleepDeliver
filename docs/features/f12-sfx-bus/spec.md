# Spec F12 — Bus SFX (âm thanh hiệu ứng)

- Trạng thái: **Đã duyệt** (người dùng duyệt spec F12 và ủy quyền duyệt tasks, 2026-12-19). Nguồn: GDD §Chi tiết âm thanh nhỏ (ngồi ghế, Bơ "meo" và đom đóm), GDD §Cơ chế thư giãn; architecture §3 (`AudioDirector`: "SFX bus"), §6; ADR 009 (EventBus), ADR 006 (thông số trong `data/`); F6b (nhạc Web Audio), F9 (`sfxVolume`). Phụ thuộc: F3, F4, F5, F7, F8, F9 (đã xong). Việc kỹ thuật sau slice, không thêm cơ chế ngoài GDD.

## Bối cảnh (Discovery)

- Chưa có SFX nào. `Settings.sfxVolume` và thanh "Âm lượng hiệu ứng" trong menu tạm dừng (F9) chỉ lưu giá trị, không điều khiển gì.
- Âm thanh hiện tại là nhạc tổng hợp bằng Web Audio (`WebAudioBackend`, dao động sin/tam giác theo `data/audio/music_rain_station.json`); không có tệp âm thanh nào trong repo, không dùng LFS cho audio.
- `AudioBackend` (giao diện) có `FakeBackend` ghi lại lệnh để test; `AudioDirector` là logic thuần chọn lớp nhạc. Backend sống ở registry (F10a) nên đổi phòng không ngắt âm.
- ADR 009 liệt kê đúng 11 sự kiện toàn cục và cấm thêm nếu chưa có ADR mới. Các điểm cần phát tiếng (vung đòn, trúng đòn, Lam bị đau, quái ngủ thiếp) hiện chỉ là callback cục bộ trong `CombatWorld`/`Player`/`Enemy`, không phải sự kiện toàn cục.

## Quyết định thiết kế

- **Q1. Tổng hợp tại chỗ, không dùng tệp âm thanh.** Mỗi tiếng là một "cue" mô tả bằng JSON (dao động hoặc nhiễu, tần số đầu → cuối, bao hình, thời lượng, độ to), phát bằng Web Audio. Lý do: repo chưa có asset audio, không cần LFS, test tất định được, đồng nhất với nhạc. Đường lui: kiểu cue có chỗ cho `file` (OGG, `audio/sfx/<group>/<name>.ogg` theo architecture) khi bạn có tiếng thật; **không làm trong F12**.
- **Q2. Không thêm sự kiện EventBus.** Dùng lại sự kiện toàn cục sẵn có (`parrySucceeded`, `letterCollected`, `benchSat`, `bossDefeated`, `playerDied`) và callback cục bộ như `onParried`, nối ở `MainScene`. Không cần ADR mới.
- **Q3. Không tiếng bước chân theo mặt đất** (GDD có nhưng cần dữ liệu loại mặt đất ở mọi phòng, ngoài tầm slice); ghi lại là việc sau.

## Yêu cầu

- **FR1. Dữ liệu cue.** `data/audio/sfx_bank.json` (`SfxBankData`): `maxVoices`, `cues[]` với `id`, `wave` (`sine|triangle|square|sawtooth|noise`), `freqStartHz`, `freqEndHz`, `durationS`, `attackS`, `gain`, `minIntervalS`. Kiểu và `validate()` ở `src/data_types/sfx_bank.ts` (tên trường trong lỗi; `id` trùng, tần số ≤ 0, `gain` ngoài 0..1, `durationS` ≤ 0 bị bắt). Mọi `SfxCueId` dùng trong code phải có trong bank (kiểm bằng test).
- **FR2. Danh sách cue (tối thiểu, bám slice).** `swing` (vung ô giấy), `hitLanded` (trúng quái), `lanternSkill` (chiêu đèn lồng), `parry`, `lamHurt` (Lam bị đau), `lamDied`, `enemySleep` (quái ngủ thiếp tan thành đốm sáng), `letterPickup`, `benchSit`, `bossDefeated`, `boGlow` (Bơ "meo" nhỏ + vo vo khi gần thư, GDD §Chi tiết âm thanh nhỏ), `uiConfirm` (đổi giá trị menu). Không thêm cue khác.
- **FR3. `SfxPlayer` (logic thuần).** `play(id)`: tra cue, bỏ qua nếu cùng cue phát trong `minIntervalS` (chống dồn tiếng khi nhiều đòn trúng một tick), bỏ qua khi đang có `maxVoices` tiếng; gọi `backend.playCue(cue, gain, atS)` với `gain = cue.gain × sfxVolume`. Đồng hồ là `backend.now()`; không có timer riêng. `setUserSfxVolume(v)` (0..1); `v = 0` thì không phát.
- **FR4. Backend.** Thêm `playCue(cue, gain, atS)` vào `AudioBackend`; `FakeBackend` ghi `{kind:'sfx', id, gain, atS}`. `WebAudioBackend` dựng nguồn (oscillator hoặc buffer nhiễu tạo sẵn) → gain bao hình → **bus SFX riêng** (`GainNode`) → destination, **không** đi qua master nhạc (nhạc hạ khi ngồi ghế không làm câm SFX; âm lượng nhạc người chơi cũng không ảnh hưởng SFX). Dọn node sau khi hết cue.
- **FR5. Nối vào game (`MainScene`).** `parry`, `letterPickup`, `benchSit`, `bossDefeated`, `lamDied` từ EventBus; `swing`, `hitLanded`, `lanternSkill`, `lamHurt`, `enemySleep` từ callback cục bộ của `CombatWorld`/`Player`/`Enemy` (thêm callback mặc định rỗng, cùng kiểu `onParried`); `boGlow` khi Bơ chuyển sang phát sáng (một lần mỗi lần bắt đầu sáng, không lặp mỗi tick); `uiConfirm` khi người chơi đổi thanh trong menu. Mỗi tiếng phát đúng một lần cho một sự kiện.
- **FR6. Âm lượng và tạm dừng.** Thanh "Âm lượng hiệu ứng" (F9) điều khiển `setUserSfxVolume` tức thì; giá trị khởi đầu lấy từ `Settings`. Đang tạm dừng mô phỏng đứng yên nên không có tiếng mới ngoài `uiConfirm`.
- **FR7. Đổi phòng.** `SfxPlayer` tạo lại mỗi scene trên backend ở registry (như `AudioDirector`); không rò node, không ngắt tiếng đang ngân quá đáng kể.
- **FR8. iOS.** Cue chỉ phát khi `AudioContext` đã `running` (đã mở khóa bằng cú chạm đầu tiên, F6b); nếu chưa, bỏ qua thay vì xếp hàng.

## Ngoài phạm vi

Tiếng bước chân (đã làm ở F15), SFX theo khu/ASLEEP, môi trường (mưa, loa ga: có trong lớp nhạc nền), pan âm lập thể, tiếng thật (OGG), nhạc cụ thể cho từng quái.

## AC

- **AC1.** Bank hợp lệ: đủ 12 cue, `validate()` bắt đúng từng lỗi; mọi `SfxCueId` trong code có trong bank.
- **AC2.** `SfxPlayer`: phát đúng gain `cue × sfxVolume`; chặn theo `minIntervalS` và `maxVoices`; `sfxVolume = 0` không phát; đổi âm lượng có hiệu lực ngay.
- **AC3.** Mỗi sự kiện ở FR5 gây đúng một lần `playCue` với đúng id (dùng `FakeBackend`, mô phỏng tất định).
- **AC4.** Bus SFX tách khỏi master nhạc: hạ master (ngồi ghế) hoặc `musicVolume = 0` không đổi gain SFX.
- **AC5.** Thanh âm lượng hiệu ứng trong menu thay đổi gain SFX; mặc định theo `Settings`.
- **AC6.** Đổi phòng và tạm dừng không làm lỗi, không rò người nghe EventBus (`SfxPlayer` đăng ký/gỡ cùng scene).
- **AC7.** Hành vi mô phỏng không đổi (cùng kết quả combat/di chuyển); toàn bộ Vitest và e2e hiện có vẫn xanh.
- **AC8 (kiểm tay).** Trên iPhone: nghe đủ tiếng khi đánh, trúng, parry, nhặt thư, ngồi ghế, hạ boss; không chói, không dồn thành rè; thanh âm lượng hiệu ứng đổi to nhỏ; công tắc im lặng của iPhone vẫn theo hành vi iOS (ghi lại kết quả).

## Ca kiểm thử (sơ bộ; mã cuối ở `validation.md` sau khi duyệt)

| Mã | AC | Kiểm gì | Loại |
| --- | --- | --- | --- |
| F12-TC-01 | AC1 | `validate()` bắt từng lỗi bank; bank thật hợp lệ, đủ 12 cue | Vitest |
| F12-TC-02 | AC1 | Mọi `SfxCueId` dùng trong `src/` có trong bank | Vitest |
| F12-TC-03 | AC2 | `SfxPlayer` gain = cue × sfxVolume | Vitest |
| F12-TC-04 | AC2 | Chặn theo `minIntervalS` và `maxVoices` (đồng hồ tay) | Vitest |
| F12-TC-05 | AC2 | `sfxVolume = 0` không phát; đổi âm lượng có hiệu lực ngay | Vitest |
| F12-TC-06 | AC3 | Đòn trúng, parry, Lam đau, quái ngủ: đúng một `playCue` mỗi sự kiện | Vitest |
| F12-TC-07 | AC3 | `letterCollected`, `benchSat`, `bossDefeated`, `playerDied` → đúng cue, một lần | Vitest |
| F12-TC-08 | AC4 | Bus SFX độc lập master nhạc (backend giả ghi nối dây/gain) | Vitest |
| F12-TC-09 | AC5 | Menu đổi `sfxVolume` → `SfxPlayer` nhận giá trị mới | Vitest |
| F12-TC-10 | AC6, AC7 | Đổi phòng, tạm dừng không lỗi, người nghe gỡ đúng; mô phỏng không đổi | Vitest + Playwright |
| F12-TC-30 | AC8 | Nghe thử trên iPhone | Kiểm tay |

## Rủi ro và công sức

- Công sức vừa (khoảng 1–2 buổi). Rủi ro chính là chất lượng tiếng tổng hợp (có thể nghe "đồ chơi"); không đo được bằng test nên cần bạn nghe và chỉnh `sfx_bank.json` (chỉ sửa dữ liệu).
- Rủi ro iOS: `AudioContext` phải mở khóa bằng cú chạm; đã có từ F6b, FR8 chỉ bám theo.
- Số cue đồng thời lớn có thể giật máy yếu: giới hạn bằng `maxVoices`.

## Câu hỏi chờ duyệt

**Q1.** Tổng hợp tại chỗ thay vì tệp âm thanh thật. *Mặc định:* đồng ý; khi bạn có tệp OGG thì làm feature riêng (kiểu cue `file`, Git LFS).
**Q2.** Danh sách 12 cue ở FR2, không tiếng bước chân. *Mặc định:* đồng ý như trên.
