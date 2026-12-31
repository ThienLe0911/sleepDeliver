# Rừng Vĩnh Dạ (trước F22: Người Đưa Thư Của Giấc Ngủ) — AGENTS.md

Game 2D action-exploration (metroidvania nhẹ), chạy trên trình duyệt: Phaser 4.3.0 + TypeScript + Vite (ADR 011). Đã có Khu 1 Rừng Vĩnh Dạ + trùm Thạch Vệ, Khu 2 Rừng Đèn Lồng Rêu + trùm Mẹ Rễ (ADR 015); đợt hiện tại: **Khu 3 Chợ Nổi Hoàng Hôn** + trùm Kình Ngư (ADR 016). Id trong mã giữ tên cũ (`zone_rain_station`, `ticket_inspector`…), tra bảng ở glossary (ADR 012).

File này chỉ ghi phần **riêng của dự án**. Quy trình Spec Driven Development (SPDD) chung vẫn áp dụng đầy đủ: Discovery → Spec → Tasks → Implementation → Validation, không bỏ giai đoạn; không code khi spec và tasks chưa được duyệt; mỗi AC có ca kiểm thử; test đỏ → code → xanh. Khi xung đột về đường dẫn hoặc quy ước kỹ thuật, file này thắng.

## Luôn làm

- Giao tiếp bằng tiếng Việt. Tên định danh trong code bằng tiếng Anh, tra theo [`docs/glossary.md`](docs/glossary.md); thuật ngữ mới phải thêm vào glossary trong cùng PR.
- Tham chiếu GDD theo heading (ví dụ "GDD §Các khu vực > 1. Ga Tàu Mưa"), không chép lại GDD.
- Trước khi sửa symbol đã có: grep nơi tham chiếu và báo blast radius.
- Cập nhật spec trước khi sửa code.

## Không bao giờ

- Thêm cơ chế, nhân vật hay khu vực ngoài GDD ([`docs/game_design.md`](docs/game_design.md); §Bản cập nhật Rừng Vĩnh Dạ thắng phần còn lại về bối cảnh và tên gọi).
- Code phần ngoài phạm vi (Khu 4–6, trùm cuối, câu cá, máy hát, hậu game). Chỉ chừa chỗ theo architecture.md §10.
- Đặt magic number gameplay trong code: mọi thông số nằm trong `data/` (ADR 006, ESLint `no-magic-numbers` bắt ở toàn bộ `src/`: thư mục gameplay giữ nghiêm, lớp hạ tầng/trình bày `core`, `hud`, `autoload`, `scenes`, `data_types`, `main.ts` được thêm 0,5 và 2, trừ ba cảnh dev `?scene=`; F18).
- Đọc phím trực tiếp: chỉ đọc action qua `src/core/input/` (ADR 004, ESLint cấm đọc phím ngoài đó).
- Làm trái ADR đã Accepted; đổi quyết định thì viết ADR mới.

## Nguồn sự thật (theo thứ tự)

1. `docs/vision/` — [business_overview.md](docs/vision/business_overview.md); GDD gốc ở `docs/game_design.md`
2. `docs/architecture/` — [architecture.md](docs/architecture/architecture.md), [ADR](docs/architecture/decisions/README.md)
3. `docs/product/` — [backlog feature](docs/product/backlog.md)
4. `docs/features/<feature>/spec.md`; feature lớn thì `docs/features/<feature>/<lát>/spec.md`
5. `tasks.md`, 6. `validation.md` cùng thư mục

Đặt tên thư mục feature theo `fNN-<ten-ngan>`, ví dụ `docs/features/f01-movement-camera/`.

## Môi trường

| Công cụ                                                | Phiên bản                                        | Ghi chú                                 |
| ------------------------------------------------------ | ------------------------------------------------ | --------------------------------------- |
| Node                                                   | 22 (`.nvmrc`)                                    | `npm ci` để cài đúng bản ghim           |
| Phaser                                                 | **4.3.0**, ghim cứng (ADR 011)                   | Đường lui Phaser 3.90.x nếu có lỗi chặn |
| TypeScript, Vite, Vitest, ESLint, Prettier, Playwright | ghim chính xác trong `package.json`              | Không dùng `^`                          |
| Git LFS                                                | bắt buộc cho ảnh, audio, font (`.gitattributes`) | `git lfs install`                       |

## Lệnh

> Lệnh nào khác thực tế thì sửa file này trong cùng PR.

```bash
npm ci               # cài đúng bản ghim
npm run dev          # chạy thử, mở trình duyệt theo địa chỉ Vite in ra
npm run build        # typecheck + build ra dist/ (tĩnh)
npm run typecheck    # tsc --noEmit
npm test             # Vitest (logic thuần, mô phỏng tick 60 Hz tất định)
npm run lint         # ESLint + Prettier --check
npm run e2e          # Playwright: chạy game thật trong Chromium
npm run e2e -- --shard=1/6   # chỉ một phần e2e (CI chia 6 shard song song, mỗi shard một runner)
```

Test vật lý và gameplay: logic mô phỏng viết tách khỏi Phaser, chạy theo tick cố định 60 Hz trong Vitest (đếm tick, không dùng đồng hồ thật). Ca cần màn hình thật thì dùng Playwright.

## Quy ước code

- TypeScript `strict`, `noUncheckedIndexedAccess`; không dùng `any`.
- File và thư mục `snake_case`; class `PascalCase`; hàm, biến `camelCase`; hằng `UPPER_SNAKE`; sự kiện ở thì quá khứ (`bossDefeated`), lệnh có đuôi `Requested`.
- Scene và mã nằm cùng thư mục tính năng trong `src/` (architecture.md §0, §2). Kiểu dữ liệu ở `src/data_types/`, bản thể JSON ở `data/`, mỗi kiểu có `validate()`.
- Giao tiếp liên hệ thống qua `EventBus` (ADR 009, `EventEmitter` có kiểu). Thực thể dùng `StateMachine` + component (ADR 010).
- Sprite nhận ánh sáng luôn đi cặp `<name>_albedo.webp` + `<name>_normal.webp` (ADR 003; normal được phép nửa cỡ, ADR 012). Ảnh sinh bằng `tools/make_forest_art.py`, `tools/make_moss_art.py`, `tools/make_dusk_art.py`, `tools/make_user_set.py`, `tools/make_user_bosses.py`, `tools/import_spritecanvas.py`, không sửa tay.
- Lớp vẽ (`src/scenes/adventure_art.ts`, `boss_art.ts`, `atmosphere.ts`) chỉ đọc mô phỏng, không ghi ngược.
- Văn bản người chơi thấy luôn đi qua key trong `localization/text.csv`, không viết chuỗi cứng.

## Test

- Unit ở `tests/unit/` (Vitest), tích hợp và hình ảnh ở `tests/e2e/` (Playwright), cấu trúc giống `src/`. Tên file `<đối_tượng>.test.ts`.
- Mỗi ca trong `validation.md` có mã (ví dụ `F3-TC-04`); tên test chứa mã ca: `it('F3-TC-04 parry inside window', …)`.
- Ca cảm giác (camera, nhạc, ánh sáng) ghi "kiểm tay" kèm bước làm; không coi là đạt khi chưa chạy.

## Git

- `main` là nhánh chính. Mỗi phase hoặc feature làm trên nhánh riêng (`phase-N/<tên>` hoặc `feature/fNN-<tên>`), merge qua PR sau khi người dùng duyệt.
- Không commit `node_modules/`, `dist/`, `test-results/`.
- Kiểm phạm vi ảnh hưởng trước khi commit.
