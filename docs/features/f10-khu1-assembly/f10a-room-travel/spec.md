# Spec F10a — Đi giữa các phòng

- Trạng thái: **Đã duyệt** (Claude, theo ủy quyền của người dùng ngày 2026-12-18: "ủy quyền cho bạn duyệt spec và task đến khi xong"). Nguồn: GDD §Các khu vực (bản đồ nối liền), §Cơ chế thư giãn (ghế đá, chết về ghế cuối); architecture §4 (`GameState`, `SaveSystem`), §10 (`rooms_visited`); backlog F10. Phụ thuộc: F5, F6, F8 (đã xong).

## Yêu cầu

- **FR1. Điểm vào và cửa thoát trong `RoomData`.** `entries[]` (`id`, `x`, `y` giữa chân, `facing` ±1) và `exits[]` (`id`, `rect`, `toRoom`, `toEntry`); cả hai mặc định rỗng nên phòng cũ không đổi. `spawn` vẫn là điểm vào mặc định khi không chỉ định. Validator báo tên trường: `id` trùng trong phòng, `rect` w/h ≤ 0, `facing` khác ±1.
- **FR2. Bản đồ Khu 1.** `data/world/world_map.json` (`WorldMapData`): `startRoom`, `rooms[]` (`id`, `file`, `zoneId`). Một tầng nạp trung tâm (`RoomRegistry`) dựng toàn bộ `RoomData` một lần, và `validateWorldMap(map, rooms)` kiểm chéo: mọi `toRoom`/`toEntry` tồn tại; mọi cửa có cửa ngược lại (phòng đích có cửa trỏ về điểm vào của phòng nguồn); `id` phòng và `id` ghế đá, `pickupId`, `entries` không trùng; mỗi phòng tới được từ `startRoom`; mỗi lá thư trong `letters.json` được đặt đúng một lần trên toàn bản đồ (thay cho test từng phòng của F8-TC-03).
- **FR3. Đổi phòng.** `RoomTravel` (logic thuần, `src/world/room_travel.ts`): mỗi tick nhận chân Lam; chân vào `rect` của một cửa thoát thì yêu cầu đi tới `(toRoom, toEntry)` đúng một lần. `MainScene` xử lý yêu cầu: khóa input, mờ dần màn hình (`fadeOutS`), khởi động lại scene với `{roomId, entryId}`, mờ sáng lại (`fadeInS`), mở khóa. Không đi qua cửa lần nữa trong `graceS` đầu sau khi vào (tránh nảy qua lại).
- **FR4. Trạng thái phiên giữ qua đổi phòng.** `SessionState` nằm ở registry của game (sống lâu hơn scene): giữ `GameState` hiện tại (thư, kỹ năng, `zones`, `lastBenchId`), máu và dầu của Lam. `create()` lấy từ `SessionState` nếu có, chỉ đọc `localStorage` khi là lần vào đầu tiên của trang. Đổi phòng **không ghi đĩa** (vẫn chỉ lưu ở ghế, F5). `ZoneStateMachine` được `export()` vào `GameState.zones` trước khi đổi phòng và `import()` lại sau (boss đã thua vẫn thua, khu ASLEEP vẫn ASLEEP, đang TRANSITIONING thì tiếp tục).
- **FR5. Ghế đá và hồi sinh xuyên phòng.** `lastBenchId` giờ có thể thuộc phòng khác: `RoomRegistry.roomOfBench(id)` tra phòng chứa ghế. Vào game có save → bắt đầu ở phòng của ghế cuối, ngồi ở đó (F5b FR8). Chết → hồi sinh ở ghế cuối, kể cả khi ghế ở phòng khác (đi qua cùng đường đổi phòng, không mờ ngược lại). Quái dựng lại mỗi lần vào phòng (khu còn Mất ngủ thì quái hung, khu đã ngủ thì quái hiền — F6a); thư đã nhặt không hiện lại.
- **FR6. Nhạc không ngắt.** Backend âm thanh (`WebAudioBackend`) sống ở registry giống `SessionState`; mỗi scene tạo `AudioDirector` mới trên backend cũ; đổi phòng không dựng lại `AudioContext` và không đặt lại nhạc về đầu. Chỉ hủy backend khi đóng trang.
- **FR7. URL.** `?room=<id>` nhận mọi `id` trong `world_map.json`; giữ các bí danh cũ (`plain` → `f01b`, `boss` → đấu trường, không có tham số → phòng mặc định hiện tại) để e2e cũ không vỡ; `?entry=<id>` chọn điểm vào. `?newgame=1` vẫn xóa save và `SessionState`.
- **FR8. Không phá vỡ cái cũ.** Phòng thử hiện có (`f01b`, `f02a`, `f07_boss_arena`) không có cửa thoát vẫn chạy y như cũ; tạm dừng (F9) và cú máy boss vẫn hoạt động; đi qua cửa không bị chặn khi tạm dừng vì mô phỏng đứng yên.

## Quyết định

- **Q1.** Đổi phòng bằng khởi động lại scene (đơn giản, tái dùng `create()` đã chạy tốt) kèm `SessionState` giữ trạng thái; đo thời gian ở T3 (Q4 của overview).
- **Q2.** Không có hộp xác nhận hay màn hình tải; chỉ mờ dần ngắn.
- **Q3.** Không lưu "phòng hiện tại" riêng: ghế cuối đã đủ định vị khi nạp save (chỉ lưu ở ghế, F5). Không dùng `rooms_visited` (bản đồ vẽ tay nằm ngoài slice).
- **Q4.** Không có chuyển phòng khi đang đánh boss (cửa của đấu trường chỉ mở khi boss thua hoặc chưa kích hoạt) — chi tiết ở F10b.
- **Q5.** Bước Sương, thư, ghế dùng id toàn cục duy nhất; kiểm bằng `validateWorldMap`, không thêm tiền tố phòng.

## AC

- **AC1.** `RoomData` đọc đúng `entries`/`exits`; mỗi lỗi bị báo đúng tên trường; phòng cũ không có chúng vẫn hợp lệ.
- **AC2.** `validateWorldMap` bắt: cửa trỏ phòng/điểm vào không tồn tại, cửa không có cửa ngược, id trùng, phòng không tới được, lá thư không đặt hoặc đặt trùng.
- **AC3.** `RoomTravel` yêu cầu đi đúng một lần khi chân vào cửa; không yêu cầu lại trong `graceS`; không yêu cầu khi input đang khóa hay đang đổi phòng.
- **AC4.** Qua cửa rồi quay lại: thư, kỹ năng, máu, dầu, `lastBenchId`, trạng thái khu giữ nguyên; không ghi `localStorage`.
- **AC5.** Nạp save có ghế ở phòng B (trang mới) bắt đầu ở phòng B; chết ở phòng A hồi sinh ở ghế phòng B với máu đầy.
- **AC6.** Đổi phòng không làm nhạc ngắt hay chạy lại từ đầu (cùng `AudioContext`, đồng hồ nhịp liên tục).
- **AC7.** `?room=<id>` và bí danh cũ vào đúng phòng; toàn bộ e2e hiện có vẫn xanh.

## Ghi chú triển khai

- `RoomRegistry` dựng phòng từ `world_map.json`; `import.meta.glob` nạp mọi file `data/rooms/*.json` (test rooms không có trong bản đồ thì chỉ vào được bằng bí danh `?room=plain|boss|f02a`, **không có cửa đi**: `standalone`).
- `SessionState` ở `this.registry` của Phaser (khóa `session`); `?newgame=1` chỉ xóa save lần vào đầu của trang. Phaser dùng lại một thể hiện `MainScene` khi `restart`, nên `init()` đặt lại mọi trường của phòng cũ (mảng view, `PauseController`, bộ cộng dồn...).
- `eventBus` là singleton toàn cục: thêm `EventBus.clear()` và gọi khi scene tắt, nếu không người nghe của phòng trước tích lũy qua mỗi lần đổi phòng.
- `Player.respawnRedirect` cho scene tự xử lý hồi sinh ở phòng khác (ghế cuối hoặc phòng đầu khi chưa có ghế).
- Backend âm thanh ở registry (`audioBackend`), không còn `dispose()` lúc đổi phòng.
- **Không có `?room=` thì vào phòng của ghế cuối trong save, hoặc `startRoom`**; phòng thử `f02a` trước đây là mặc định nay là `?room=f02a` (đã sửa các e2e liên quan).
- `?plain=1` ép phòng của bản đồ vẽ hình khối: render phần mềm của CI chỉ đạt khoảng 2–7 tick/s ở chế độ đầy đủ, nên e2e đổi phòng chạy ở chế độ này; một ca e2e riêng (F10B-TC-03) dựng cả 7 phòng với hình ảnh đầy đủ.
- Thời gian khởi động lại scene chưa đo trên iPhone (`restartBudgetMs` = 1500 ms là ngưỡng để đo).
- Ca kiểm tay F10A-TC-30 chưa chạy.
