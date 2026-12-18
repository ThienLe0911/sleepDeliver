# F10 — Lắp ráp Khu 1 + playtest slice

- Trạng thái: **Đã duyệt** (Claude, theo ủy quyền của người dùng ngày 2026-12-18: "ủy quyền cho bạn duyệt spec và task đến khi xong"; yêu cầu soạn cùng ngày).
- Nguồn: GDD §Các khu vực > 1. Ga Tàu Mưa, §Cơ chế thư giãn (ghế đá); business overview §3 ("ba điều slice phải chứng minh"); backlog F10 ("6–8 phòng, 2 ghế đá, 5 lá thư, mỗi loại quái ở ít nhất 2 phòng, chơi trọn 15–20 phút"). Phụ thuộc: F1–F9 (đã xong, đã merge vào `main`).

## Hiện trạng cần biết

- Mỗi feature trước dùng **phòng thử riêng** (`f01b`, `f02a`, `f07_boss_arena`); `MainScene` chọn đúng một phòng theo URL (`?room=plain|boss`, mặc định `f02a`) rồi dựng mọi thứ trong `create()`. **Chưa có cách đi từ phòng này sang phòng khác**, và `GameState` được dựng lại từ save mỗi lần vào scene — chuyển phòng bằng cách khởi động lại scene sẽ mất thư, kỹ năng và trạng thái khu chưa lưu.
- Vì vậy F10 không chỉ là "dựng thêm phòng": phải có hạ tầng đi giữa các phòng trước. Backlog xếp F10 cỡ M; với phần hạ tầng này tôi chia hai lát.

## Hai lát

| Lát | Nội dung |
| --- | --- |
| **F10a** | Đi giữa các phòng: cửa thoát/điểm vào trong dữ liệu phòng, bản đồ Khu 1 (`world_map.json`), trạng thái phiên giữ qua các lần đổi phòng, ghế đá và hồi sinh xuyên phòng, nhạc không ngắt, `?room=<id>` |
| **F10b** | Dựng 7 phòng Khu 1 (6 phòng + đấu trường boss có sẵn), 2 ghế đá, 5 lá thư (một lá cần Bước Sương), phân bố quái, kiểm tra tính toàn vẹn bản đồ bằng test, chỉnh thông số, playtest 15–20 phút theo ba mục tiêu của slice |

## Quyết định chung

- **Q1. Không thêm cơ chế ngoài GDD.** Cửa thoát chỉ là vùng chữ nhật dẫn sang phòng kề (GDD §Các khu vực: "bản đồ nối liền"). Không bản đồ vẽ tay, không dịch chuyển nhanh, không cổng mới.
- **Q2. Không thêm sự kiện `EventBus`** (ADR 009 liệt kê 11 sự kiện): đổi phòng là chuyện của `MainScene` và `SessionState`.
- **Q3. Không có hình ảnh mới.** Mọi phòng dùng lại cấu hình parallax `rain_station`, các ô sprite hiện có và hình khối tạm cho quái; làm lại hình ảnh là việc sau slice.
- **Q4. Đường lui nếu đổi phòng bằng khởi động lại scene quá chậm trên iPhone:** F10a T3 đo; nếu hơn ngưỡng ghi trong `room_travel_tuning.json`, báo người dùng rồi mới bàn phương án tải phòng ngầm (cần ADR mới).
