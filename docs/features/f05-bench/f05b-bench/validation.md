# Validation F5b

| Mã | AC | Ca | Kỳ vọng | Loại | Task |
| --- | --- | --- | --- | --- | --- |
| F5B-TC-01 | — | Đọc `bench_tuning.json` + `RoomData.benches` | Hợp lệ; thiếu/âm báo đúng tên trường | Tự động | T1 |
| F5B-TC-02 | AC1 | Ngồi trong/ngoài tầm; hurt, dead, đánh, đỡ, trên không, quái aggro | Chỉ ngồi khi đủ điều kiện | Tự động | T2 |
| F5B-TC-03 | AC4 | Bấm đứng dậy trước/sau `standUpLockS` | Trước: bỏ qua; sau: về `idle` | Tự động | T2 |
| F5B-TC-04 | AC5 | Ngồi đủ `dozeAfterS` tick | Sang `dozing_bench`; đứng dậy về `idle` | Tự động | T2 |
| F5B-TC-05 | AC2 | Ngồi sau khi mất máu và dầu | Đầy máu và dầu; `benchSat` một lần; `GameState.lastBenchId` đúng | Tự động | T3 |
| F5B-TC-06 | AC2 | Ngồi sau khi hạ quái | Quái hồi đầy máu ở điểm gốc | Tự động | T3 |
| F5B-TC-07 | AC2 | Ngồi: save ghi đúng | `SaveSystem.load()` trả `lastBenchId`, máu, dầu | Tự động | T3 |
| F5B-TC-08 | AC3 | Ngồi rồi đứng dậy | Zoom tiến tới `sitZoom` rồi trả; HUD ẩn rồi hiện | Tự động | T4 |
| F5B-TC-09 | AC5 | Bơ khi ngủ gật | `curled` ở đùi; đứng dậy thì bay lại | Tự động | T4 |
| F5B-TC-10 | AC6 | Chết sau khi ngồi / chưa ngồi | Hồi sinh ở ghế cuối / điểm xuất hiện, đầy máu và dầu | Tự động | T5 |
| F5B-TC-11 | AC7 | Ngồi, tải lại trang | Lam bắt đầu ở ghế cuối | Tự động (e2e) | T5 |
| F5B-TC-12 | AC1,AC2 | Chơi thật: chạy tới ghế, bấm `KeyE`/interact | Ngồi, HUD ẩn, đứng dậy được | Tự động (e2e) | T5 |
| F5B-TC-13 | AC8 | Nút cảm ứng | Có 7 nút, `interact` tồn tại | Tự động (e2e) | T5 |
| F5B-TC-30 | — | Cảm giác ngồi ghế | Zoom kéo xa mượt, ngủ gật, Bơ cuộn, đứng dậy tự nhiên | Kiểm tay | T5 |
