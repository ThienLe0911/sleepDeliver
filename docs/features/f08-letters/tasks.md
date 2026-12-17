# Tasks F8

- Trạng thái: **Đã duyệt** (Claude). Test đỏ → code → xanh → lint → chạy lại toàn bộ.
- Blast radius: file mới `src/data_types/{letter_data,letter_tuning}.ts`, `src/world/letter_system.ts`, `src/scenes/letter_view.ts`, `data/letters/{letters,letter_tuning}.json`; sửa `text.ts` (+`hasKey`), `text.csv`, `room.ts` (+`letters`), 3 phòng JSON, `companion_bo.ts`/`companion_tuning.ts`/`companion_bo.json` (+glow), `hud_scene.ts`, `main_scene.ts`, test dựng `CompanionTuning`.

## T1. `LetterData` + `letters.json` + văn bản + `hasKey` + validator ✅
## T2. `RoomData.letters` + đặt 5 thư vào phòng + test đặt đủ ✅
## T3. `LetterSystem` (nhặt, đọc, đóng) ✅
## T4. Bơ phát sáng (`CompanionBo.glow`) ✅
## T5. Nối `MainScene` + bảng đọc + e2e + docs ✅
