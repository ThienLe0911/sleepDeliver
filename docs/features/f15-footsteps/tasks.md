# Tasks F15

- Trạng thái: **Đã duyệt** (Claude, theo ủy quyền của người dùng 2026-12-22). Test đỏ → code → xanh → lint → chạy lại toàn bộ.
- Blast radius: file mới `data/audio/footstep_tuning.json`, `src/data_types/footstep_tuning.ts`, `src/world/{surface,footsteps}.ts`, `tests/unit/world/{footsteps,khu1_surfaces}.test.ts`, `tests/e2e/footsteps.test.ts`; sửa `src/data_types/room.ts` (+`surfaces`, `SURFACE_KINDS`), `src/data_types/sfx_bank.ts` (+2 cue id), `data/audio/sfx_bank.json` (14 cue), `data/rooms/{r2_san_ga_mot,r4_ham_nuoc}.json` (+`surfaces`), `src/scenes/main_scene.ts` (tracker mỗi phòng, gọi mỗi tick), `docs/glossary.md`, backlog. Grep trước: mọi chỗ dựng `RoomData`, `SFX_CUE_IDS`, `loadRoom`. Mô phỏng không đổi (tracker chỉ đọc).

## T1. Dữ liệu `surfaces` + `FootstepTuning` ✅
`RoomData.surfaces` (loader + lỗi theo tên trường), `footstep_tuning.json` + loader/`validate()`. Test F15-TC-01, TC-05.

## T2. `surfaceAt` và `FootstepTracker` ✅
Hàm thuần, nhịp theo quãng đường, `startFraction`, đặt lại. Test F15-TC-02, TC-03, TC-04.

## T3. Hai cue mới ✅
`footstepFloor`, `footstepPuddle` trong `SFX_CUE_IDS` và bank (14 cue). Test F15-TC-05.

## T4. Nối `MainScene` ✅
Tracker dựng mỗi phòng từ `room.surfaces`; mỗi tick gọi với trạng thái `run` và `onFloor`; phát qua `sfx.play`.

## T5. Dữ liệu Khu 1 ✅
R4 toàn sàn `puddle`; R2 ba vũng nhỏ; kiểm vùng nằm trên khối đặc thật, id duy nhất. Test F15-TC-06.

## T6. e2e và docs ✅
e2e F15-TC-07 (R1 sàn, R4 vũng nước, đứng yên im lặng); validation, glossary, backlog. Kiểm tay F15-TC-30 chờ người chơi.
