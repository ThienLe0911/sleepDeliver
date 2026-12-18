# Tasks F10b

- Trạng thái: **Đã duyệt** (Claude, theo ủy quyền của người dùng ngày 2026-12-18: "ủy quyền cho bạn duyệt spec và task đến khi xong"). Test đỏ → code → xanh → lint → chạy lại toàn bộ.
- Blast radius dự kiến: file mới `data/rooms/r{1..6}_*.json`, `data/world/world_map.json` (nếu F10a chưa dựng), `tests/unit/world/{khu1_map,path_reachability}.test.ts`, `src/world/path_reachability.ts`, `tests/e2e/khu1.test.ts`, `docs/features/f10-khu1-assembly/playtest.md`; sửa `data/rooms/f07_boss_arena.json` (+`entries`, `exits`, đổi `pickupId` thư), `data/rooms/f01b_test_room.json`/`f02a_test_room.json` (không đổi hình học), `tests/unit/letters/letters.test.ts` (F8-TC-03 chuyển sang bản đồ), `src/scenes/main_scene.ts` (cổng `canTravel` theo `BossFight`), `data/bosses/` không đổi. Grep trước khi sửa: `f07_boss_arena`, `pickup_`, `bench_boss_1`, các e2e dùng `?room=boss`.

## T1. `pathReachability` (logic thuần) + test đỏ cho bản đồ ✅
Hàm tính khả thi từ tuning (nhảy, Bước Sương, biên); viết trước test toàn vẹn bản đồ (FR7) để đỏ. Test F10B-TC-01, F10B-TC-02.

## T2. Dựng R1–R3 và nối với F10a ✅
Hình học, đèn, camera zone, quái R2–R3, `bench_1`, `letter_grandma`, `letter_student`. Test F10B-TC-03 (phòng hợp lệ từng cái).

## T3. Dựng R4–R6, đấu trường vào bản đồ, thư bí mật ✅
Thư bí mật (FR3), `letter_last_train`, quái R4–R6, cửa/điểm vào của đấu trường, `canTravel` theo `BossFight` (FR4). Test F10B-TC-02, F10B-TC-04.

## T4. e2e đi xuyên Khu 1 ✅
e2e F10B-TC-05: R1 → R3, ngồi ghế, tải lại; đẩy máy trạng thái hạ boss, quay lại R4 lấy thư bí mật bằng Bước Sương. Không chờ mô phỏng thật (CI chậm): dịch chuyển Lam và `machine.step(100)`.

## T5. Chỉnh thông số theo vòng chơi thử ✅
Chạy từ R1 tới boss; chỉnh số quái, vị trí, khoảng cách ghế trong `data/`; ghi từng thay đổi vào `playtest.md`. Test hồi quy: toàn bộ test T1–T4 còn xanh.
Kết quả: người dùng chơi xong trên iPhone, đánh giá không khó, chơi khá tốt; không cần chỉnh thông số.

## T6. Playtest iPhone và báo cáo ✅
Một vòng 15–20 phút trên iPhone, danh sách kiểm ba điều slice, F10B-TC-30; cập nhật tasks ✅, ghi chú triển khai, glossary, `playtest.md`; báo người dùng mục chưa đạt.
