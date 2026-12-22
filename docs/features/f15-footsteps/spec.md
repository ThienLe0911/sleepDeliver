# Spec F15 — Tiếng bước chân theo mặt đất

- Trạng thái: **Đã duyệt** (người dùng duyệt spec F15 và ủy quyền duyệt tasks, 2026-12-22). Nguồn: GDD §Chi tiết âm thanh nhỏ ("Bước chân khác nhau theo mặt đất: vũng nước, rêu, gỗ ghe, thảm thư viện"), GDD §Các khu vực > 1. Ga Tàu Mưa; architecture §6 (`AudioDirector`, SFX bus); F12 spec (Ngoài phạm vi: "tiếng bước chân"), F12 Q3. Phụ thuộc: F1, F10, F12 (đã xong). Không làm trái ADR nào; không thêm sự kiện EventBus (ADR 009).

## Bối cảnh (Discovery)

- GDD nêu bốn mặt đất, nhưng **không gán chúng cho khu nào**: rêu thuộc Khu 2 (Rừng Đèn Lồng Rêu), thảm thư viện và gỗ ghe thuộc các khu sau. Slice chỉ có Khu 1 Ga Tàu Mưa, nên trong slice chỉ có thể có **vũng nước** (ga đang mưa; R4 là "Hầm nước") cộng một **mặt mặc định** (sàn ga) cho mọi nơi không đánh dấu. Rêu, gỗ ghe, thảm thư viện là ngoài phạm vi slice (AGENTS.md: "chỉ chừa chỗ theo architecture").
- Phòng hiện chỉ có `solids[]` (hình chữ nhật), không có thông tin loại mặt đất. `RoomData` chưa có chỗ cho nó.
- Bus SFX (F12) đã có: `SfxPlayer.play(id)`, `sfx_bank.json` với 12 cue, `SFX_CUE_IDS`. `Player` có trạng thái `run` (khi chạy trên đất) và `onFloor`; `ActionInput`/mô phỏng 60 Hz tách khỏi Phaser.
- Tiếng bước chân là âm thanh gắn với **quãng đường đi**, không phải thời gian, để chạy nhanh/chậm hay bị đẩy đều khớp.

## Quyết định thiết kế

- **Q1. Chỉ Lam có tiếng bước chân** (GDD không nói về quái). Bơ, quái, boss không có.
- **Q2. Hai mặt đất trong slice:** `floor` (mặc định, sàn ga) và `puddle` (vũng nước). Kiểu dữ liệu chừa chỗ thêm loại khác sau (rêu, gỗ ghe, thảm thư viện) bằng cách thêm vào danh sách loại và một cue, không sửa logic.
- **Q3. Đánh dấu mặt đất bằng vùng chữ nhật trong dữ liệu phòng** (`surfaces[]`), không suy từ hình ảnh. Mặc định là `floor` khi chân không nằm trong vùng nào.
- **Q4. Nhịp bước theo quãng đường:** mỗi `stepDistancePx` đi được trên đất (đang chạy) thì phát một tiếng. Không có tiếng khi đứng yên, khi trên không, khi đang vung đòn/đỡ/Bước Sương/bị đau. Tiếng rơi xuống đất không nằm trong GDD nên không làm.
- **Q5. Dùng lại bus SFX F12:** thêm hai cue `footstepFloor` và `footstepPuddle` vào `SFX_CUE_IDS` và `sfx_bank.json` (tổng 14 cue); `sfxVolume` và các giới hạn `minIntervalS`/`maxVoices` áp dụng như mọi tiếng khác.
- **Q6. Chỗ có vũng nước trong Khu 1 (cần bạn chốt, mặc định như dưới):** toàn bộ sàn của **R4 Hầm Nước** là `puddle`; thêm một vài vũng nhỏ ở sàn R2 Sân Ga Một để người chơi nghe thấy khác biệt khi đang đi; các phòng khác mặc định `floor`. Vị trí vũng cụ thể do mình đặt trong dữ liệu, bạn chỉnh được sau khi chơi thử.

## Yêu cầu

- **FR1. Dữ liệu phòng.** `RoomData.surfaces[]` (`id`, `rect`, `kind`), mặc định rỗng nên phòng cũ không đổi. `kind` thuộc `SURFACE_KINDS = ['floor', 'puddle']`. Validator báo tên trường: `id` trùng, `rect` w/h ≤ 0, `kind` lạ.
- **FR2. `surfaceAt(surfaces, x, y)`** (hàm thuần, `src/world/surface.ts`): trả `kind` của vùng chứa điểm chân `(x, y)`; nhiều vùng chồng nhau thì vùng khai báo **sau** thắng; không có vùng nào thì `floor`. Điểm chân tính là `(thân.x, thân.y)` với y là mặt đất; vùng được khai báo có độ dày vừa đủ chứa điểm đó (dung sai nằm trong dữ liệu).
- **FR3. `FootstepTracker`** (logic thuần, `src/world/footsteps.ts`): mỗi tick nhận `{x, y, onFloor, running}`; cộng dồn quãng đường ngang khi `onFloor && running`, đủ `stepDistancePx` thì trả `kind` mặt đất tại chân (hoặc cue id tương ứng) đúng một lần rồi trừ ngưỡng (giữ phần dư). Rời đất hoặc dừng chạy thì đặt lại bộ cộng dồn về nửa ngưỡng (để bước đầu tiên sau khi bắt đầu chạy đến nhanh hơn một chút, không im lặng quá lâu). Đổi phòng thì đặt lại.
- **FR4. Thông số.** `data/audio/footstep_tuning.json` (`FootstepTuning`: `stepDistancePx`, `startFraction`, `surfaceToleranceYPx`) với loader và `validate()`; không số thô gameplay trong code (ESLint `no-magic-numbers` áp dụng cho `src/world` và `src/audio`).
- **FR5. Hai cue mới.** `footstepFloor` (tiếng gõ khô, ngắn) và `footstepPuddle` (tiếng bì bõm ngắn, hơi sáng hơn) trong `sfx_bank.json`; giá trị khởi đầu: nhiễu qua băng thông, `durationS` ≈ 0,06–0,12 s, `gain` ≈ 0,25–0,3, `minIntervalS` nhỏ hơn nhịp bước. Chỉnh sau khi nghe thử (chỉ sửa dữ liệu).
- **FR6. Nối vào game.** `MainScene` giữ một `FootstepTracker` mỗi phòng; mỗi tick gọi với trạng thái của Lam (`stateName === 'run'`, `onFloor`, vị trí chân); khi tracker báo bước thì `sfx.play('footstep…')`. Đổi phòng, hồi sinh, ngồi ghế, tạm dừng: tracker đặt lại hoặc không chạy, không phát tiếng.
- **FR7. Dữ liệu Khu 1.** Thêm `surfaces[]` vào `r4_ham_nuoc.json` (toàn bộ sàn) và vài vũng nhỏ ở `r2_san_ga_mot.json` theo Q6; kiểm toàn vẹn: mỗi vùng nằm trong phòng, nằm trên một sàn có thật (chặn vùng "lơ lửng").
- **FR8. Không phá cái cũ.** Mô phỏng không đổi (tracker chỉ đọc); phòng không có `surfaces` chạy y như cũ (mọi bước là `floor`); toàn bộ test hiện có xanh; F12-TC-01 vẫn đúng với bank 14 cue.

## Ngoài phạm vi

Rêu, gỗ ghe, thảm thư viện; tiếng rơi xuống đất, tiếng bước của quái hay Bơ; thay đổi tiếng theo tốc độ hay độ ẩm; hiệu ứng hình gợn nước; các bước chân khác nhau cho chân trái/phải.

## AC

- **AC1.** `RoomData` đọc đúng `surfaces`; mỗi lỗi bị báo đúng tên trường; phòng không có `surfaces` vẫn hợp lệ.
- **AC2.** `surfaceAt`: trong vùng trả đúng loại, ngoài vùng trả `floor`, vùng chồng thì vùng sau thắng, dung sai y đúng.
- **AC3.** `FootstepTracker`: đi đủ `stepDistancePx` trên đất mới phát đúng một tiếng; đứng yên, trên không, hay không ở trạng thái chạy thì không phát; phần dư được giữ; bước đầu theo `startFraction`; đổi phòng đặt lại; loại tiếng khớp mặt đất tại chân.
- **AC4.** Bank hợp lệ với 14 cue; mọi cue id dùng trong `src/` có trong bank (F12-TC-02 vẫn xanh).
- **AC5.** Khu 1: R4 toàn bộ sàn là `puddle`, vài vũng ở R2, mọi vùng nằm trên sàn thật; `validateWorldMap` và các test bản đồ cũ vẫn xanh.
- **AC6.** Trong game thật (hình khối, `?plain=1`): chạy trên sàn thường phát `footstepFloor`; chạy qua vũng ở R4 phát `footstepPuddle`; đứng yên thì không phát.
- **AC7.** Mô phỏng không đổi: toàn bộ Vitest và e2e hiện có xanh.
- **AC8 (kiểm tay).** Trên iPhone và/hoặc bàn phím: bước chân nghe rõ khác nhau giữa sàn ga và vũng nước, không dồn thành rè, không át tiếng khác; nhịp khớp tốc độ chạy; ghi lại cue nào cần chỉnh.

## Ca kiểm thử (sơ bộ; mã cuối ở `validation.md` sau khi duyệt)

| Mã | AC | Kiểm gì | Loại |
| --- | --- | --- | --- |
| F15-TC-01 | AC1 | `RoomData.surfaces` đọc đúng; validator bắt từng lỗi | Vitest |
| F15-TC-02 | AC2 | `surfaceAt` các ca ở AC2 | Vitest |
| F15-TC-03 | AC3 | `FootstepTracker`: nhịp theo quãng đường, im lặng khi không chạy/trên không, phần dư, `startFraction`, đặt lại | Vitest |
| F15-TC-04 | AC3 | Loại tiếng khớp mặt đất khi đi qua ranh giới vùng | Vitest |
| F15-TC-05 | AC4 | Bank 14 cue hợp lệ; cue id dùng trong `src/` có trong bank | Vitest |
| F15-TC-06 | AC5 | R4 toàn sàn `puddle`, vũng ở R2, vùng nằm trên sàn thật; test bản đồ cũ xanh | Vitest |
| F15-TC-07 | AC6 | Chạy ở R1 → `footstepFloor`; ở R4 → `footstepPuddle`; đứng yên → không phát | Playwright (`?plain=1`) |
| F15-TC-08 | AC7 | Toàn bộ test hiện có xanh; lint `no-magic-numbers` sạch | Vitest + lint |
| F15-TC-30 | AC8 | Nghe thử bước chân | Kiểm tay |

## Rủi ro và công sức

- Công sức vừa (khoảng 1 buổi). Rủi ro chính là chất lượng tiếng tổng hợp (có thể nghe "đồ chơi" hoặc dồn khi chạy nhanh): chỉnh bằng `stepDistancePx` và `sfx_bank.json`, không cần đổi code.
- Bước chân phát lặp rất đều nên dễ gây mệt tai khi chơi lâu; phải nghe thử (AC8). Nếu mệt tai thì thêm biến thiên nhỏ (tần số hoặc gain ngẫu nhiên theo tick tất định) ở một vòng sau.
- Vị trí vũng nước là quyết định thiết kế thẩm mỹ của mình (Q6), cần bạn xem.

## Câu hỏi chờ duyệt

**Q1–Q5** như trên. *Mặc định:* đồng ý. Hai điều cần bạn xác nhận:
(a) trong slice chỉ có hai mặt đất `floor` và `puddle` (rêu, gỗ ghe, thảm thư viện để dành cho khu sau, vì GDD không gán chúng cho Khu 1);
(b) Q6: R4 toàn sàn là vũng nước và vài vũng nhỏ ở R2.
