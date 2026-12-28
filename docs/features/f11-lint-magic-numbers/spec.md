# Spec F11 — Mở rộng luật `no-magic-numbers`

- Trạng thái: **Đã duyệt** (người dùng duyệt spec F11 và ủy quyền duyệt tasks đến khi xong, 2026-12-19). Nguồn: AGENTS.md > Không bao giờ ("magic number gameplay nằm trong `data/`", ADR 006); ghi chú tồn đọng sau F10. Phụ thuộc: F0–F10 (đã xong). Đây là việc kỹ thuật, không thêm cơ chế nào ngoài GDD.

## Bối cảnh (Discovery)

Luật ESLint `no-magic-numbers` (`ignore: [-1, 0, 1]`, `ignoreArrayIndexes`, `enforceConst`) hiện chỉ áp dụng cho `src/player`, `src/combat`, `src/enemies`, `src/bosses`, `src/visuals` (`eslint.config.js`). Năm thư mục còn lại có logic gameplay hoặc thời gian chưa được bảo vệ: `src/camera`, `src/companion`, `src/world`, `src/zones`, `src/audio`.

Đã chạy thử luật trên năm thư mục này (cấu hình tạm ngoài repo, không sửa repo). Kết quả: **4 vi phạm**, `companion`, `world`, `zones` đã sạch.

| File:dòng | Số | Ngữ cảnh | Phân loại |
| --- | --- | --- | --- |
| `src/audio/quantize.ts:14` | 60 | `60 / bpm` (giây mỗi phút) | Hằng đơn vị, không phải thông số chỉnh |
| `src/audio/web_audio_backend.ts:52` | 60 | `60 / music.bpm` (giống trên) | Hằng đơn vị |
| `src/audio/web_audio_backend.ts:27` | 2 | `Math.pow(2, (midi - MIDI_A4) / SEMITONES)` (quãng tám) | Hằng toán học |
| `src/camera/cinematic_director.ts:49` | 2 | `ks.length - 2` (cặp khung khóa cuối) | Chỉ số mảng, không phải thông số |

Kết luận: không có thông số gameplay thật nào lọt qua; việc chủ yếu là **khóa luật cho tương lai**, cộng bốn sửa nhỏ.

## Yêu cầu

- **FR1. Mở phạm vi luật.** Thêm `src/camera/**`, `src/companion/**`, `src/world/**`, `src/zones/**`, `src/audio/**` vào khối cấu hình `no-magic-numbers` trong `eslint.config.js`; giữ nguyên tùy chọn (`ignore: [-1, 0, 1]`, `ignoreArrayIndexes`, `enforceConst`).
- **FR2. Sửa bốn vi phạm, hành vi không đổi.**
  - Số 60: đặt hằng có tên `SECONDS_PER_MINUTE` ở một nơi dùng chung trong `src/audio/` (cả hai chỗ dùng cùng hằng, không lặp).
  - Số 2 trong `web_audio_backend.ts`: hằng `OCTAVE_RATIO`.
  - Số 2 trong `cinematic_director.ts`: hằng có tên nói rõ ý (khung khóa cuối cần chừa), không đổi kết quả nội suy.
  - Hằng đơn vị/toán học để trong code (có tên), **không** chuyển vào `data/`: chúng không phải thông số gameplay chỉnh được (ADR 006 chỉ nhắm thông số gameplay).
- **FR3. Test khóa luật.** Mở rộng test lint (`tests/unit/tools/lint_rules.test.ts`): số thô bị bắt ở mỗi thư mục mới; 0, 1, -1 vẫn được; thư mục ngoài danh sách (ví dụ `src/core`, `src/hud`, `src/scenes`, `src/autoload`) vẫn không bị bắt (không mở rộng thêm).
- **FR4. Docs.** Cập nhật AGENTS.md hoặc ghi chú ESLint nếu có chỗ liệt kê thư mục gameplay; thêm F11 vào `docs/product/backlog.md`.

## Ngoài phạm vi

- `src/core`, `src/hud`, `src/scenes`, `src/autoload`, `src/data_types`: chứa số bố cục, cấu hình, phím, CSS; luật sẽ sinh nhiều báo động giả. Nếu muốn mở tiếp thì làm feature riêng sau khi đo số vi phạm.
- Không đổi giá trị nào đang chạy; không đổi `data/`.

## AC

- **AC1.** `npm run lint` sạch sau khi mở rộng phạm vi (không còn vi phạm ở năm thư mục).
- **AC2.** Thêm một số thô (ví dụ `const x = 380 * 2;`) vào bất kỳ file nào của năm thư mục mới thì lint báo `no-magic-numbers`.
- **AC3.** Hành vi không đổi: toàn bộ Vitest (657) và e2e hiện có vẫn xanh; riêng test nhạc (`quantize`, nhịp, cao độ) và camera boss cho kết quả y hệt.
- **AC4.** Thư mục ngoài danh sách vẫn không bị bắt số thô.

## Ca kiểm thử (sơ bộ, mã cuối cùng đặt ở `validation.md` sau khi duyệt)

| Mã | Kiểm gì | Loại |
| --- | --- | --- |
| F11-TC-01 | Số thô bị bắt ở mỗi thư mục trong 5 thư mục mới (AC2) | Vitest (lint) |
| F11-TC-02 | 0, 1, -1 được phép ở các thư mục mới | Vitest (lint) |
| F11-TC-03 | Thư mục ngoài danh sách không bị bắt (AC4) | Vitest (lint) |
| F11-TC-04 | `ESLint.lintFiles` trên 5 thư mục không có lỗi (AC1) | Vitest |
| F11-TC-05 | Test hiện có của `quantize`, `web_audio_backend`, `cinematic_director` xanh không sửa (AC3) | Vitest |

## Rủi ro và công sức

- Rủi ro rất thấp: 4 dòng sửa, không đổi giá trị. Công sức ước lượng: nhỏ (nửa buổi).
- Rủi ro duy nhất: sau này thêm code vào năm thư mục này mà đặt số thô sẽ bị lint chặn; đó là mục đích.

## Câu hỏi chờ duyệt

**Q1.** Hằng đơn vị/toán học (60, 2) để trong code có tên, không đưa vào `data/`. *Mặc định:* đồng ý như trên.

> Ghi chú: phần "src/core, hud, scenes, autoload" đã được làm ở F18.
