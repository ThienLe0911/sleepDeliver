# Phase 0 — Câu hỏi làm rõ và quyết định kỹ thuật chờ duyệt

> Trả lời "ok" để nhận mặc định, hoặc sửa theo số (ví dụ "Q3: có tem", "D2: chọn FMOD").
> Không có quyết định nào dưới đây đã được chốt.

## A. Câu hỏi làm rõ (10 câu, ưu tiên ảnh hưởng kiến trúc)

**Q1. Quy trình SPDD / AGENTS.md.** Repo đang trống, chưa có `AGENTS.md` hay rules SPDD nào.
*Mặc định:* tôi theo đúng quy trình trong prompt của bạn, và ở Phase 1 tạo `AGENTS.md` mới gồm phần quy trình SPDD (chép lại từ prompt) và phần riêng của dự án. Nếu bạn có bộ rules SPDD chung, gửi tôi để dùng thay.

**Q2. Bộ di chuyển của Lam trong slice.** GDD chỉ nói Bước Sương mở sau boss Khu 1.
*Mặc định:* chạy, nhảy (cao thấp theo thời gian giữ nút), coyote time, jump buffer; không double jump, không dash. Bước Sương được trao sau boss như một phần thưởng demo (dùng được, nhưng không có nội dung quay lại).

**Q3. Tem thư.** *Mặc định:* ngoài phạm vi. Player có sẵn một lớp "modifier" (chỉ số được cộng/nhân từ nguồn ngoài) để tem gắn vào sau, không có UI.

**Q4. Máu, sát thương, cái chết.** *Mặc định:* Lam có 5 ô máu (masks rời rạc, dễ đọc khi chill). Chết = màn tối 1 giây rồi ngồi dậy ở ghế đá gần nhất, không mất gì. Độ khó "Đêm Nhẹ" (giảm 50% sát thương nhận) đưa vào slice vì chỉ là một hệ số trong data.

**Q5. Quái hồi sinh.** *Mặc định:* khi khu còn Mất ngủ, quái hồi lại khi Lam ngồi ghế đá hoặc respawn (quy ước metroidvania). Khi khu đã Ngủ, quái thành sinh vật hiền đi lang thang, không gây sát thương, không bị đánh.

**Q6. Hành vi trạng thái Ngủ của từng quái Khu 1.** GDD chỉ nói chung "sinh vật hiền lành đi lang thang".
*Mặc định:* Quạ Ô Rách đậu trên mái và rỉa lông; Bầy Vé Lạc bơi chậm thành vòng tròn quanh đèn; Hành Khách Đợi Mãi ngồi trên ghế chờ, thỉnh thoảng gật gù. Mỗi hành vi là một state AI riêng, cấu hình trong data.

**Q7. Hành Khách Đợi Mãi "đứng yên cho tới khi Lam quay lưng".** *Mặc định:* trong tầm 8 m, nếu Lam quay mặt đi thì nó trượt lại gần; Lam quay lại nhìn thì nó đứng sững. Chạm thì gây sát thương. Không thể bị đánh khi đứng sững? → Mặc định: **có thể bị đánh** lúc đứng sững (để combat không bị khó chịu).

**Q8. Pha 2 boss: chạy dọc toa tàu.** *Mặc định:* không auto-scroll ép chết. Đấu trường là 3–4 toa lặp, hậu cảnh và đường ray cuộn nhanh để tạo cảm giác lao; Lam chạy về phía đầu tàu nơi boss đứng; chướng ngại là cột tín hiệu và gầm cầu quét ngang (phải cúi/nhảy) cộng đòn đục vé của boss. Rơi khỏi tàu = mất 1 ô máu và quay về toa gần nhất, không phải chết ngay.

**Q9. Kích thước Khu 1 trong slice.** *Mặc định:* khoảng 15–20 phút chơi lần đầu: 6–8 phòng (màn hình), 2 ghế đá (đầu khu và trước boss), 5 lá thư, mỗi loại quái xuất hiện ít nhất ở 2 phòng.

**Q10. Ngôn ngữ và lưu trữ.** *Mặc định:* văn bản trong game tiếng Việt, mọi chuỗi đi qua key (`letter.zone1.001.body`) để thêm tiếng Anh sau mà không sửa code. Một slot save, JSON trong `user://`, có trường `version`. Nền tảng: PC (Windows/Linux/macOS), chơi bằng bàn phím và tay cầm.

## B. Quyết định kỹ thuật cần duyệt

### D1. Engine

| Phương án | Điểm mạnh | Điểm yếu | Có đáng dùng? |
| --- | --- | --- | --- |
| **Godot 4 (GDScript)** | Miễn phí, mở; 2D native; có sẵn PointLight2D, normal map qua CanvasTexture, LightOccluder2D, Parallax2D, glow 2D HDR; chạy headless được nên tôi tự chạy test trong môi trường cloud | Post-processing 2D (DOF, grading, film grain) phải tự viết shader; port console cần bên thứ ba | **Nên** |
| Unity 6 (URP 2D, C#) | 2D Renderer có đèn, bóng, Volume post-processing sẵn; asset store lớn; console dễ | Nặng, editor/licence phức tạp; khó chạy test tự động trong môi trường của tôi; nhiều thứ thừa cho 2D | Cân nhắc nếu nhắm console sớm |
| Web (PixiJS + TypeScript) | Chơi ngay trên trình duyệt, lặp nhanh | Đèn 2D, normal map, nhạc phân lớp đồng bộ đều tự dựng; hiệu năng shader phụ thuộc trình duyệt | Chỉ cho prototype, không cho slice cinematic |

**Khuyến nghị:** Godot 4, GDScript (C# không xuất web, và GDScript gọn hơn cho team nhỏ).
**Phiên bản:** Godot 4.8 stable vừa ra ngày 10/12/2026; dòng 4.6 có bản bảo trì 4.6.3. Khuyến nghị **4.8 stable, ghim chính xác phiên bản trong `project.godot` và CI**, vì dự án dài và 4.8 sẽ có bản vá. Nếu D2 chọn FMOD, task đầu tiên là xác nhận plugin chạy trên 4.8; nếu không, lùi về 4.6.3.

### D2. Nhạc adaptive (4 stem, chuyển theo nhịp)

| Phương án | Điểm mạnh | Điểm yếu | Có đáng dùng? |
| --- | --- | --- | --- |
| FMOD Studio + plugin `fmod-gdextension` | Sinh ra cho nhạc adaptive: tham số, transition theo beat/bar, composer làm việc độc lập với code | Thêm công cụ và binary plugin native; phải theo plugin mỗi lần nâng Godot; cần xem lại licence FMOD khi phát hành; khó chạy headless trong CI | Đáng dùng khi có composer riêng hoặc nhạc phức tạp hơn 4 stem |
| **Godot built-in: `AudioStreamSynchronized` + `AudioStreamInteractive`** (có từ Godot 4.3) | Không phụ thuộc ngoài; Synchronized chạy 4 stem cùng đồng hồ, chỉnh volume từng stem; Interactive chuyển clip theo beat/bar (dùng cho Mất ngủ → Ngủ) | Bật/tắt stem đúng nhịp phải tự lượng tử hóa trong AudioDirector (tính beat kế tiếp từ vị trí phát rồi tween); công cụ ít trực quan hơn FMOD | **Nên cho slice** |
| Tự viết bằng 4 `AudioStreamPlayer` | Đơn giản nhất | Dễ lệch đồng bộ giữa các stem; crossfade đúng nhịp tốn công | Không nên |

**Khuyến nghị:** built-in Godot cho slice, đặt sau interface `AudioDirector` (API theo ý nghĩa: `set_layer(Layer.TENSION, on)`, `set_zone_state(ASLEEP)`), để nếu sau này đổi sang FMOD chỉ thay phần thực thi. Đây là điểm lệch so với đề xuất FMOD của GDD, nên cần bạn duyệt.

### D3. Ánh sáng và hậu kỳ 2D

| Phương án | Điểm mạnh | Điểm yếu | Có đáng dùng? |
| --- | --- | --- | --- |
| **Đèn built-in + shader hậu kỳ tự viết** | PointLight2D cho đèn lồng/đèn ga, normal map qua CanvasTexture, bóng mềm bằng LightOccluder2D; glow qua WorldEnvironment (2D HDR); palette bằng LUT trong shader hậu kỳ, nội suy giữa 2 LUT theo trạng thái khu; DOF giả bằng blur theo lớp parallax (mipmap/`textureLod`); film grain, vignette, chromatic aberration trong một shader toàn màn hình, mỗi hiệu ứng có cờ tắt | Phải viết và tối ưu shader hậu kỳ; nhiều đèn có bóng thì tốn | **Nên** |
| Lighting tự dựng (light buffer trong SubViewport) | Kiểm soát hoàn toàn, có thể làm volumetric đẹp hơn | Rất tốn công, tự lo normal map và bóng | Không nên cho slice |
| Ánh sáng vẽ sẵn vào art + sprite cộng sáng | Rẻ, đẹp nếu họa sĩ giỏi | Không động; trái yêu cầu normal map của GDD (§Kỹ thuật tạo chiều sâu) | Không nên |

**Khuyến nghị:** phương án 1. Palette theo trạng thái khu là dữ liệu: mỗi khu có 2 resource palette (LUT + màu đèn + màu mưa), ZoneStateMachine nội suy giữa chúng.

### D4. Input (bàn phím + tay cầm)

| Phương án | Điểm mạnh | Điểm yếu | Có đáng dùng? |
| --- | --- | --- | --- |
| **InputMap built-in + lớp InputBuffer mỏng** | Không phụ thuộc; hỗ trợ tay cầm sẵn; remap lưu vào file settings | Tự viết buffer (jump buffer, combo buffer, parry window) | **Nên** |
| Plugin G.U.I.D.E (input theo context, kiểu Enhanced Input) | Context menu/gameplay/cutscene gọn; hiển thị icon nút theo thiết bị | Phụ thuộc plugin; hơi thừa cho slice | Cân nhắc khi có nhiều context |
| Tự viết toàn bộ lớp input | Toàn quyền | Tốn công, làm lại thứ Godot đã có | Không nên |

**Mặc định gán phím:** di chuyển WASD/mũi tên + stick trái; nhảy Space / A; ô giấy J / X; giữ để mở ô (parry) K / LB; đèn lồng L / Y; tương tác (ngồi ghế, nhặt thư) E / B... chi tiết chốt ở spec F1.

### D5. Độ phân giải gốc

| Phương án | Điểm mạnh | Điểm yếu | Có đáng dùng? |
| --- | --- | --- | --- |
| **1920×1080, stretch `canvas_items`, aspect `keep`** | Hợp art painterly HD; 1440p/4K scale sạch; 21:9 letterbox làm trong game bằng 2 thanh đen tween | Asset nặng hơn; màn ultrawide thấy viền đen | **Nên** |
| 1280×720, `canvas_items` | Asset nhẹ, nhanh vẽ placeholder | Mất chi tiết khi lên 4K; 720 → 1080 là ×1.5, nét kém hơn | Tạm được |
| 640×360 viewport phóng ×3 (pixel art) | Rất nhẹ | Sai phong cách painterly của GDD | Không nên |

Mục tiêu 60 FPS, physics 60 Hz.

### D6. Định dạng dữ liệu (yêu cầu "dữ liệu tách khỏi code")

| Phương án | Điểm mạnh | Điểm yếu | Có đáng dùng? |
| --- | --- | --- | --- |
| Tất cả JSON | Ai cũng sửa được, diff đẹp, dễ dịch | Không có kiểu, không chỉnh trong Inspector, phải tự validate | Hợp cho văn bản |
| Tất cả Godot Resource (`.tres`) | Có kiểu, chỉnh trực tiếp trong editor, tham chiếu được texture/audio | Người viết thư phải mở Godot; khó dịch hàng loạt | Hợp cho thông số game |
| **Lai: thư + chuỗi văn bản = JSON; thông số quái, attack pattern boss, palette, zone = `.tres` custom Resource** | Mỗi loại dữ liệu ở định dạng hợp người sửa nó | Hai định dạng, cần một validator cho JSON | **Nên** |

### D7. Test tự động

| Phương án | Điểm mạnh | Điểm yếu | Có đáng dùng? |
| --- | --- | --- | --- |
| **gdUnit4** | Có scene runner giả lập input theo frame (đo được cửa sổ parry, hit-stop); chạy CLI headless | Nặng hơn GUT | **Nên** |
| GUT | Lâu đời, đơn giản | Giả lập input theo thời gian kém hơn | Tạm được |
| Chỉ test thủ công | Không tốn công | Không bắt được hồi quy | Không nên |

## C. Rủi ro / điểm lệch so với GDD

- **D2 khuyến nghị không dùng FMOD cho slice**, lệch đề xuất trong GDD §Hướng triển khai kỹ thuật > Âm thanh phân lớp. Lý do: giảm phụ thuộc native và chạy được test headless; giữ đường lui qua interface AudioDirector.
- **Chưa kiểm tra được** plugin `fmod-gdextension` có bản cho Godot 4.8 hay chưa (phiên làm việc này không đọc được repo GitHub của plugin). Chỉ quan trọng nếu chọn FMOD.
- **Asset audio:** slice cần 4 stem × 2 trạng thái cho Khu 1. Nếu chưa có nhạc, tôi dùng stem placeholder (tone/beat tổng hợp đúng tempo 70–85 BPM) để chứng minh cơ chế, không chứng minh cảm xúc.
- **Các mặc định trong Q2, Q6, Q7, Q8** là diễn giải của tôi chỗ GDD im lặng; cần bạn xác nhận vì chúng ảnh hưởng cảm giác chơi.
