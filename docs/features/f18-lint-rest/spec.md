# Spec F18 — Mở luật `no-magic-numbers` cho phần còn lại của `src/`

- Trạng thái: **Đã duyệt** (người dùng duyệt spec F18 và ủy quyền duyệt tasks). Nguồn: AGENTS.md §Không bao giờ ("Đặt magic number gameplay trong code: mọi thông số nằm trong `data/`... ESLint `no-magic-numbers` bắt trong thư mục gameplay"), ADR 006, F11 spec (mục "Ngoài phạm vi": `src/core`, `hud`, `scenes`, `autoload`, "lát sau, sau khi đo số vi phạm"). Việc kỹ thuật, không đổi gameplay, không cần ADR mới, không thêm sự kiện EventBus.

## Bối cảnh (Discovery)

- Luật hiện áp dụng (`ignore: [-1, 0, 1]`, `ignoreArrayIndexes`, `enforceConst`) cho 10 thư mục: `player`, `combat`, `enemies`, `bosses`, `visuals`, `camera`, `companion`, `world`, `zones`, `audio`. Chưa phủ: `src/core`, `hud`, `autoload`, `scenes`, `data_types`, `main.ts`.
- **Đã đo** bằng cách chạy ESLint với đúng luật đó lên các chỗ chưa phủ (không đổi file nào):

| Chỗ | Vi phạm | Ghi chú |
| --- | --- | --- |
| `src/core`, `src/hud`, `src/autoload`, `src/main.ts` | **0** | đã sạch; chỉ thiếu khóa luật |
| `src/scenes` | 59 | 35 ở ba cảnh dev (`postfx_spike_scene` 29, `lighting_spike_scene` 4, `postfx_test_scene` 2); còn 24 ở `main_scene` (14), `hud_scene` (6), `boss_view` (3), `room_visuals` (1) |
| `src/data_types` | 6 | validator và công thức: `keyframes.length < 2`, `2 * apex / t²`, `reachMargin < 0.5`, `carCount` 3–4 |

- Trong 24 vi phạm của cảnh thật, phần lớn là **hằng hình học/đơn vị không phải thông số gameplay**: `setOrigin(0.5, 1)` (12 chỗ, gốc đáy giữa), `/ 2`, `* 2` (căn giữa), `% 2` (nhấp nháy bất tử). Chỉ vài chỗ thật sự nên có tên: `TICK_S = 1 / 60`, `SPARK_OFFSETS_X = [-24, 0, 24]`, `/ 1000` (đổi ms→s, đã có hằng `MS_PER_S` ở file khác), `carCount` 3/4.
- Ca dev (`lighting_spike`, `postfx_spike`, `postfx_test`) là cảnh thử bỏ đi, chỉ vào được bằng `?scene=`; đang có e2e riêng nên chưa gỡ được.

## Quyết định thiết kế

- **Q1. Hai nhóm luật:** nhóm *gameplay* giữ nguyên `ignore: [-1, 0, 1]` (không nới). Nhóm mới *hạ tầng và trình bày* gồm `src/core`, `src/hud`, `src/autoload`, `src/scenes`, `src/data_types`, `src/main.ts` dùng `ignore: [-1, 0, 0.5, 1, 2]`: thêm **0,5 và 2** vì đó là phép căn giữa/chia đôi/chẵn lẻ thuần hình học, không phải thông số chỉnh được. Mọi số khác (24, 1000, 60, 3, 4…) vẫn phải có tên.
- **Q2. Loại ba cảnh dev khỏi luật** bằng `ignores` ghi rõ lý do trong `eslint.config.js` (cảnh thử, sẽ gỡ). Không sửa mã của chúng.
- **Q3. Sửa mã tối thiểu, không đổi hành vi:** đặt tên `TICK_S = 1 / PHYSICS_HZ`, `SPARK_SPREAD_PX` (và `[-SPARK_SPREAD_PX, 0, SPARK_SPREAD_PX]`), dùng `MS_PER_S` ở `boss_view`, `MIN_CAR_COUNT`/`MAX_CAR_COUNT` ở `train_set_data`. Các số này là thông số thị giác/kiểm tra nội bộ chứ không phải balance, nên **ở lại làm hằng có tên** trong file, không chuyển vào `data/` (ADR 006 chỉ yêu cầu thông số gameplay chỉnh được).
- **Q4. Đảo test F11-TC-03** ("`src/core/hud/scenes/autoload` vẫn không bị bắt số thô") vì giả định đó hết đúng; thay bằng test khẳng định luật nhóm mới (bắt số lạ, cho 0,5/2) và test sạch toàn bộ.
- **Q5. Không chạm `src/` ngoài các vị trí ở Q3**, không đổi tick, vị trí hay giá trị hiển thị nào; mô phỏng và hình vẽ y như cũ.

## Yêu cầu

- **FR1.** `eslint.config.js`: thêm khối luật cho 6 chỗ ở Q1 với `ignore` mở rộng, kèm `ignores` cho ba cảnh dev (Q2), có chú thích.
- **FR2.** Sửa mã theo Q3 (khoảng 5 chỗ, mỗi chỗ một hằng có tên) sao cho `npm run lint` sạch.
- **FR3.** Test mới trong `tests/unit/tools/lint_rules.test.ts`: số thô lạ (ví dụ `1920`, `24`) bị bắt ở từng thư mục mới; `0,5` và `2` được; `3` bị bắt; ba cảnh dev không bị bắt; nhóm gameplay cũ vẫn bắt `2`/`0,5` (không bị nới). Đảo F11-TC-03.
- **FR4.** Test "sạch": ESLint chạy trên toàn bộ file mới được phủ không còn lỗi.
- **FR5.** Cập nhật AGENTS.md §Không bao giờ (một dòng nêu phạm vi luật) và F11 spec ghi "đã làm ở F18".
- **FR6.** Không đổi hành vi: toàn bộ Vitest và e2e hiện có xanh.

## Ngoài phạm vi

Đưa hằng thị giác (kích thước panel HUD, màu, khoảng cách) vào `data/`; mở luật cho `tests/`; gỡ ba cảnh dev; luật khác của ESLint; kiểm số trong `data/*.json`.

## AC

- **AC1.** `npm run lint` sạch với cấu hình mới.
- **AC2.** Số lạ (không thuộc `-1, 0, 0.5, 1, 2`) bị bắt ở `src/core`, `hud`, `autoload`, `scenes`, `data_types`, `main.ts`; `0,5` và `2` được ở đó.
- **AC3.** Ở 10 thư mục gameplay, `0,5` và `2` vẫn bị bắt (luật cũ không nới).
- **AC4.** Ba cảnh dev (`lighting_spike_scene`, `postfx_spike_scene`, `postfx_test_scene`) không bị luật bắt; mọi file khác trong `src/scenes` bị bắt.
- **AC5.** Các hằng mới có tên (`TICK_S`, `SPARK_SPREAD_PX`, `MIN_CAR_COUNT`, `MAX_CAR_COUNT`) giữ nguyên giá trị cũ; mô phỏng và hình vẽ không đổi (toàn bộ test hiện có xanh, kể cả e2e).
- **AC6.** AGENTS.md và F11 spec cập nhật đúng.

## Ca kiểm thử (sơ bộ; mã cuối ở `validation.md` sau khi duyệt)

| Mã | AC | Kiểm gì | Loại |
| --- | --- | --- | --- |
| F18-TC-01 | AC2 | Số lạ bị bắt ở từng thư mục mới | Vitest (ESLint API) |
| F18-TC-02 | AC2 | `0,5`, `2`, `0, 1, -1` được ở thư mục mới | Vitest |
| F18-TC-03 | AC3 | `2` và `0,5` vẫn bị bắt ở thư mục gameplay | Vitest |
| F18-TC-04 | AC4 | Ba cảnh dev không bị bắt; file khác trong `scenes` bị bắt | Vitest |
| F18-TC-05 | AC1 | Toàn bộ file mới được phủ không còn lỗi | Vitest + `npm run lint` |
| F18-TC-06 | AC5 | Hằng mới đúng giá trị cũ (`TICK_S` = 1/60, `SPARK` ±24, `carCount` 3–4 giữ nguyên) | Vitest |
| F18-TC-07 | AC5 | Toàn bộ Vitest và e2e hiện có xanh | Vitest + Playwright |

## Rủi ro và công sức

- Công sức nhỏ (khoảng nửa buổi): chủ yếu cấu hình và 5 sửa mã nhỏ.
- **Rủi ro chính:** luật nới `0,5`/`2` ở lớp trình bày có thể che một số `* 2` thật là thông số; chấp nhận vì cùng dạng với hằng hình học, và gameplay vẫn nghiêm.
- Sửa `TICK_S` đụng `main_scene.ts` (file lớn, hay đổi): rủi ro xung đột nhỏ; mã giữ nguyên giá trị nên không đổi hành vi.
- ESLint cục bộ so với CI giống nhau (cùng `eslint.config.js`).

## Câu hỏi chờ duyệt

**Q1–Q5** như trên. Hai điều cần bạn xác nhận:
(a) Nới riêng lớp hạ tầng/trình bày thêm `0,5` và `2` (Q1), còn gameplay giữ nghiêm như cũ.
(b) Loại ba cảnh dev khỏi luật (Q2) thay vì sửa chúng.
