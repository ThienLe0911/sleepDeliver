# Hướng dẫn phát triển

Tài liệu cho người sửa, thêm nội dung hay chỉnh thông số của game. Bản chơi thử xem [hướng dẫn chơi](player_guide.md); trạng thái và bằng chứng xem [trạng thái slice](status_slice.md). Kiến trúc đã duyệt ở `docs/architecture/architecture.md` (bản Godot ban đầu cộng ánh xạ sang web ở §0); **file này mô tả hiện trạng cài đặt web**, và khi hai bên khác nhau thì mã và ADR 011 thắng.

## 1. Cài đặt và lệnh

Cần Node 22 (`.nvmrc`) và Git LFS (ảnh, audio, font theo `.gitattributes`).

```bash
git lfs install
npm ci               # cài đúng bản ghim (không dùng ^)
npm run dev          # chạy thử với Vite, mở địa chỉ nó in ra
npm run build        # tsc --noEmit + vite build ra dist/
npm run typecheck    # tsc --noEmit
npm test             # Vitest: logic thuần, tick 60 Hz tất định
npm run lint         # ESLint + Prettier --check
npm run e2e          # Playwright: chạy game thật trong Chromium
npm run e2e -- --shard=1/6   # một phần e2e (CI chia 6 shard)
```

Máy không tải được Chromium của Playwright: đặt `PW_CHROMIUM_PATH` tới một Chromium có sẵn. Khi chạy e2e trên máy dùng chung server (cổng 4173), tắt server cũ trước (Playwright dùng lại server đang chạy).

Stack: **Phaser 4.3.0** (ghim, ADR 011), TypeScript `strict`, Vite, Vitest, ESLint, Prettier, Playwright.

## 2. Nguyên tắc cần giữ

- **Mô phỏng tách khỏi Phaser.** Logic game là lớp thuần TypeScript chạy theo tick cố định 1/60 s (`PauseController`, `TICK_S`); Phaser chỉ vẽ và nạp tài nguyên. Nhờ vậy test Vitest chạy tất định bằng cách đếm tick, không đồng hồ thật.
- **Thông số gameplay nằm trong `data/`** (ADR 006), mỗi file có kiểu và `validate()` ở `src/data_types/`. ESLint `no-magic-numbers` bắt số thô ở toàn bộ `src/`; gameplay giữ nghiêm, lớp hạ tầng/trình bày (`core`, `hud`, `autoload`, `scenes`, `data_types`, `main.ts`) được thêm 0,5 và 2, trừ ba cảnh dev.
- **Không đọc phím trực tiếp** ngoài `src/core/input/` (ADR 004). Mọi nơi khác đọc *action* qua `ActionInput`.
- **Sự kiện liên hệ thống qua `EventBus`** có kiểu (ADR 009, đúng 11 sự kiện toàn cục, không thêm). Việc nội bộ dùng callback cục bộ.
- **Thực thể dùng `StateMachine` + component** (ADR 010).
- **Văn bản người chơi thấy qua `localization/text.csv`** (`key,vi`), không viết chuỗi cứng; dòng có dấu phẩy phải đặt trong ngoặc kép.
- **Sprite đi cặp** `<tên>_albedo.png` + `<tên>_normal.png` (ADR 003). Ảnh nhị phân dùng Git LFS.
- Quy ước tên: file/thư mục `snake_case`, class `PascalCase`, hàm/biến `camelCase`, hằng `UPPER_SNAKE`, sự kiện ở thì quá khứ (`bossDefeated`), lệnh có đuôi `Requested`. Tên định danh tra theo `docs/glossary.md`.

## 3. Bản đồ mã nguồn (`src/`)

| Thư mục | Vai trò |
| --- | --- |
| `main.ts` | Khởi tạo Phaser, chọn scene theo `?scene=` |
| `scenes/` | `MainScene` (vòng lặp chính, ghép mọi hệ thống), `HudScene`, `LetterboxScene`, `RoomVisuals` (nối parallax, đèn, mưa vào Phaser), `BossView`; ba cảnh dev (`lighting_spike`, `postfx_spike`, `postfx_test`) |
| `core/` | `state_machine`, `input` (ActionInput, đổi phím, phím cảm ứng, tay cầm), `physics` (khối đặc, va chạm), `math`, `i18n`, `data` (validate JSON) |
| `autoload/` | `EventBus`, `GameState`, `SaveSystem`, `Settings`, `ContentDB` |
| `player/` | `Player` và các trạng thái (đi, nhảy, đánh, đỡ, đèn lồng, Bước Sương, ngồi ghế...) |
| `companion/` | Bơ |
| `combat/` | `CombatWorld`, hit resolver, `Health`, dầu đèn, phản hồi (hit-stop, rung), hình nộm |
| `enemies/` | `Enemy`, đăng ký hành vi, đàn; `behaviors/` (`crow`, `ticket_swarm`, `passenger`) |
| `bosses/` | `BossFight`, `BossRunner` (timeline từ dữ liệu), vòng đục vé, sóng chướng ngại, toa tàu, hậu quả khi thắng |
| `world/` | Đăng ký phòng, đi qua cửa, ghế đá, lá thư, trạng thái phiên, **bước chân và mặt đất**, **vật cản dọc đường** (`trail_world.ts`), hạt mơ |
| `zones/` | `ZoneStateMachine` (RESTLESS → TRANSITIONING → ASLEEP), palette theo khu |
| `camera/` | `CameraRig` có quán tính, vùng camera, letterbox, rung, cú máy |
| `visuals/` | Parallax, đèn lồng, mưa, làm mờ, LUT, hậu kỳ (`PostFx`), cờ hiệu ứng, **bộ đo độ mượt**, **mô hình hình dáng nhân vật** (`figure_model.ts`; phần vẽ ở `scenes/figure_view.ts`) |
| `audio/` | `AudioDirector` (nhạc 4 stem theo nhịp), Web Audio, **bus hiệu ứng `SfxPlayer`** |
| `hud/` | Mô hình HUD, menu tạm dừng, `PauseController` |
| `data_types/` | Kiểu và `validate()` của mọi file trong `data/` |

Tests: `tests/unit/` (cấu trúc giống `src/`), `tests/e2e/` (Playwright). Tên test chứa mã ca (ví dụ `F9-TC-08`), mã lấy từ `validation.md` của feature.

## 4. Bản đồ dữ liệu (`data/`)

| File | Chỉnh gì |
| --- | --- |
| `player/player_tuning.json` | Tốc độ chạy, nhảy (độ cao, thời gian), coyote, jump buffer |
| `player/mist_step_tuning.json` | Khoảng lướt, thời gian, hồi, số lần trên không |
| `player/double_jump_tuning.json` | Cánh Đom Đóm: độ cao, số lượt trên không |
| `player/growth.json` | Bùa (hệ số, hồi chiêu), số ô, bụi mơ mỗi nguồn, giá và tác dụng từng cấp rèn |
| `world/trail_tuning.json` | Nấm nảy, bệ mục, hố, gai, tầm nhặt hạt mơ, số hạt đổi một tim |
| `combat/combat_tuning.json` | Máu, bất tử sau trúng đòn, 3 đòn combo, hình nộm, đỡ/parry, chiêu đèn lồng và Dầu Đèn, hệ số Đêm Nhẹ |
| `enemies/*.json` | Máu, kích thước, tầm phát hiện, hành vi từng loại quái (`idle_test` chỉ để thử) |
| `bosses/ticket_inspector.json`, `train_set.json` | Máu, pha và timeline, mẫu đòn; toa tàu pha 2 |
| `bench/bench_tuning.json` | Tầm tương tác, thời gian ngủ gật, zoom khi ngồi |
| `letters/letters.json`, `letter_tuning.json` | Siêu dữ liệu thư và điểm đặt; văn bản thư ở `localization/text.csv` |
| `camera/camera_tuning.json`, `cinematic_shots.json` | Quán tính camera, zoom; cú máy giới thiệu trùm |
| `visuals/*.json` | Parallax, đèn, mưa, hậu kỳ, `sprite_manifest.json`, **`auto_quality.json`** (ngưỡng và thứ tự tự giảm hiệu ứng), **`figures.json`** (hình dáng Lam, quái, trùm, Bơ: bộ phận, màu, hoạt họa), **`sprite_actors.json`** (sheet, clip, tỉ lệ từng nhân vật), **`atmosphere.json`** (sắc thái từng phòng: màu nhuộm, sương, tia sáng, đom đóm, lá, nhân vật phụ) |
| `story/captions.json` | Lời dẫn: phòng, vị trí x, key văn bản, thời gian hiện |
| `zones/zone_rain_station.json` | Palette, thời gian chuyển khu, trạng thái khu |
| `audio/music_rain_station.json` | BPM, stem, lượng tử hóa; `sfx_bank.json` (20 cue tiếng hiệu ứng); `footstep_tuning.json` (nhịp bước chân) |
| `input_map.json`, `input/remap_tuning.json` | Phím, nút tay cầm mặc định; action nào đổi được và phím nào bị cấm |
| `settings/settings_tuning.json` | Giá trị mặc định của menu tùy chọn |
| `rooms/*.json`, `world/world_map.json`, `world/room_travel_tuning.json` | Phòng (khối đặc, quái, ghế, thư, cửa, **`surfaces`** mặt đất, `movers`, `crumbles`, `springs`, `thorns`, `seeds`, `relics`, `charms`; khối `thicket` là rừng rậm), đồ thị phòng, thông số qua cửa |

Sửa JSON rồi chạy `npm test`: validator báo tên trường sai, test bản đồ kiểm cửa hai chiều, thư đặt đúng một lần, mọi vùng mặt đất nằm trên sàn thật; người máy dò đường (`tests/unit/world/trail_rooms_low.test.ts` và ba tệp cùng tên đầu, ~40 giây) đi thử từng phòng bằng vật lý thật và báo chỗ không tới được.

## 5. Việc thường làm

- **Thêm phòng:** viết `data/rooms/<id>.json` (theo phòng có sẵn), thêm vào `data/world/world_map.json`, nối cửa hai chiều (`exits`/`entries`), thêm đèn và `visual`. `tests/unit/world/khu1_map.test.ts` bắt cửa một chiều, thư trùng, thiếu camera zone.
- **Thêm loại quái:** `data/enemies/<id>.json` + một file hành vi trong `src/enemies/behaviors/` + đăng ký ở `behavior_registry.ts`; thêm văn bản nếu có.
- **Thêm lá thư:** một mục trong `data/letters/letters.json` với `pickupId`, hai key `letter.<id>.title|body` trong `localization/text.csv`, và điểm đặt `letters[]` trong phòng.
- **Thêm tiếng hiệu ứng:** thêm id vào `SFX_CUE_IDS` (`src/data_types/sfx_bank.ts`) và một cue trong `data/audio/sfx_bank.json`; phát bằng `SfxPlayer.play(id)`.
- **Thêm loại mặt đất:** thêm vào `SURFACE_KINDS` (`src/data_types/room.ts`), một cue bước chân và ánh xạ ở `src/world/footsteps.ts`, rồi vẽ vùng `surfaces` trong phòng.
- **Thêm bùa:** một mục trong `data/player/growth.json`, ba key `<id>.name|text|where` trong `localization/text.csv`, biểu tượng trong `tools/make_forest_art.py`, chỗ đặt ở `trail.charms` của một phòng; bùa có hành vi thì thêm nhánh trong `src/growth/charm_effects.ts` (ADR 014).
- **Thêm lời dẫn:** một mục trong `data/story/captions.json` và một dòng `story.*` trong `localization/text.csv`.
- **Chỉnh không khí một phòng:** sửa mục của phòng trong `data/visuals/atmosphere.json`, tải lại trang là thấy.
- **Vẽ lại nền, đạo cụ, giao diện:** sửa `tools/make_forest_art.py` rồi chạy `python3 tools/make_forest_art.py` (cần Pillow, NumPy; kết quả tất định).
- **Dựng lại nhân vật:** `python3 tools/make_user_set.py [lam stag …]` (khoảng một phút cho cả bộ). Ô cắt và cách tách nền ở `tools/art/user_poses.py`; khớp và chuyển động của Lam ở `tools/art/user_fox.py`, của các con khác ở `tools/art/user_cast.py`. Hai trùm lớn: `python3 tools/make_user_bosses.py`, cách uốn ở đầu file `src/scenes/mother_root_art.ts` và `src/scenes/whale_figure.ts`. Ngưỡng bật động tác nối của Lam ở `data/visuals/lam_motion.json`.
- **Dựng lại nụ hoa đu dây:** `PW_CHROMIUM_PATH=<chromium> python3 tools/make_moss_fox.py` (bỏ biến nếu Playwright đã có trình duyệt riêng). `tools/make_wood_spirit.py` và `tools/make_moss_creatures.py` nay chỉ còn là cọ vẽ cho nền Khu 2 và 3.
- **Sửa nhạc:** `data/audio/music_rain_station.json`; `-1` là nghỉ, `-2` là ngân tiếp, mảng con là hợp âm. F29-TC-02 bắt hai nốt cách nửa cung vang cùng lúc.
- **Nhập lại thú chồi xanh và hiệu ứng lửa:** tải bộ SpriteCanvas (CC0) và chạy `python3 -I tools/import_spritecanvas.py <thư mục đã giải nén>`; chạy xong phải chạy lại `tools/make_user_set.py` vì công cụ này ghi cả mục quái.
- **Chỉnh cảm giác hoạt họa** (đà, bụi, vệt chém): các hằng đầu file `src/scenes/adventure_art.ts`, `src/scenes/boss_art.ts`. Lớp này chỉ đọc mô phỏng, không bao giờ ghi ngược.
- **Chỉnh ngưỡng tự giảm hiệu ứng:** `data/visuals/auto_quality.json` (ngưỡng ms, độ dài cửa sổ, thứ tự tắt).

## 6. Tham số địa chỉ (debug và kiểm thử)

| Tham số | Tác dụng |
| --- | --- |
| `?room=<id>` | Vào thẳng một phòng (id trong `world_map.json`; bí danh `plain`, `boss`, `f02a`); `?entry=<id>` chọn điểm vào |
| `?newgame=1` | Xóa save rồi chơi từ đầu |
| `?plain=1` | Phòng hình khối và hình vẽ bằng mã của F20, không tải ảnh F22 (nhanh, dùng cho e2e) |
| `?fx=-rain,-lighting,+bloom` | Ép bật/tắt hiệu ứng, thắng cả Settings; tên: `parallaxBlur`, `lighting`, `rain`, `lut`, `grain`, `vignette`, `chromaticAberration`, `bloom` |
| `?autofx=0` | Tắt bộ tự giảm hiệu ứng (bắt buộc cho e2e có phòng nghệ thuật) |
| `?zone=asleep` / `?zone=transition` | Vào khu đã ngủ / xem cảnh chuyển khu |
| `?gentle=0|1` | Ép Đêm Nhẹ, thắng Settings |
| `?audio=0` | Không tạo âm thanh |
| `?postfx=1`, `?lut=<0..1>` | Bật hậu kỳ ở phòng hình khối, đặt độ pha LUT |
| `?scene=lighting_spike|postfx_spike|postfx_test` | Cảnh thử kỹ thuật (bỏ đi sau này) |

Settings lưu ở `localStorage` khóa `sleepdeliver.settings` (âm lượng, Đêm Nhẹ, hiệu ứng, tự giảm, phím đã đổi); bản lưu game do `SaveSystem` ghi, **chỉ khi ngồi ghế**.

## 7. Kiểm thử và CI

- Vitest: logic thuần, validator dữ liệu, bản đồ Khu 1, lint rules (`tests/unit/tools/lint_rules.test.ts`), tài liệu (`tests/unit/docs/docs.test.ts`).
- Playwright dùng render phần mềm nên **rất chậm** ở phòng nghệ thuật (vài tick/giây): e2e dùng `?plain=1` khi có thể, thời gian chờ rộng, `workers: 1` trong mỗi job CI.
- **CI (`.github/workflows/ci.yml`):** job `check` (typecheck, lint, Vitest, build) chạy song song với 6 shard e2e (`--shard=i/6`, mỗi shard một runner); job tổng hợp `test` giữ tên check cũ và chỉ xanh khi cả hai xong và xanh. Shard đỏ lưu `test-results/` làm artifact `e2e-results-<shard>`. Tổng khoảng 6–7 phút.
- **GitHub Pages (`.github/workflows/pages.yml`):** build và đăng `dist/` mỗi khi `main` đổi (cũng chạy tay được bằng `workflow_dispatch`).
- Ca cảm giác (camera, nhạc, ánh sáng, độ mượt trên iPhone) không tự động hóa được: ghi "kiểm tay" trong `validation.md`, xem [danh sách chơi thử](playtest_checklist.md).

## 8. Quy trình thêm feature (SPDD)

Discovery → Spec → Tasks → Implementation → Validation, mỗi feature một thư mục `docs/features/fNN-<tên>/` có `spec.md` (FR, AC, ca kiểm), `tasks.md`, `validation.md`. Không code khi spec chưa duyệt; viết test đỏ trước; mỗi AC có ca kiểm; ca nào chỉ kiểm tay được thì ghi rõ và không coi là đạt khi chưa chạy. Làm trên nhánh `feature/fNN-<tên>`, merge qua PR khi CI xanh. Thuật ngữ mới thêm vào `docs/glossary.md`; đổi quyết định kiến trúc thì viết ADR mới trong `docs/architecture/decisions/`. Thứ tự và phụ thuộc xem `docs/product/backlog.md`.

## 9. Ngoài phạm vi (chừa chỗ, không code)

Khu 4–6, trùm cuối, câu cá, máy hát, hậu game, đổi nút tay cầm. Chỗ chừa theo `architecture.md` §10 (khu là dữ liệu, boss là timeline các mẫu đòn dùng lại được, hệ modifier của Lam).
