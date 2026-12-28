# Spec F19 — Hoàn thiện slice và bộ tài liệu

- Trạng thái: **Đã duyệt** (người dùng ủy quyền "thực hiện đến khi hoàn thành game... tài liệu document lại đầy đủ... hoàn thành thì thông báo để tôi chơi thử"; phạm vi được người dùng chọn là **hoàn thiện slice**, giữ nguyên AGENTS.md: không code Khu 2–6, trùm cuối, câu cá, máy hát, hậu game).
- Nguồn: `docs/vision/business_overview.md` §3 (phạm vi slice) và §4 (ngoài phạm vi), AGENTS.md, các spec F0–F18.
- Việc tài liệu và kiểm chứng; không đổi gameplay, không đổi `src/` (trừ khi kiểm chứng phát hiện lỗi, khi đó sửa kèm test).

## Bối cảnh (Discovery)

- Slice đã làm xong qua F0–F18 (PR #1…#30). Tài liệu rời rạc: **chưa có `README.md` ở gốc repo**; `architecture.md` còn mô tả theo Godot (đã có §0 ánh xạ sang web nhưng §2 cây thư mục, §6 `AudioStreamInteractive`, §11 gdUnit4 là bản cũ); chưa có hướng dẫn chơi, hướng dẫn cho người phát triển, bảng đối chiếu slice với business overview, hay danh sách gộp các ca kiểm tay đang chờ.
- Ca kiểm tay chờ người chơi nằm rải trong validation của F6–F17 (`TC-30`).
- Đã biết còn dở: F17-TC-03 (thất bại có kiểm soát của CI) chưa chứng minh.
- Hệ quả khảo sát: `hint` (phím H) có trong bản đồ input nhưng chưa có hành vi nào dùng (phím dự phòng); slice không có màn kết thúc, sau khi hạ boss người chơi tự do đi lại trong khu đã ngủ.

## Quyết định

- **Q1. Một bộ tài liệu bằng tiếng Việt, đặt ở `docs/` và `README.md`:** README (cổng vào), hướng dẫn chơi, hướng dẫn phát triển (kiến trúc thực tế + bản đồ dữ liệu + cách thêm nội dung + CI), bảng trạng thái slice (đối chiếu từng mục business overview với bằng chứng), danh sách chơi thử gộp.
- **Q2. Không viết lại `architecture.md`** (nguồn sự thật đã duyệt, ADR gắn với nó). Thêm ghi chú đầu file chỉ sang hướng dẫn phát triển và một mục "Hiện trạng cài đặt web (sau F18)" liệt kê chỗ khác bản Godot cũ. Đổi quyết định kiến trúc thì viết ADR, không sửa tay.
- **Q3. Mọi khẳng định trong tài liệu phải kiểm được** từ mã, dữ liệu hoặc test; chỗ chưa kiểm ghi rõ "chưa kiểm". Số liệu (số phòng, thư, quái, ca kiểm) lấy bằng lệnh, không ước.
- **Q4. Chứng minh F17-TC-03 trên chính PR của F19** bằng một commit tạm có test đỏ, quan sát CI, rồi hoàn lại (chỉ đẩy lên nhánh `feature/f00-foundation-6hfe00`); ghi kết quả vào validation F17.
- **Q5. Không có màn kết thúc hay nội dung mới;** ghi vào tài liệu như giới hạn đã biết của slice.

## Yêu cầu

- **FR1.** `README.md`: giới thiệu, ảnh chụp/mô tả ngắn, cách chơi thử (liên kết Pages), cài đặt và lệnh, cấu trúc thư mục, quy trình SPDD, liên kết tài liệu, ngoài phạm vi.
- **FR2.** `docs/player_guide.md`: điều khiển (bàn phím, cảm ứng, tay cầm), cơ chế (di chuyển, combo, đỡ/parry, đèn lồng và Dầu Đèn, Bước Sương, ghế đá, lá thư, boss, khu chìm vào giấc ngủ, Đêm Nhẹ), menu tạm dừng, lưu game, mẹo.
- **FR3.** `docs/dev_guide.md`: bản đồ `src/` thực tế, vòng lặp và mô phỏng, dữ liệu `data/` (mỗi file chỉnh gì), cách thêm phòng/quái/thư/cue/loại mặt đất, tham số URL, kiểm thử, CI, luật lint, quy trình thêm feature.
- **FR4.** `docs/status_slice.md`: bảng đối chiếu business overview §3 (ba mục tiêu và nội dung trong slice) với tính năng, feature/PR và bằng chứng test; các giới hạn đã biết; ngoài phạm vi.
- **FR5.** `docs/playtest_checklist.md`: danh sách chơi thử gộp mọi ca kiểm tay đang chờ, theo thiết bị (iPhone, bàn phím), mỗi mục có bước làm và điều cần ghi.
- **FR6.** `architecture.md`: ghi chú đầu file và mục "Hiện trạng cài đặt web" (Q2).
- **FR7.** Chứng minh F17-TC-03 (Q4) và cập nhật validation F17.
- **FR8.** Kiểm lại toàn bộ trước khi bàn giao: typecheck, lint, Vitest, e2e, CI xanh; bản Pages khớp `main`.

## Ngoài phạm vi

Nội dung mới, cơ chế mới, Khu 2–6, màn kết thúc; viết lại architecture.md; dịch sang tiếng Anh; tài liệu API sinh tự động; ảnh chụp màn hình (môi trường không chụp được trên iPhone).

## AC

- **AC1.** `README.md`, `docs/player_guide.md`, `docs/dev_guide.md`, `docs/status_slice.md`, `docs/playtest_checklist.md` tồn tại, đúng tiếng Việt, và liên kết chéo không hỏng (kiểm bằng test).
- **AC2.** Mọi tham chiếu đường dẫn tệp trong các tài liệu mới tồn tại thật (kiểm bằng test).
- **AC3.** Số liệu trong `status_slice.md` (phòng, thư, ghế đá, quái, boss) khớp dữ liệu thật (kiểm bằng test đối chiếu `data/`).
- **AC4.** Mọi ca `TC-30` còn chờ có mặt trong `playtest_checklist.md` (kiểm bằng test quét validation).
- **AC5.** `architecture.md` có ghi chú đầu file và mục hiện trạng web; không sửa mục đã duyệt.
- **AC6.** F17-TC-03 được chạy thật và ghi kết quả.
- **AC7.** Toàn bộ test và CI xanh; trang Pages khớp `main`.

## Ca kiểm thử

| Mã | AC | Kiểm gì | Loại |
| --- | --- | --- | --- |
| F19-TC-01 | AC1 | Năm tài liệu tồn tại; liên kết tương đối trong chúng trỏ tới tệp có thật | Vitest |
| F19-TC-02 | AC2 | Mọi đường dẫn dạng `src/…`, `data/…`, `tests/…`, `docs/…` trong tài liệu mới tồn tại | Vitest |
| F19-TC-03 | AC3 | Số phòng/thư/ghế/quái/boss nêu trong `status_slice.md` khớp `data/` | Vitest |
| F19-TC-04 | AC4 | Mọi dòng `TC-30` còn ⏳ trong `docs/features/*/validation.md` có trong checklist | Vitest |
| F19-TC-05 | AC5 | `architecture.md` chứa ghi chú và mục hiện trạng web | Vitest |
| F19-TC-06 | AC6 | CI thật: commit tạm có test đỏ → `test` đỏ, shard khác chạy xong, artifact có mặt; hoàn lại → xanh | CI thật |
| F19-TC-07 | AC7 | typecheck, lint, Vitest, e2e, CI xanh; Pages build `success` cho commit `main` mới nhất | Lệnh + CI |
| F19-TC-30 | — | Người dùng chơi thử theo `playtest_checklist.md` | Kiểm tay |

## Rủi ro

- Tài liệu lệch mã theo thời gian: giảm bằng test đối chiếu số liệu và đường dẫn (F19-TC-02/03).
- F19-TC-06 làm CI đỏ có chủ đích trên PR: ghi rõ trong mô tả PR; commit hoàn lại ngay sau khi quan sát.
