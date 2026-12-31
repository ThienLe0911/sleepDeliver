# Backlog feature — Vertical Slice

- Trạng thái: **Đã duyệt** thứ tự F0–F10 và mặc định B1–B4 (người dùng duyệt 2026-12-15)
- Ngày: 2026-12-15
- Dựa trên: [business overview](../vision/business_overview.md) §3, [architecture.md](../architecture/architecture.md), ADR 001–010 (Accepted).
- Thước đo: **S** ≈ 1–3 ngày, **M** ≈ 4–7 ngày, **L** ≈ 8–15 ngày công (một dev + agent, kể cả test và validation).
- Mỗi feature đi qua đủ Spec → Tasks → Implementation → Validation. Feature đánh dấu "lớn" sẽ chia lát (theo quy tắc SPDD: hơn 7 AC hoặc hơn 6 task).
- Thư mục: `docs/features/fNN-<ten-ngan>/`.

## 1. Danh sách theo thứ tự phụ thuộc

| # | Feature | Mục tiêu | Phụ thuộc | Ước lượng |
| --- | --- | --- | --- | --- |
| **F0** | Nền tảng dự án | `project.godot` (1920×1080, collision layers, InputMap theo ADR 004); gdUnit4 và gdtoolkit chạy được và xác nhận lệnh trong AGENTS.md; khung autoload rỗng (`EventBus`, `Settings`, `ContentDB`, `GameState`); `StateMachine` + `State` (ADR 010) có test | — | S |
| **F1** | Di chuyển + camera cinematic | Lam chạy, nhảy (cao thấp theo thời gian giữ), coyote time, jump buffer; `CameraRig` có quán tính và nhìn trước; `CameraZone` đổi zoom và giới hạn; cơ chế letterbox 16:9 ↔ 21:9; Bơ bay theo Lam (chỉ hình ảnh); phòng thử | F0 | M |
| **F2** | Parallax + ánh sáng 2D + hậu kỳ | Pipeline sprite albedo + normal; 7 lớp Parallax2D với DOF giả theo lớp; đèn lồng PointLight2D chiếu khối theo normal map, bóng mềm; mưa; PostFX (LUT, grain, vignette, chromatic aberration, bloom), mỗi hiệu ứng có cờ tắt; ngân sách đèn và FPS | F1 | L (lớn: 2 lát dự kiến: *ánh sáng + parallax*, *hậu kỳ*) |
| **F3** | Combat cốt lõi | Component `Health`, `Hitbox`, `Hurtbox`; combo ô giấy 3 đòn; giữ để mở ô, parry trong cửa sổ làm quái choáng; chiêu đèn lồng tốn Dầu Đèn, hồi dầu khi đánh trúng; hit-stop 80–120 ms và rung camera (`FeedbackDirector`); HUD máu 5 ô + dầu; hệ số Đêm Nhẹ trong data; hình nộm tập | F1 | L (lớn: 3 lát dự kiến: *ô giấy + máu*, *parry*, *đèn lồng + HUD*) |
| **F4** | Ba loại quái Khu 1 | `EnemyBase` + `EnemyData`; Quạ Ô Rách, Bầy Vé Lạc, Hành Khách Đợi Mãi với hành vi Mất ngủ; trạng thái ngủ thiếp (tan thành đốm sáng) thay cho chết; bộ hành vi Đã ngủ (Q6) có sẵn, bật bằng tham số (nối với khu ở F6) | F3 | L (lớn: 1 lát nền + 1 lát mỗi quái) |
| **F5** | Trạm ghế đá | Ngồi ghế: lưu game (`SaveSystem`, JSON có version), hồi máu và dầu, camera kéo xa, ẩn UI; ngồi quá 30 s thì Lam ngủ gật, Bơ cuộn trên đùi; chết → về ghế cuối, không mất gì; quái hồi lại khi khu còn Mất ngủ | F3, F4 | M |
| **F6** | ZoneStateMachine + AudioDirector | RESTLESS → TRANSITIONING → ASLEEP; nội suy palette (LUT, đèn ga, mưa); quái chuyển ngủ thiếp rồi sang hiền; nhạc 4 stem đổi lớp theo phách, chuyển bộ nhạc theo ô nhịp, giảm âm khi ngồi ghế; load save vào thẳng ASLEEP; lệnh debug kích hoạt chuyển trạng thái (vì chưa có boss) | F2, F4, F5 | L (lớn: 2 lát: *trạng thái khu + hình ảnh + quái*, *AudioDirector*; lát nhạc mở đầu bằng spike rủi ro ở architecture.md §6) |
| **F7** | Boss Người Soát Vé Không Mặt | `BossData`, `BossPhase`, `AttackPattern`, `BossRunner`; cú máy giới thiệu 4–6 s + letterbox; pha 1 đục vé tạo vòng sát thương theo nhịp kim giây; pha 2 trên đoàn tàu (`TrainSet`, toa lặp, chướng ngại, rơi khỏi tàu mất 1 ô máu); boss thua → khu chuyển sang ngủ, mở Bước Sương | F1, F3, F6 | L (lớn: 3 lát: *hệ thống boss + pha 1*, *pha 2 đoàn tàu*, *kết thúc + Bước Sương*) |
| **F8** | Lá thư | `letters.json` + `text.csv`; nhặt thư, đọc thư (đọc hay bỏ qua đều được); `GameState` ghi thư đã nhặt và lưu ở ghế đá; `ContentDB` kiểm key thiếu và id trùng; Bơ phát sáng khi gần thư | F0, F5 | S–M |
| **F9** | Tạm dừng + tùy chọn | Menu tạm dừng; âm lượng nhạc và hiệu ứng; bật tắt từng hiệu ứng hình; chọn độ khó Đêm Nhẹ; lưu `settings.cfg` | F2, F3, F6 | S |
| **F10** | Lắp ráp Khu 1 + playtest slice | 6–8 phòng, 2 ghế đá, 5 lá thư, mỗi loại quái ở ít nhất 2 phòng (Q9); tinh chỉnh thông số; chơi trọn 15–20 phút, kiểm 3 điều slice phải chứng minh | F1–F9 | M |
| **F11** | Mở rộng luật `no-magic-numbers` | Bật luật cho `src/camera`, `companion`, `world`, `zones`, `audio`; sửa 4 vi phạm hằng đơn vị; test khóa luật (việc kỹ thuật sau slice, chờ duyệt) | F10 | S |
| **F12** | Bus SFX | `SfxPlayer` + bank cue tổng hợp Web Audio, bus riêng tách khỏi nhạc, nối vào combat, thư, ghế, boss, Bơ; thanh âm lượng hiệu ứng (F9) có tác dụng (đã xong) | F3–F9 | M |
| **F13** | Đổi phím | Menu tạm dừng cho đổi phím chính của 10 action, hoán đổi khi xung đột, lưu `Settings`, áp dụng tức thì; chỉ bàn phím (đã xong) | F0, F9 | M |
| **F14** | Hiệu ứng hình tức thì | Đổi 8 hiệu ứng trong menu tạm dừng áp dụng ngay, không tải lại, không mất tiến trình; `?fx=` vẫn thắng (đã xong) | F2, F9 | M |
| **F15** | Tiếng bước chân theo mặt đất | `FootstepTracker` theo quãng đường, 2 mặt đất (sàn ga, vũng nước), 2 cue mới trên bus SFX, vùng `surfaces` trong dữ liệu phòng Khu 1 (đã xong) | F1, F10, F12 | S |
| **F16** | Tự giảm hiệu ứng khi máy chậm | `FrameMonitor` đo khung vẽ, tắt từng hiệu ứng theo thứ tự trong dữ liệu, lưu `autoOff`, ô bật/tắt và dòng báo trong menu (đã xong) | F9, F14 | M |
| **F17** | CI nhanh hơn | Chia e2e thành 4 shard song song trên runner riêng, giữ tên check `test`, artifact khi đỏ (đã xong; đo thật ~6,5 phút so với ~22 phút trước) | F0 | S |
| **F18** | Mở luật `no-magic-numbers` cho phần còn lại | Phủ `src/core`, `hud`, `autoload`, `scenes`, `data_types`, `main.ts` (ignore thêm 0,5 và 2), loại 3 cảnh dev, sửa ~5 hằng, test khóa luật (đã xong) | F11 | S |
| **F19** | Hoàn thiện slice và tài liệu | README, hướng dẫn chơi, hướng dẫn phát triển, trạng thái slice, danh sách chơi thử gộp, ghi chú hiện trạng web trong architecture.md; chứng minh F17-TC-03 (đã xong) | F0–F18 | S |
| **F20** | Hình dáng nhân vật, quái, trùm, Bơ | Hình vẽ bằng dữ liệu (`figures.json`): Lam áo mưa vàng, ba loại quái, trùm có mặt đồng hồ, Bơ đom đóm mèo; hoạt họa chạy/đánh/đỡ/đèn lồng; không đổi hitbox (đang làm) | F2, F3, F4, F7 | M |
| **F21** | Bản thử sprite CC0 | `?art=sprites`: Lam, Hành Khách, trùm, hiệu ứng chém và tia lửa bằng sheet SpriteCanvas (CC0); đã nhập vào F22 | F20 | S |
| **F22** | Rừng Vĩnh Dạ | Đổi bối cảnh sang thám hiểm fantasy, giữ cơ chế: sprite cho mọi nhân vật, nền rừng 7 lớp + khí quyển, lời dẫn, tiêu đề, đoạn kết, HUD mới (ADR 012) | F20, F21 | L |
| **F23** | Đường Xuyên Rừng | Hố, gai, đảo trôi, bệ mục, nấm nảy; Cánh Đom Đóm (nhảy đôi) giữa khu; 36 hạt mơ đổi lấy tim; dựng lại sáu phòng, một phòng leo dọc; máy quay lùi xa, nhân vật nhỏ lại (ADR 013) | F22 | L |
| **F24** | Tầng Tán Cây | Tầng rừng thứ hai cho năm phòng đi ngang, cửa trên cao, 24 hạt mơ nữa (tổng 60); Cổng Nguyệt và chỉ dẫn sau trùm; kết trọn vẹn | F23 | M |
| **F25** | Rừng Rậm | Khối lá đặc lấp khoảng trống giữa các tầng: đường hầm lá, giếng leo, sáu hốc giấu bùa; bụi và dương xỉ dày ở tầng thấp | F24 | M |
| **F26** | Bùa Rừng và Rèn | Tám bùa (2–4 ô), bụi mơ, rèn Kiếm, Đèn, Áo Rêu ba cấp bên trại lửa; Sổ tay; bản lưu 3; Thạch Vệ 100 máu (ADR 014) | F25 | L |
| **F27** | Mộc Linh | Lam thành linh thú rêu và gỗ, 13 động tác dựng từ tranh CC-BY; không đổi cơ chế | F22 | M |
| **F28** | Nắng Loang | Bóng tán lá hai lớp, cột nắng tỏ mờ, quầng đèn của Lam; theo cờ Ánh sáng | F2, F25 | S |
| **F29** | Nhạc Rừng | Soạn lại hai bộ nhạc, nhạc cụ khai trong dữ liệu, vang và lọc | F6 | S |
| **F30** | Rừng Đèn Lồng Rêu | Khu 2: năm phòng, đèn lồng thắp được, ba loại quái, nhạc và hình riêng, đếm theo khu | F24, F26, F29 | L |
| **F31** | Mẹ Rễ | Trùm Khu 2, thắng bằng cách thắp sáu ngọn đèn theo nhịp hộp nhạc | F30, F7 | M |
| **F32** | Dây Leo Đom Đóm | Kỹ năng móc kéo tới nụ hoa treo, năm hạt mơ và một trang cần tới nó | F30 | S |
| **F33** | Chợ Nổi Hoàng Hôn | Khu 3: năm phòng trên nước, ba loại quái, đèn ghe, ba bùa, nhạc và hình riêng | F30 | L |
| **F34** | Kình Ngư Sổ Nợ | Trùm Khu 3, lặn và trồi, ba đòn, sổ nợ tan thành hạc giấy | F33, F7 | M |
| **F35** | Ghe Giấy | Kỹ năng đứng và lướt trên nước, bốn hạt mơ và một trang cần tới nó | F33 | S |
| **F36** | Hồn nhân vật | Lam thành Cáo Rêu vẽ mới 24 động tác, có động tác nối và biểu cảm; Ma Trơi có mặt; nụ hoa đu dây sáng và nhắc nút; tranh tiêu đề mới | F27, F32 | L |
| **F37** | Hốc bùa rõ lối vào | Vách kín của hốc thành mảng rễ đan dày, cửa hốc hắt sáng và có đom đóm bay vào; địa hình giữ nguyên | F25, F26 | S |
| **F38** | Chuyện mở đầu | Sáu tranh động kể Lam là ai, vì sao vào rừng, phải tìm gì; bỏ qua và xem lại được | F22, F36 | M |
| **F39** | Gợi ý ở lại tới khi đọc xong | Lời dẫn, trang nhật ký, đoạn kết chỉ tắt khi bấm E hoặc rời xa; quay lại thì đọc lại được | F8, F22 | S |
| **F40** | Thay nhân vật theo bộ hình của người chơi | Lam, Bơ, thầy An, nhân vật phụ, chín loại quái và ba trùm mang hình mới; hai trùm lớn uốn liền khối | F36, F38 | L |

## 2. Đồ thị phụ thuộc

```
F0 ─▶ F1 ─┬─▶ F2 ───────────────┐
          └─▶ F3 ─▶ F4 ─▶ F5 ─▶ F6 ─▶ F7 ─┐
F0 ───────────────────────▶ F5 ─▶ F8      ├─▶ F10
                     F2,F3,F6 ─▶ F9 ──────┘
```

Làm song song được (mỗi nhánh một worktree, không chung file):
- **F2 ∥ F3** sau F1 (render và combat không chung thư mục).
- **F8 ∥ F6 và F7** sau F5.
- **F9** chen vào bất kỳ lúc nào sau F6.

Cộng theo thước đo ở đầu file: làm tuần tự khoảng 55–110 ngày công. Nếu làm song song F2 ∥ F3 và F8 ∥ F6/F7 thì đường găng (F0 → F1 → F3 → F4 → F5 → F6 → F7 → F10) còn khoảng 45–85 ngày công. Đây là ước lượng thô, sẽ chỉnh sau khi có tasks.md của F0–F1.

## 3. Điểm khác với gợi ý F1–F8 trong prompt

| Thay đổi | Lý do |
| --- | --- |
| Thêm **F0 Nền tảng** | Cần project, test và lint chạy được trước khi viết test đỏ cho F1. Việc này không có hành vi người chơi nên tách riêng, thay vì nhét vào F1 làm F1 vượt 6 task. |
| PostFX (LUT, grain…) đưa vào **F2** | F6 nội suy palette bằng LUT, nên shader phải có trước. |
| Letterbox đưa vào **F1**, cú máy giới thiệu ở **F7** | Letterbox là một phần của camera và dùng được cho cả cutscene; cú máy giới thiệu là dữ liệu của boss. |
| Bơ chia ra **F1** (bay theo), **F5** (cuộn trên đùi), **F8** (phát sáng gần thư) | Mỗi hành vi của Bơ đi cùng feature dùng nó. Nút gợi ý "đánh hơi" để ngoài slice (xem §4). |
| Thêm **F9 Tạm dừng + tùy chọn** | GDD yêu cầu mọi hiệu ứng tắt được; Đêm Nhẹ đã được duyệt vào slice (Q4). |
| Thêm **F10 Lắp ráp + playtest** | Các feature trước dùng phòng thử; cần một bước dựng Khu 1 hoàn chỉnh và kiểm 3 mục tiêu của slice. |
| F8 có thể làm sớm hơn | F8 chỉ cần F0 và F5; để cuối theo prompt, nhưng chạy song song được. |

## 4. Câu hỏi chờ duyệt cùng backlog

**B1. Nội dung 5 lá thư.** GDD chỉ gợi ý (bà cụ lo cho cháu đi xa, cậu sinh viên sợ trượt môn — GDD §Cốt truyện tổng > Hồi 1) chứ không có văn bản.
*Mặc định:* mình viết 5 lá placeholder 3–5 câu theo đúng các gợi ý trong GDD, đánh dấu `[PLACEHOLDER]` để bạn viết lại; không thêm nhân vật mới.

**B2. Nút gợi ý của Bơ ("đánh hơi" hướng đi).** Action `hint` đã có trong InputMap (ADR 004), nhưng chưa có feature nào dùng.
*Mặc định:* ngoài slice; Bơ chỉ phát sáng khi gần thư (F8).

**B3. Nhạc và âm thanh placeholder.** Chưa có stem thật cho Khu 1 (4 stem × 2 trạng thái).
*Mặc định:* ở F6, mình sinh stem tổng hợp đúng BPM bằng script trong repo (chứng minh cơ chế, không chứng minh cảm xúc). Bạn thay bằng nhạc thật khi có.

**B4. CI.** Repo chưa có CI.
*Mặc định:* F0 thêm GitHub Actions chạy import, test và lint headless trên mỗi PR (tải binary Godot 4.8 từ GitHub release của godotengine, ghim đúng phiên bản). Nếu bạn không muốn CI trên repo public thì bỏ.
