# Spec F6b — AudioDirector

- Trạng thái: **Đã duyệt** (Claude, theo ủy quyền 2026-12-17). Kiến trúc §6; ADR 002 (sửa bởi 011: Web Audio thay `AudioStreamInteractive`). GDD "Nhạc phân lớp", "Ngồi ghế đá: nhạc giảm 30%, chỉ còn lớp nền".

## Yêu cầu

> F29 thay cấu trúc một lớp (`wave`, `noteBeats`, `notes`) bằng nhiều bè và nhạc cụ, và soạn lại nhạc; luật chọn lớp dưới đây giữ nguyên.

- **FR1. `MusicSetData`** (`data/audio/music_rain_station.json`): `bpm` (76), `beatsPerBar` (4), `masterGain`, `benchDuckFactor` (0,7 = giảm 30%), `layerFadeS`, `setFadeS`, và `sets.restless`, `sets.asleep`: mỗi bộ có đủ bốn lớp `BASE`, `MELODY`, `RHYTHM`, `TENSION` với `wave` (`sine`|`triangle`|`square`|`sawtooth`), `gain`, `noteBeats`, `notes` (số nốt MIDI; `-1` là nghỉ; chu kỳ lặp theo ô nhịp). `validateMusicSet` nêu tên trường.
- **FR2. Lượng tử hóa** (hàm thuần `nextBoundary(nowS, originS, bpm, beatsPerBar, unit)` với `unit` = `'beat' | 'bar'`): trả mốc phách/ô nhịp kế tiếp **sau** `nowS` (đúng mốc nếu `nowS` trùng mốc trong sai số 1 ms thì lấy mốc kế tiếp). `originS` là thời điểm nhạc bắt đầu (phách 0 của ô nhịp 0).
- **FR3. `AudioDirector`** (logic thuần, `src/audio/audio_director.ts`) nhận `AudioBackend` (`now()`, `setLayerGain(layer, gain, atS, fadeS)`, `setMasterGain(gain, atS, fadeS)`, `switchSet(set, atS, fadeS)`). Mỗi tick `update()` tính lớp mong muốn:

| Lớp | Bật khi |
| --- | --- |
| `BASE` | luôn bật |
| `MELODY` | không ngồi ghế và không đánh boss |
| `RHYTHM` | không ngồi ghế và có ≥ 1 quái hung đang `aggro` |
| `TENSION` | không ngồi ghế và (đang đánh boss hoặc khu RESTLESS) |

  Lớp đổi bật/tắt thì lệnh `setLayerGain` được hẹn tới **phách kế tiếp**. Ngồi ghế: các lớp trừ BASE tắt, `setMasterGain(masterGain × benchDuckFactor)` hẹn phách kế tiếp; đứng dậy trả lại.
- **FR4. Chuyển bộ nhạc.** Khu vào TRANSITIONING (hoặc ASLEEP lúc nạp) thì `switchSet('asleep', nextBoundary 'bar')`; không chuyển ngược. Nạp save ASLEEP ⇒ bộ `asleep` ngay từ đầu (không có lượng tử).
- **FR5. API ngữ nghĩa:** `setLayerEnabled` không công khai; công khai: `setZoneState(state)`, `setSitting(on)`, `setAggroCount(n)`, `setBossFight(on)` (chừa cho F7), `update()`. Số quái aggro lấy từ `enemyAggroChanged` ở `MainScene`.
- **FR6. `WebAudioBackend`** (`src/audio/web_audio_backend.ts`): một `AudioContext`; mỗi (bộ, lớp) có bộ phát nốt tổng hợp (dao động + bao biên độ ngắn) nối qua `GainNode` lớp → `GainNode` bộ → `GainNode` tổng. Bộ lên lịch chạy mỗi 25 ms, lên lịch trước 0,25 s theo lưới phách từ `originS`; cả hai bộ và cả bốn lớp luôn được lên lịch (đồng bộ tuyệt đối), âm lượng quyết định bằng `GainNode`. `setLayerGain` dùng `linearRampToValueAtTime` từ `atS`. `start()` gọi `AudioContext.resume()`; nếu bị chặn (iOS) thì thử lại ở cú chạm/phím đầu tiên.
- **FR7. Nối vào game.** `MainScene` dựng `AudioDirector` + `WebAudioBackend` sau khi vào game; mỗi tick gọi `setSitting(player.isSitting)` và `update()`; nghe `zoneStateChanged` và `enemyAggroChanged`. Tham số `?audio=0` tắt nhạc (dùng cho test không cần tiếng). Không có âm lượng cài đặt (F9).
- **FR8. Spike.** Ca e2e chứng minh trên Chromium: `AudioContext` chạy, bộ lên lịch có nốt, mọi lệnh đổi lớp rơi đúng mốc phách của lưới (`(atS − originS)` chia hết cho độ dài phách, sai số 1 ms). Không kiểm được Safari iOS trong môi trường tự động: ghi vào kiểm tay.

## Quyết định

- **Q1. Đồng hồ.** Mọi mốc dùng `AudioContext.currentTime`; test dùng `FakeBackend` có đồng hồ tay.
- **Q2. Không file âm thanh.** Stem tổng hợp, 76 BPM; nhạc thật thuộc ADR 002 Consequences.
- **Q3. Âm lượng tổng thấp (0,25)** để không gây giật mình; cài đặt âm lượng ở F9.
- **Q4. Tắt nhạc.** `?audio=0`; trình duyệt chặn âm thanh thì game vẫn chạy (không ném lỗi).

## AC

- **AC1.** `nextBoundary` đúng ở các trường hợp: giữa phách, đúng mốc, giữa ô nhịp, `bar` và `beat`.
- **AC2.** Bảng lớp đúng cho mọi tổ hợp (ngồi/đứng × aggro × khu × boss).
- **AC3.** Mọi lệnh đổi lớp và master rơi đúng mốc phách; đổi bộ nhạc rơi đúng ô nhịp.
- **AC4.** Ngồi ghế: chỉ còn BASE, master × 0,7; đứng dậy trả lại.
- **AC5.** Nạp ASLEEP ⇒ bộ `asleep` ngay.
- **AC6.** Spike FR8 xanh trên Chromium; `?audio=0` không tạo `AudioContext`.

## Ghi chú triển khai

- `AudioBackend` có thêm `originS` (phách 0) để `AudioDirector` lượng tử hóa mà không giữ đồng hồ riêng; `FakeBackend` ở `src/audio/audio_backend.ts`.
- Lớp bật/tắt gửi `gain` 1 hoặc 0 cho cả hai bộ nhạc; âm lượng từng nốt nằm trong `gain` của lớp ở dữ liệu.
- Khởi tạo: lệnh đầu tiên áp ngay (`atS = now`, `fadeS = 0`); sau đó mới lượng tử hóa theo phách.
- Phaser tự tạo một `AudioContext` riêng cho `sound`; ca `F6B-TC-09` vì vậy đếm bộ phát nốt của nhạc game thay vì đếm `AudioContext`.
- Mô phỏng chậm (render phần mềm trên CI) kéo dài thời gian thật của `?zone=transition`; ca e2e dùng timeout rộng.
