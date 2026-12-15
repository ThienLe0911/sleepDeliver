# Kiến trúc — Người Đưa Thư Của Giấc Ngủ (Vertical Slice)

- Trạng thái: **Đã duyệt** (người dùng duyệt 2026-12-15)
- Ngày: 2026-12-15
- Dựa trên: ADR 001–007 (Accepted). Pattern dùng chung theo ADR 008–010 (Accepted).
- Phạm vi: Khu 1 Ga Tàu Mưa và boss Người Soát Vé Không Mặt ([business overview](../vision/business_overview.md) §3). Những thứ ngoài phạm vi chỉ được chừa chỗ ở §10.

## 0. Ánh xạ sang web (ADR 011)

Kiến trúc dưới đây viết bằng thuật ngữ Godot. Từ ADR 011, đọc theo bảng này; từng feature cập nhật chi tiết trong spec của nó.

| Thuật ngữ trong tài liệu                     | Bản web                                                                          |
| -------------------------------------------- | -------------------------------------------------------------------------------- |
| `project.godot`, `.tscn`, `.gd`, `.tres`     | `package.json`/`vite.config.ts`, scene Phaser (`.ts`), `.ts`, JSON trong `data/` |
| Autoload                                     | Module singleton trong `src/autoload/`                                           |
| Signal, `EventBus`                           | `EventEmitter` có kiểu trong `src/autoload/event_bus.ts`                         |
| `StateMachine`/`State` node                  | Lớp TypeScript trong `src/core/state_machine/`                                   |
| `CharacterBody2D`, `Area2D`, collision layer | Arcade Physics body, zone/overlap; tên layer là hằng trong `src/core/layers.ts`  |
| `CanvasLayer`, `Camera2D`                    | Camera Phaser và scene UI chạy song song                                         |
| `PointLight2D`, normal map                   | `LightsManager` của Phaser                                                       |
| `WorldEnvironment` glow, PostFX              | Filter/shader của Phaser                                                         |
| `AudioStreamInteractive/Synchronized`        | Web Audio (§6, giữ API ngữ nghĩa)                                                |
| `user://save_0.json`                         | `localStorage` `sleepdeliver.save.0`                                             |
| gdUnit4 / gdtoolkit                          | Vitest + Playwright / ESLint + Prettier                                          |

Cấu trúc thư mục web: `src/` (như §2, bỏ `.tscn`), `data/`, `assets/`, `localization/`, `tests/unit/`, `tests/e2e/`, `tools/`, `index.html`, `vite.config.ts`.

## 1. Nguyên tắc

1. **Một nguồn sự thật cho trạng thái khu.** `ZoneStateMachine` quyết định khu đang Mất ngủ, Đang chuyển hay Đã ngủ. Palette, nhạc, thời tiết, đèn và AI quái chỉ _nghe_ trạng thái đó, không tự giữ bản sao.
2. **Dữ liệu tách khỏi code** (ADR 006). Mọi con số tinh chỉnh (máu, sát thương, cửa sổ parry, thời lượng chuyển trạng thái, màu…) nằm trong `.tres` hoặc JSON. Code không chứa magic number gameplay.
3. **Gameplay chỉ đọc action**, không đọc phím (ADR 004).
4. **Hệ thống giao tiếp qua tín hiệu** (signal), không gọi chéo trực tiếp giữa các hệ (ADR 009).
5. **Thêm khu hay boss là thêm dữ liệu và scene**, không sửa autoload.
6. **Mọi hiệu ứng hình ảnh tắt được** qua `Settings` (GDD §Màu và hậu kỳ).

## 2. Cấu trúc thư mục

Dự án Godot đặt ở gốc repo. Scene và script nằm cùng thư mục theo tính năng.

```
/
├── project.godot            # ghim Godot 4.8-stable
├── AGENTS.md                # quy ước riêng của dự án
├── addons/gdUnit4/          # framework test (ADR 007)
├── assets/                  # file nhị phân, quản lý bằng Git LFS
│   ├── sprites/<entity_id>/<name>_albedo.png + <name>_normal.png
│   ├── backgrounds/<zone_id>/layer_<n>_albedo.png (+ _normal.png nếu cần)
│   ├── audio/music/<zone_id>/<restless|asleep>/<base|melody|rhythm|tension>.ogg
│   ├── audio/sfx/<group>/<name>.ogg
│   └── luts/<zone_id>_<restless|asleep>.png
├── data/                    # dữ liệu thiết kế (ADR 006)
│   ├── combat/combat_tuning.tres
│   ├── player/player_tuning.tres
│   ├── enemies/<enemy_id>.tres
│   ├── bosses/<boss_id>/boss.tres, phase_<n>.tres
│   ├── attack_patterns/<pattern_id>.tres
│   ├── zones/<zone_id>/zone.tres, palette_restless.tres, palette_asleep.tres, music_set.tres
│   └── letters/letters.json        # metadata thư (văn bản ở localization/)
├── localization/text.csv    # key,vi (thêm cột en sau)
├── src/
│   ├── autoload/            # §4
│   ├── core/                # state machine, component dùng chung (ADR 010)
│   ├── data_types/          # class Resource: ZoneData, ZonePalette, EnemyData, BossData…
│   ├── player/              # player.tscn, player.gd, states/
│   ├── companion/           # companion_bo
│   ├── combat/              # umbrella, guard/parry, lantern skill, hitbox/hurtbox
│   ├── enemies/<enemy_id>/
│   ├── bosses/              # boss_runner, attack executors, boss_conductor/
│   ├── zones/               # zone.gd, palette/weather/light controllers, zone_rain_station/
│   ├── world/               # bench_checkpoint, letter_pickup, camera_zone
│   │   └── test_room/       # phòng thử cho từng feature (F1a: f01a_test_room.tscn)
│   ├── camera/              # camera_rig, letterbox
│   ├── rendering/shaders/   # post_fx, dof_layer, rain
│   ├── ui/                  # hud, letter_reader, pause_menu
│   └── main/                # main.tscn (scene gốc)
├── tests/
│   ├── unit/                # cấu trúc thư mục giống src/
│   └── integration/         # scene runner: combat, zone transition, boss
└── docs/                    # có .gdignore để Godot không quét
```

## 3. Scene tree chính

```
Main (Node)                                   src/main/main.tscn
├── WorldEnvironment                          glow 2D HDR (bloom)
├── World (Node2D)                            chứa scene khu đang chơi
│   └── ZoneRainStation (Zone)                src/zones/zone_rain_station/zone_rain_station.tscn
│       ├── Parallax (Node2D)
│       │   ├── FarLayers: CanvasGroup(dof_layer) > Parallax2D ×3–4   (blur theo độ xa)
│       │   ├── NearBackground: Parallax2D ×1
│       │   └── (lớp chơi nằm ngoài Parallax)
│       ├── Level (TileMapLayer + StaticBody2D, theo phòng)
│       ├── Lights (PointLight2D đèn ga, LightOccluder2D)
│       ├── Weather (GPUParticles2D mưa)
│       ├── Entities
│       │   ├── Player (CharacterBody2D) > Lantern (PointLight2D), CompanionBo
│       │   ├── Enemies/*
│       │   ├── BenchCheckpoints/*
│       │   └── LetterPickups/*
│       ├── BossArena (BossRunner + arena phase 1 + TrainSet phase 2)
│       ├── CameraZones/* (Area2D: zoom, giới hạn, kích hoạt letterbox)
│       ├── Foreground: CanvasGroup(dof_layer) > Parallax2D (lá, dây điện, mưa sát ống kính)
│       └── ZoneControllers (PaletteController, WeatherController, ZoneLightController)
├── CameraRig (Camera2D + script quán tính)
├── PostFX (CanvasLayer 50) > ColorRect(post_fx.gdshader)       LUT, grain, vignette, CA
├── Letterbox (CanvasLayer 60) > 2 ColorRect đen (tween 16:9 ↔ 21:9)
└── UI (CanvasLayer 100) > HUD, LetterReader, PauseMenu
```

Thứ tự vẽ: lớp xa → lớp chơi → tiền cảnh → PostFX → Letterbox → UI. Letterbox và UI không bị LUT hay grain tác động.

**Quy ước lớp parallax** (ADR 003): chỉ số âm là phía sau, 0 là lớp chơi.

| Lớp | `scroll_scale` gợi ý | Blur DOF | Nội dung Khu 1                        |
| --- | -------------------- | -------- | ------------------------------------- |
| -5  | 0.05                 | mạnh     | bầu trời mưa                          |
| -4  | 0.15                 | vừa      | thành phố xa                          |
| -3  | 0.3                  | nhẹ      | tàu ma chạy ngang                     |
| -2  | 0.5                  | rất nhẹ  | mái nhà ga phía sau                   |
| -1  | 0.8                  | không    | cột, bảng giờ tàu                     |
| 0   | 1.0                  | không    | lớp chơi                              |
| +1  | 1.3                  | vừa      | tiền cảnh: dây điện, mưa sát ống kính |

Giá trị cụ thể nằm trong scene khu và được tinh chỉnh ở F2.

**Collision layers** (đặt tên trong `project.godot`):
1 `world` · 2 `player` · 3 `enemy` · 4 `player_hitbox` · 5 `enemy_hitbox` · 6 `interactable` · 7 `hazard` · 8 `camera_zone`.

## 4. Autoload (singleton)

Thứ tự nạp như bảng. Autoload sau chỉ được phụ thuộc autoload trước.

| Autoload           | Trách nhiệm                                                                                                                                      | Không làm                         |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------- |
| `EventBus`         | Khai báo signal toàn cục (ADR 009). Không có logic.                                                                                              | Giữ trạng thái                    |
| `Settings`         | Âm lượng, bật tắt từng hiệu ứng hình, độ khó (`difficulty_gentle_night`), remap input. Lưu `user://settings.cfg`.                                | Lưu tiến trình chơi               |
| `ContentDB`        | Nạp và kiểm tra dữ liệu: zone, enemy, boss, pattern, letters.json. Tra cứu theo id.                                                              | Sửa dữ liệu lúc chạy              |
| `GameState`        | Trạng thái tiến trình: khu đã ngủ, ghế đá cuối, thư đã nhặt, kỹ năng đã mở, máu và dầu hiện tại. Xuất và nhập thành Dictionary cho `SaveSystem`. | Đọc ghi file                      |
| `ZoneStateMachine` | Trạng thái của mọi khu (§5).                                                                                                                     | Tự đổi màu hay nhạc               |
| `AudioDirector`    | Nhạc 4 stem và chuyển theo nhịp (§6); SFX bus.                                                                                                   | Quyết định trạng thái khu         |
| `FeedbackDirector` | Hit-stop (time scale tạm thời), yêu cầu rung camera, rung tay cầm. Thông số lấy từ `combat_tuning.tres`.                                         | Logic combat                      |
| `SaveSystem`       | Ghi và đọc `user://save_0.json` có `version`, migrate khi đổi version. Chỉ lưu khi ngồi ghế đá (GDD §Cơ chế thư giãn).                           | Biết cấu trúc nội bộ của gameplay |

Camera, letterbox và PostFX là node trong `Main`, không phải autoload, vì chúng gắn với một viewport. Chúng nhận lệnh qua `EventBus`.

## 5. ZoneStateMachine

```
RESTLESS ──(boss_defeated)──▶ TRANSITIONING ──(hết thời lượng)──▶ ASLEEP
    ▲                                                              │
    └───────────── (chỉ hậu game "Đêm Mất Ngủ", ngoài phạm vi) ─────┘
```

- **Dữ liệu:** `ZoneData` (`data/zones/<zone_id>/zone.tres`) gồm `zone_id`, `palette_restless`, `palette_asleep`, `music_set`, `transition_duration`, `transition_curve`, `boss_id`.
- **API:** `get_state(zone_id)`, `get_blend(zone_id) -> float` (0 = Mất ngủ, 1 = Đã ngủ), `begin_transition(zone_id)`, `force_state(zone_id, state)` (chỉ dùng cho test, load save và debug).
- **Signal** (khai báo trong `EventBus`): `zone_state_changed(zone_id, from, to)` và `zone_blend_changed(zone_id, blend)` (phát mỗi frame khi đang chuyển).
- **Người nghe** (mỗi hệ chỉ đọc blend hoặc state, không tự giữ bản sao):

| Người nghe            | Đọc   | Hành vi                                                                                                               |
| --------------------- | ----- | --------------------------------------------------------------------------------------------------------------------- |
| `PaletteController`   | blend | Nội suy LUT, màu đèn, màu mưa, độ grain giữa 2 `ZonePalette` và đẩy uniform vào `post_fx`                             |
| `WeatherController`   | blend | Mưa nặng → mưa phùn (số hạt, tốc độ, độ trong)                                                                        |
| `ZoneLightController` | blend | Đèn ga trắng gắt → vàng hổ phách                                                                                      |
| `AudioDirector`       | state | RESTLESS → TRANSITIONING: chuyển sang bộ nhạc Đã ngủ ở ô nhịp kế tiếp                                                 |
| `EnemyBase`           | state | Vào TRANSITIONING: quái đang hung chuyển sang "ngủ thiếp" rồi sang hành vi hiền (`asleep_behavior` trong `EnemyData`) |
| `GameState`           | state | Ghi khu đã ngủ để lưu ở lần ngồi ghế kế tiếp                                                                          |

- **Load save:** `SaveSystem` → `GameState` → `ZoneStateMachine.force_state()`, nên khu đã ngủ vào thẳng ASLEEP, không chạy lại cảnh chuyển.
- **Thời lượng và đường cong** chuyển trạng thái được chốt trong spec F6.

## 6. AudioDirector

Theo ADR 002: `AudioStreamInteractive` chứa 2 clip (`restless`, `asleep`). Mỗi clip là một `AudioStreamSynchronized` gồm 4 stem.

- **Dữ liệu:** `MusicSetData` (`music_set.tres`) gồm `bpm`, `beats_per_bar`, stem cho từng trạng thái, `bench_duck_db` (−30% ≈ −3.1 dB; con số chính xác chốt ở F6), thời gian fade.
- **Quy tắc lớp** (GDD §Nhạc phân lớp):

| Lớp       | Bật khi                                                                        |
| --------- | ------------------------------------------------------------------------------ |
| `BASE`    | luôn bật                                                                       |
| `MELODY`  | đang khám phá (không trong trận boss, không ngồi ghế)                          |
| `RHYTHM`  | có quái hung trong bán kính phát hiện (đếm qua `EventBus.enemy_aggro_changed`) |
| `TENSION` | đang đánh boss, hoặc khu còn RESTLESS                                          |
| Ghế đá    | chỉ còn `BASE`, giảm âm lượng tổng                                             |

- **Lượng tử hóa:** mọi thay đổi lớp được xếp hàng tới phách hoặc ô nhịp kế tiếp. Vị trí phát tính từ `get_playback_position()` cộng `AudioServer.get_time_since_last_mix()` trừ `AudioServer.get_output_latency()`.
- **API ngữ nghĩa:** `set_layer(layer, on)`, `set_zone_state(state)`, `enter_bench()`, `exit_bench()`, `start_boss_music(boss_id)`. Khi chuyển sang FMOD sau này chỉ thay phần thực thi.
- **Rủi ro cần spike ở task đầu F6:** chỉnh âm lượng stem của `AudioStreamSynchronized` khi nó nằm trong `AudioStreamInteractive` có được áp dụng ngay không. Nếu không, phương án lui là 2 `AudioStreamPlayer`, mỗi cái phát một `AudioStreamSynchronized`, và tự crossfade theo ô nhịp.

## 7. Combat và thực thể

Mẫu thực thể theo ADR 010: `StateMachine` node + component.

- **Component dùng chung** (`src/core/components/`): `Health` (máu, nhận sát thương, áp hệ số độ khó), `Hurtbox` và `Hitbox` (Area2D, mang `AttackInfo`: sát thương, knockback, có parry được không), `Interactable`.
- **Player:** `CharacterBody2D` + `StateMachine` với các state: `idle`, `run`, `jump`, `fall`, `attack_1/2/3`, `guard`, `parry_success`, `lantern_cast`, `hurt`, `sit_bench`, `dozing_bench`, `dead`, `mist_step`.
  - Combo 3 đòn: cửa sổ nối đòn và combo buffer nằm trong `combat_tuning.tres`.
  - Parry: giữ `guard` để mở ô. Đòn tới trong `parry_window_ms` đầu tiên là parry: phát `EventBus.parry_succeeded`, quái bị `stagger`, `FeedbackDirector` hit-stop 80–120 ms và rung nhẹ.
  - Đèn lồng: tốn `lamp_oil`, hồi dầu khi đánh trúng (`oil_gain_per_hit`).
- **Quái:** `EnemyBase` (`CharacterBody2D` + `StateMachine`) đọc `EnemyData`: chỉ số, `restless_behavior` (scene state), `asleep_behavior` (scene state), `dozing_vfx`. Hết máu thì vào state `dozing` (ngủ thiếp, tan thành đốm sáng), không có khái niệm "chết".
  - Khi khu RESTLESS, quái hồi lại lúc player ngồi ghế đá hoặc respawn (Q5).
  - Khi khu ASLEEP, quái hiền, không có hitbox, không nhận đòn (Q5).
- **Ghế đá:** `bench_checkpoint` phát `EventBus.bench_sat(bench_id)`. Hệ quả: `GameState` hồi máu và dầu, `SaveSystem.save()`, `AudioDirector.enter_bench()`, camera kéo xa, ẩn UI. Ngồi quá `doze_after_s` (30 s) thì Lam ngủ gật.
- **Chết:** màn tối, respawn ở ghế đá cuối, không mất gì (Q4).

## 8. Hệ thống boss dựa trên dữ liệu

```
BossData (boss.tres)
├── boss_id, max_health, intro_shot (đường camera 4–6 s), music_cue
└── phases: Array[BossPhase]
       BossPhase (phase_n.tres)
       ├── enter_at_health_ratio (1.0, 0.5…)
       ├── arena_scene (tùy chọn: thay đấu trường, ví dụ TrainSet cho pha 2)
       ├── on_enter_cinematic (tùy chọn)
       └── timeline: Array[TimelineStep]
              TimelineStep: pattern: AttackPattern, delay_before_s, repeat, sync (NONE | BEAT | SECOND_HAND)
AttackPattern (attack_patterns/<id>.tres)
├── pattern_id, executor_scene (PackedScene có script AttackExecutor)
└── params: Dictionary (bán kính, số vòng, tốc độ…), telegraph_s
```

- **`BossRunner`** chạy timeline của pha hiện tại: lấy step, chờ đồng bộ, tạo `AttackExecutor`, gọi `start(context)`, chờ signal `finished`, sang step kế. Khi máu chạm ngưỡng pha thì kết thúc đòn đang chạy (nếu pattern cho phép ngắt) và vào pha mới.
- **`AttackExecutor`** chỉ nhận `BossContext` (vị trí boss, vị trí player, arena, clock), nên một pattern dùng được cho mọi boss. Trùm cuối Pha 1 sẽ là một `BossData` có timeline tham chiếu pattern của sáu boss.
- **Người Soát Vé (slice):** pattern `attack_ticket_punch_ring` (vòng sát thương theo nhịp kim giây, `sync = SECOND_HAND`). Pha 2 dùng `arena_scene = TrainSet`: 3–4 toa lặp, hậu cảnh và đường ray cuộn nhanh; chướng ngại cột tín hiệu và gầm cầu là pattern riêng; rơi khỏi tàu mất 1 ô máu và về toa gần nhất (Q8).
- **Cú máy giới thiệu** và letterbox: `BossRunner` phát `EventBus.cinematic_requested(shot)` và `EventBus.letterbox_requested(true)`.
- Khi boss thua: `EventBus.boss_defeated(boss_id)` → `ZoneStateMachine.begin_transition(zone_id)` và `GameState` mở `ability_mist_step` (Q2).

## 9. Camera, hậu kỳ, dữ liệu văn bản, save

- **CameraRig:** bám theo player bằng spring-damper (quán tính), nhìn trước theo hướng chạy. `CameraZone` (Area2D) đặt zoom và giới hạn cho từng không gian (GDD §Camera). Rung camera nhận từ `FeedbackDirector`. Thông số trong `data/camera/camera_tuning.tres`.
- **PostFX shader:** LUT A/B và blend, film grain, vignette, chromatic aberration. Mỗi hiệu ứng có uniform bật tắt lấy từ `Settings`. Bloom dùng glow của `WorldEnvironment`. DOF là shader `dof_layer` trên `CanvasGroup` (`use_mipmaps`), có mức blur theo lớp.
- **Văn bản:** `localization/text.csv` được Godot import thành `Translation`. Key theo mẫu `letter.<letter_id>.title|body`, `ui.<screen>.<item>`. `data/letters/letters.json` gồm `id`, `zone_id`, `title_key`, `body_key`, `recipient_id` (để trống trong slice), `pickup_id`. `ContentDB` kiểm thiếu key và id trùng khi chạy test.
- **Save (`user://save_0.json`):**
  ```json
  {
    "version": 1,
    "last_bench_id": "bench_rs_01",
    "zones": { "zone_rain_station": "ASLEEP" },
    "letters_collected": ["rs_001"],
    "abilities": ["ability_mist_step"],
    "player": { "health": 5, "lamp_oil": 100 }
  }
  ```
  Chi tiết chốt trong spec F5.

## 10. Chừa chỗ cho phần ngoài phạm vi (không code trong slice)

| Phần sau này                          | Điểm mở rộng đã có                                                                                   |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Khu 2–6                               | Thêm `ZoneData`, scene khu, `MusicSetData`, palette; `ZoneStateMachine` đã quản lý nhiều khu theo id |
| Boss khu khác, trùm cuối              | Thêm `AttackPattern`, `BossData`; `BossRunner` không đổi                                             |
| Tem thư                               | `Health` và chỉ số player đọc qua `StatModifiers` (danh sách modifier rỗng trong slice)              |
| Gửi thư đúng người, Ông Chủ Trạm Nghỉ | Trường `recipient_id` trong letters.json; `bench_checkpoint` có slot NPC rỗng                        |
| Máy hát, Chỉ Ngắm, câu cá             | `AudioDirector` đã tách nhạc theo `MusicSetData`; trạng thái ASLEEP đã có quái hiền                  |
| Bản đồ vẽ tay                         | `GameState` có sẵn chỗ lưu phòng đã ghé (`rooms_visited`)                                            |
| Đêm Mất Ngủ (hậu game)                | Mũi tên ASLEEP → RESTLESS trong state machine được chừa, chưa cài                                    |
| Phản chiếu mặt nước                   | Chưa có trong slice; thêm shader sau, không đổi asset (ADR 003)                                      |

## 11. Kiểm thử

- `tests/unit/`: logic thuần, gồm InputBuffer, cửa sổ combo và parry, `Health` + độ khó, chuyển trạng thái và blend của `ZoneStateMachine`, lượng tử hóa nhịp của `AudioDirector` (tính toán, không phát âm thanh), `BossRunner` chạy timeline với executor giả, migrate của `SaveSystem`, validator `ContentDB`.
- `tests/integration/`: scene runner của gdUnit4 giả lập input theo frame (parry trong và ngoài cửa sổ, combo 3 đòn, boss thua → khu sang ASLEEP).
- Những gì không tự động được (độ mượt camera, cảm giác nhạc, độ đẹp ánh sáng) ghi "kiểm tay" trong `validation.md` của từng feature.
