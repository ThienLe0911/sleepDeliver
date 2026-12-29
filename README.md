# Rừng Vĩnh Dạ — nhật ký thám hiểm của Lam

Game 2D hành động – khám phá (metroidvania nhẹ) chạy trên trình duyệt. Khu rừng cổ này đã thức trắng một trăm năm. Lam, một Mộc Linh sinh ra từ rêu và gỗ già, lần theo những trang nhật ký của thầy An mất tích, cùng đom đóm **Bơ** đi tới Đền Nguyệt. Lam đánh để cho khu rừng được **ngủ yên**, chứ không để tiêu diệt.

Bản hiện tại gồm hai khu, 12 phòng: **Rừng Vĩnh Dạ** với trùm **Thạch Vệ**, và **Rừng Đèn Lồng Rêu** với trùm **Mẹ Rễ**. Có 6 loại quái, 9 trang nhật ký, 96 hạt mơ, 11 bùa, 4 trại lửa; mỗi khu có nhạc và đoạn kết riêng. Trước F22 game mang tên "Người Đưa Thư Của Giấc Ngủ", bối cảnh Ga Tàu Mưa; id trong mã vẫn giữ tên cũ ([ADR 012](docs/architecture/decisions/012-evernight-art-direction.md)).

**Chơi thử:** <https://thienle0911.github.io/sleepDeliver/> (máy tính và iPhone, xoay ngang màn hình). Cách chơi: [`docs/player_guide.md`](docs/player_guide.md).

## Công nghệ

Phaser 4.3.0 (ghim cứng, ADR 011) · TypeScript `strict` · Vite · Vitest · Playwright · ESLint + Prettier. Nhạc và tiếng hiệu ứng tổng hợp bằng Web Audio. Nhân vật chính Mộc Linh dựng từ tranh "[Forest spirit](https://opengameart.org/content/forest-spirit-0)" của PepperRacoon ([CC-BY 3.0](https://creativecommons.org/licenses/by/3.0/), đã cắt ghép, chỉnh màu và làm chuyển động). Quái và nhân vật phụ: bộ SpriteCanvas (CC0, giấy phép ở `public/assets/sprites/spritecanvas/LICENSE.txt`). Nền, đạo cụ, giao diện: sinh bằng `tools/make_forest_art.py`, `tools/make_moss_art.py` và `tools/make_moss_creatures.py`.

## Chạy từ mã nguồn

Cần Node 22 (`.nvmrc`) và Git LFS.

```bash
git lfs install
npm ci
npm run dev          # chạy thử, mở địa chỉ Vite in ra
npm run build        # typecheck + build ra dist/
npm test             # Vitest (logic thuần, tick 60 Hz)
npm run lint         # ESLint + Prettier --check
npm run e2e          # Playwright, game thật trong Chromium
```

## Cấu trúc

```
src/            mã game (scenes, core, player, combat, enemies, bosses, world, zones, camera, visuals, audio, hud...)
data/           mọi thông số thiết kế dạng JSON (gameplay không có số cứng trong mã)
localization/   text.csv: văn bản người chơi thấy
tests/          unit (Vitest) và e2e (Playwright)
tools/          công cụ sinh nền, nhập sprite, tạo LUT
docs/           vision, kiến trúc + ADR, backlog, spec/tasks/validation từng feature
```

## Tài liệu

| Muốn | Đọc |
| --- | --- |
| Chơi game | [`docs/player_guide.md`](docs/player_guide.md) |
| Chơi thử và phản hồi | [`docs/playtest_checklist.md`](docs/playtest_checklist.md) |
| Hiểu mã, chỉnh dữ liệu, thêm nội dung | [`docs/dev_guide.md`](docs/dev_guide.md) |
| Tiến độ và giới hạn của slice | [`docs/status_slice.md`](docs/status_slice.md) |
| Thiết kế game (GDD) | [`docs/game_design.md`](docs/game_design.md) |
| Tầm nhìn và phạm vi | [`docs/vision/business_overview.md`](docs/vision/business_overview.md) |
| Kiến trúc và quyết định | [`docs/architecture/architecture.md`](docs/architecture/architecture.md), [`docs/architecture/decisions/README.md`](docs/architecture/decisions/README.md) |
| Backlog và từng feature | [`docs/product/backlog.md`](docs/product/backlog.md), `docs/features/` |
| Thuật ngữ | [`docs/glossary.md`](docs/glossary.md) |

## Quy trình

Phát triển theo Spec Driven Development: Discovery → Spec → Tasks → Implementation → Validation. Không code khi spec chưa duyệt; mỗi tiêu chí nghiệm thu có ca kiểm thử (mã `Fxx-TC-nn` nằm trong tên test). Quy ước dự án và những điều không bao giờ làm ở [`AGENTS.md`](AGENTS.md). CI (GitHub Actions) chạy typecheck, lint, Vitest, build và e2e chia 4 shard trên mỗi PR; `main` tự đăng lên GitHub Pages.

## Ngoài phạm vi hiện tại

Khu 3–6, trùm cuối, câu cá, máy hát, hậu game. Xem [`docs/status_slice.md`](docs/status_slice.md) §6.
