# Phase 0 — Câu hỏi làm rõ và quyết định kỹ thuật (đã duyệt)

> **Trạng thái: người dùng duyệt toàn bộ mặc định (Q1–Q10, D1–D7) ngày 2026-12-15.** ADR 001–007 đã chuyển sang Accepted.

## A. Câu hỏi làm rõ (10 câu, ưu tiên ảnh hưởng kiến trúc)

**Q1. Layout tài liệu, AGENTS.md và repo.** Quy tắc SPDD chung của bạn (`~/.claude/spdd.md`) đặt spec ở `docs/features/<feature>/{spec,tasks,validation}.md` và quyết định hệ thống ở ADR. Prompt Phase 3 lại ghi `specs/<feature>/`. Thư mục cha `studyAnything/` có `AGENTS.md` của dự án Ngôi Nhà Hùng Hậu, không khớp với game này. Repo `sleepDeliver` là **public**, chưa có `main`; nhánh mặc định đang là `claude/project-thread-ghp4ae`.
_Mặc định:_ (a) theo layout SPDD: `docs/features/<feature>/…`, chuyển `business_overview.md` vào [`docs/vision/`](vision/business_overview.md), quyết định nằm ở `docs/architecture/decisions/` (đã tạo ADR 001–007); (b) Phase 1 tạo `AGENTS.md` riêng ở gốc repo, chỉ ghi phần riêng của dự án và dẫn chiếu SPDD chung; (c) bạn tạo `main` làm nhánh mặc định trên GitHub, mỗi phase/feature một nhánh + PR; dùng Git LFS cho ảnh và audio (máy hiện chưa cài git-lfs).

**Q2. Bộ di chuyển của Lam trong slice.** GDD chỉ nói Bước Sương mở sau boss Khu 1.
_Mặc định:_ chạy, nhảy (cao thấp theo thời gian giữ nút), coyote time, jump buffer; không double jump, không dash. Bước Sương được trao sau boss như một phần thưởng demo (dùng được, nhưng không có nội dung quay lại).

**Q3. Tem thư.** _Mặc định:_ ngoài phạm vi. Player có sẵn một lớp "modifier" (chỉ số được cộng/nhân từ nguồn ngoài) để tem gắn vào sau, không có UI.

**Q4. Máu, sát thương, cái chết.** _Mặc định:_ Lam có 5 ô máu (masks rời rạc, dễ đọc khi chill). Chết = màn tối 1 giây rồi ngồi dậy ở ghế đá gần nhất, không mất gì. Độ khó "Đêm Nhẹ" (giảm 50% sát thương nhận) đưa vào slice vì chỉ là một hệ số trong data.

**Q5. Quái hồi sinh.** _Mặc định:_ khi khu còn Mất ngủ, quái hồi lại khi Lam ngồi ghế đá hoặc respawn (quy ước metroidvania). Khi khu đã Ngủ, quái thành sinh vật hiền đi lang thang, không gây sát thương, không bị đánh.

**Q6. Hành vi trạng thái Ngủ của từng quái Khu 1.** GDD chỉ nói chung "sinh vật hiền lành đi lang thang".
_Mặc định:_ Quạ Ô Rách đậu trên mái và rỉa lông; Bầy Vé Lạc bơi chậm thành vòng tròn quanh đèn; Hành Khách Đợi Mãi ngồi trên ghế chờ, thỉnh thoảng gật gù. Mỗi hành vi là một state AI riêng, cấu hình trong data.

**Q7. Hành Khách Đợi Mãi "đứng yên cho tới khi Lam quay lưng".** _Mặc định:_ trong tầm 8 m, nếu Lam quay mặt đi thì nó trượt lại gần; Lam quay lại nhìn thì nó đứng sững. Chạm thì gây sát thương. Không thể bị đánh khi đứng sững? → Mặc định: **có thể bị đánh** lúc đứng sững (để combat không bị khó chịu).

**Q8. Pha 2 boss: chạy dọc toa tàu.** _Mặc định:_ không auto-scroll ép chết. Đấu trường là 3–4 toa lặp, hậu cảnh và đường ray cuộn nhanh để tạo cảm giác lao; Lam chạy về phía đầu tàu nơi boss đứng; chướng ngại là cột tín hiệu và gầm cầu quét ngang (phải cúi/nhảy) cộng đòn đục vé của boss. Rơi khỏi tàu = mất 1 ô máu và quay về toa gần nhất, không phải chết ngay.

**Q9. Kích thước Khu 1 trong slice.** _Mặc định:_ khoảng 15–20 phút chơi lần đầu: 6–8 phòng (màn hình), 2 ghế đá (đầu khu và trước boss), 5 lá thư, mỗi loại quái xuất hiện ít nhất ở 2 phòng.

**Q10. Ngôn ngữ và lưu trữ.** _Mặc định:_ văn bản trong game tiếng Việt, mọi chuỗi đi qua key (`letter.zone1.001.body`) để thêm tiếng Anh sau mà không sửa code. Một slot save, JSON trong `user://`, có trường `version`. Nền tảng: PC (Windows/Linux/macOS), chơi bằng bàn phím và tay cầm.

## B. Quyết định kỹ thuật (ADR, đã Accepted)

Chi tiết phương án, điểm mạnh, điểm yếu và khuyến nghị nằm trong từng ADR. Mục lục: [`docs/architecture/decisions/README.md`](architecture/decisions/README.md).

| Mã  | ADR                                                                             | Khuyến nghị                                                                                                   |
| --- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| D1  | [001 Engine](architecture/decisions/001-engine.md)                              | Godot **4.8-stable** + GDScript có kiểu, ghim phiên bản; đường lui 4.7.2                                      |
| D2  | [002 Nhạc adaptive](architecture/decisions/002-adaptive-music.md)               | `AudioStreamSynchronized` + `AudioStreamInteractive` sau interface `AudioDirector`; chưa dùng FMOD (lệch GDD) |
| D3  | [003 Ánh sáng & hậu kỳ](architecture/decisions/003-lighting-post-processing.md) | PointLight2D + CanvasTexture normal map + shader hậu kỳ tự viết (LUT, DOF giả, grain…), mọi hiệu ứng tắt được |
| D4  | [004 Input](architecture/decisions/004-input.md)                                | InputMap + lớp `InputBuffer` mỏng                                                                             |
| D5  | [005 Độ phân giải](architecture/decisions/005-native-resolution.md)             | 1920×1080, `canvas_items`, `keep`, 60 FPS; letterbox 21:9 là node UI                                          |
| D6  | [006 Định dạng dữ liệu](architecture/decisions/006-data-format.md)              | Lai: thư/chuỗi = JSON; quái, pattern, timeline boss, palette, zone = `.tres`                                  |
| D7  | [007 Test](architecture/decisions/007-test-framework.md)                        | gdUnit4, chạy headless                                                                                        |

## C. Rủi ro / điểm lệch so với GDD

- **D2 lệch GDD** (§Hướng triển khai kỹ thuật > Âm thanh phân lớp đề xuất FMOD). Đã kiểm ngày 15/12/2026: `fmod-gdextension` ra bản mới nhất 6.1.0-4.5.0 (20/09/2025), chỉ nhắm Godot 4.5, chưa có bản cho 4.6–4.8. Đường lui là đổi phần thực thi sau interface `AudioDirector`.
- **Môi trường chưa sẵn:** máy dev chưa cài Godot và git-lfs. Phải cài trước F1, nếu không thì agent không chạy được test.
- **Repo public:** GDD (kể cả twist cốt truyện) đang công khai trên GitHub. Nếu không muốn lộ, bạn nên chuyển repo sang private.
- **Audio placeholder:** slice cần 4 stem × 2 trạng thái cho Khu 1. Chưa có nhạc thật thì dùng stem tổng hợp đúng tempo 70–85 BPM: chứng minh được cơ chế, chưa chứng minh được cảm xúc.
- **Các mặc định trong Q2, Q6, Q7, Q8** là diễn giải ở những chỗ GDD không nói. Chúng ảnh hưởng cảm giác chơi nên cần bạn xác nhận.
