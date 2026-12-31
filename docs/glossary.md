# Glossary — tên tiếng Việt (GDD) → identifier trong code

> Bản nháp Phase 0. Chỉ gồm thuật ngữ trong phạm vi slice và những thứ kiến trúc cần chừa chỗ.
> Quy ước (ADR 011): `snake_case` cho id dữ liệu và tên file JSON; `kebab-case`/`snake_case` cho file `.ts` (chọn `snake_case`); `PascalCase` cho class; `camelCase` cho hàm và biến.

## Nhân vật

| Tiếng Việt | Identifier | Ghi chú |
| --- | --- | --- |
| Lam | `player` / `Player` | |
| Bơ | `companion_bo` / `CompanionBo` | |
| Ông Chủ Trạm Nghỉ | `npc_station_keeper` | ngoài phạm vi |
| Dì Sương | `npc_aunt_suong` | ngoài phạm vi |

## Khu vực và trạng thái

| Tiếng Việt | Identifier | Ghi chú |
| --- | --- | --- |
| Khu vực | `zone` / `ZoneData` | |
| Ga Tàu Mưa | `zone_rain_station` | Khu 1 |
| Mất ngủ | `ZoneState.RESTLESS` | |
| Đang chuyển | `ZoneState.TRANSITIONING` | |
| Đã ngủ / chìm vào giấc ngủ | `ZoneState.ASLEEP` | |
| Cổng Giấc | `sleep_gate` | ngoài phạm vi |
| Xứ Mộng Du | `dreamland` | tên thế giới |

## Quái và boss Khu 1

| Tiếng Việt | Identifier |
| --- | --- |
| Quạ Ô Rách | `enemy_torn_umbrella_crow` |
| Bầy Vé Lạc | `enemy_lost_ticket_swarm` |
| Hành Khách Đợi Mãi | `enemy_waiting_passenger` |
| Người Soát Vé Không Mặt | `boss_conductor` |
| Đòn đục vé (vòng tròn theo kim giây) | `attack_ticket_punch_ring` |
| Pha 2 chạy trên toa tàu | `boss_conductor_phase_train` |
| Ngủ thiếp (quái bị hạ) | `fall_asleep` (state `DOZING`) |
| Choáng (sau parry) | `stagger` |

## Combat và tài nguyên

| Tiếng Việt | Identifier |
| --- | --- |
| Ô giấy | `paper_umbrella` |
| Combo 3 đòn chém | `umbrella_combo` |
| Mở ô đỡ / parry | `umbrella_guard` / `parry` |
| Đèn lồng | `lantern` |
| Chiêu đèn lồng | `lantern_skill` |
| Dầu Đèn | `lamp_oil` |
| Máu | `health` |
| Tem thư | `stamp` (ngoài phạm vi) |
| Bước Sương | `ability_mist_step` |
| Độ khó "Đêm Nhẹ" | `difficulty_gentle_night` |

## Hệ thống

| Tiếng Việt | Identifier |
| --- | --- |
| Trạm ghế đá | `bench_checkpoint` |
| Lá thư (chưa gửi) | `letter` / `LetterData` |
| Lớp nhạc Nền / Giai điệu / Nhịp / Căng | `MusicLayer.BASE` / `MELODY` / `RHYTHM` / `TENSION` |
| Palette theo trạng thái | `zone_palette` |
| Letterbox 21:9 | `cinematic_letterbox` |
| Cú máy giới thiệu boss | `boss_intro_shot` |
| Lam ngủ gật trên ghế đá | `dozing_bench` (state player) |
| Dừng hình khi trúng đòn | `hit_stop` |
| Rung camera | `camera_shake` |
| Cho nhảy trễ sau khi rời mép | `coyote_time` |
| Nhớ lệnh nhảy bấm sớm | `jump_buffer` |
| Cắt độ cao nhảy khi nhả phím | `jump_cut` |
| Thông số di chuyển của Lam | `PlayerTuning` (`data/player/player_tuning.json`) |
| Đấu trường toa tàu (pha 2 boss) | `TrainSet` (scene) |
| Đòn tấn công của boss (dữ liệu) | `AttackPattern` / `attack_<id>` |
| Chuỗi đòn của một pha boss | `BossPhase.timeline` |

## Camera và Bơ (F1b)

| Tiếng Việt | Identifier | Ghi chú |
| --- | --- | --- |
| Rig camera | `CameraRig` (`src/camera/camera_rig.ts`) | camera quán tính, mô phỏng thuần |
| Vùng camera | `camera_zone` / `CameraZone` | zoom, giới hạn, letterbox theo vùng |
| Khung phim 21:9 | `letterbox` / `Letterbox` | thanh đen trượt ra, `ratio` 0 → 1 |
| Nhìn trước | `look_ahead` | camera lệch theo hướng Lam quay mặt |
| Lò xo giảm chấn tới hạn | `smooth_damp` | quán tính không nảy, tất định |
| Đom đóm Bơ | `companion_bo` / `CompanionBo` | bay theo Lam, chỉ hình ảnh |

## Hình ảnh và hậu kỳ (F2, đề xuất; chốt khi duyệt)

| Tiếng Việt | Identifier | Ghi chú |
| --- | --- | --- |
| Lớp nền parallax | `parallax_layer` / `ParallaxTuning` | `depth` âm là phía sau, 0 là lớp chơi |
| Mức mờ theo lớp | `blur_level` | DOF giả bằng texture làm mờ sẵn lúc nạp (`boxBlurRgba`), bảng ở `data/visuals/` |
| Cờ hiệu ứng | `effect_flags` / `resolveEffectFlags` | `parallaxBlur`, `lighting`, `rain`, `lut`, `grain`, `vignette`, `chromaticAberration`, `bloom`; `?fx=-rain,...` |
| Cặp sprite có normal | `sprite_manifest` | `<name>_albedo` + `<name>_normal` (ADR 003); WebP, normal được phép nửa cỡ (ADR 012) |
| Đèn lồng của Lam | `lantern` / `lanternState` | nhấp nháy tất định |
| Ngân sách đèn | `light_budget` / `selectLights` | tối đa `maxLights` đèn bật |
| Mưa | `rain_field` / `RainField` | hai lớp `far`, `near`, tất định theo seed |
| Hậu kỳ | `post_fx` / `PostFx` | LUT, grain, vignette, chromatic aberration, bloom | (`POST_FX_ORDER`, `setLutBlend`, `?postfx=1`, `?lut=`); filter: `lut_filter`, `basic_filters` (grain, vignette, chromatic aberration); bloom: `BloomController`
| Bảng màu LUT | `lut` | dải 256×16, trộn A/B theo `lutBlend` |
| Máu | `health` / `Health` | số ô máu, bất khả xâm phạm (`invulnerable`) sau khi trúng |
| Vùng đánh / vùng nhận đòn | `hitbox` / `hurtbox` | `AttackInfo` gắn theo mỗi lần vung (`swingId`) |
| Phân xử va chạm | `hit_resolver` / `HitResolver` | một lần vung chỉ trúng một mục tiêu một lần |
| Hit-stop | `hit_stop` / `FeedbackDirector` | đóng băng mô phỏng chiến đấu vài tick khi trúng |
| Rung camera | `camera_shake` / `CameraShake` | nghe `cameraShakeRequested` |
| Hình nộm tập | `training_dummy` / `TrainingDummy` | đứng yên hoặc ra đòn có báo hiệu |
| Thế giới chiến đấu | `combat_world` / `CombatWorld` | một tick chiến đấu: hit-stop, phân xử, áp sát thương |
| Đỡ đòn / cửa sổ parry | `guard` / `parry_window` | state `guard`, `parry_success`; `parryWindowS` |
| Choáng | `stagger` | hình nộm bị parry không ra đòn trong `staggerS` |
| Dầu Đèn | `lamp_oil` / `LampOil` | hồi khi ô giấy trúng (`oilGainPerHit`), tiêu khi tung đèn (`castCost`) |
| Chiêu đèn lồng | `lantern_cast` | state; hitbox tia sáng phía trước |
| Đêm Nhẹ | `gentle_night` / `gentleNightDamageFactor` | hệ số sát thương nhận vào 0,5, `setGentleNight` |
| HUD | `hud` / `hudModel` / `HudScene` | ô máu và thanh dầu |
| Quái | `enemy` / `Enemy` | `EnemyData`, `EnemyBehavior`, `enemy_registry` |
| Ngủ thiếp | `dozing` | quái hết máu mờ dần thành đốm sáng, rồi `gone` |
| Chế độ khu của quái | `restless` / `asleep` | `Enemy.setMode`; `?zone=asleep` |
| Mục tiêu chiến đấu | `combat_target` / `CombatTarget` | hình nộm và quái dùng chung |
| Quạ Ô Rách | `crow` / `CrowBehavior` | `hover` → `telegraph` → `dive` → `retreat` |
| Đàn | `flock` / `Flock` | token: một quạ lao một lúc |
| Bầy Vé Lạc | `ticket_swarm` / `SwarmBehavior` | `seek` → `warn` → `pulse`; `ticketOffsets` |
| Hành Khách Đợi Mãi | `passenger` / `PassengerBehavior` | `still` → `creep` → `warn` → `strike` → `recover`; `isWatched` (Lam nhìn thì đứng yên) |
| Đẩy lùi | `KnockbackSlide` / `SLIDE_SCALE_S` | Mục tiêu trúng đòn trượt thật `knockbackPxS × SLIDE_SCALE_S` px trong `flashS`; `Player.lungeStopped` bỏ lao tới khi đã trúng |
| Va chạm thân | `contactDamage` / `Enemy.blocksPlayer` | Quái hung chặn Lam đi xuyên (tách ngang qua `SolidWorld`) và gây sát thương khi chồng thân; `pulseReachPx` vươn đợt cắt của bầy |
| Lưu / nạp | `SaveSystem` / `SaveData` / `KeyValueStore` | Một ô `sleepdeliver.save.0`, JSON có `version`, `migrate`; chỉ lưu khi ngồi ghế |
| Ghế đá | `BenchSystem` / `BenchSpot` / `sit_bench` / `dozing_bench` | Ngồi: hồi, lưu, báo `benchSat`, hồi quái, đặt điểm hồi sinh; ngồi quá `dozeAfterS` thì ngủ gật, Bơ `curl` trên đùi |
| Khu (trạng thái) | `ZoneStateMachine` / `ZoneState` / `ZoneData` | Một nguồn sự thật cho `RESTLESS` (0) → `TRANSITIONING` (1) → `ASLEEP` (2); `blend` smoothstep 0→1 qua `zoneBlendChanged`; người nghe (LUT, đèn ga, mưa, quái) chỉ đọc, không giữ bản sao |
| Nhạc phân lớp | `AudioDirector` / `AudioBackend` / `MusicSetData` | Bốn lớp `BASE`, `MELODY`, `RHYTHM`, `TENSION` × hai bộ `restless`/`asleep`; mọi đổi lớp hẹn tới phách kế (`nextBoundary`), đổi bộ ở ô nhịp kế; `WebAudioBackend` tổng hợp bằng Web Audio, `FakeBackend` cho test |
| Boss / trận boss | `Boss` / `BossFight` / `BossRunner` / `BossData` | `Boss` là `CombatTarget`; `BossFight`: `waiting` → `intro` → `fighting` → `defeated`; `BossRunner` chạy timeline pha theo `BossData` |
| Nhịp kim giây | `BossClock` / `tickIndex` / `justTicked` | Mỗi `secondS` giây một nhịp; đòn đục vé bật vòng sát thương đúng nhịp |
| Vật nguy hiểm | `BossHazard` | Vòng đục vé, chướng ngại: `CombatTarget` chỉ gây hại, không nhận đòn; `telegraphing` → `active` → `expired` |
| Cú máy giới thiệu | `CinematicDirector` / `ShotData` / `CameraRig.override` | Shot 4–6 s nội suy quanh tâm boss, kèm letterbox và khóa input (`ActionInput.setLocked`) |
| Bước Sương | `MistStepState` / `MistStepTuning` / `ability_mist_step` / action `dash` | Kỹ năng lướt ngang mở sau khi hạ Người Soát Vé; quãng và thời gian cố định, hồi chiêu, 1 lần trên không mỗi lần rời đất |
| Đoàn tàu | `TrainSet` / `TrainSetData` | Pha 2: các toa cách nhau khe hở; rơi khỏi tàu mất 1 máu và về toa cuối đứng |
| Lá thư | `LetterData` / `letters.json` / `letterCollected` | Thư rơi cần giao; đi vào tầm là nhặt, ghi vào `GameState.lettersCollected` (F8) |
| Hệ thống thư | `LetterSystem` | Nhặt thư trong tầm, mở và đóng bảng đọc (`interact` hoặc khi đi xa); không dừng game |
| Bơ phát sáng | `CompanionBo.glow` / `setGlowTarget` | Bơ sáng dần khi có thư chưa nhặt trong `glowRangePx`, tắt dần khi xa |
| Tạm dừng | `PauseController` / action `pause` | Dừng mô phỏng, không cộng dồn thời gian; không lưu game (F9) |
| Menu tạm dừng | `createPauseMenu` / `pauseMenuModel` | Menu DOM: âm lượng, Đêm Nhẹ, 8 hiệu ứng hình |
| Âm lượng nhạc người chơi | `Settings.musicVolume` / `AudioDirector.setUserMusicVolume` | Hệ số nhân thêm vào gain tổng của nhạc |
| Tiếng hiệu ứng | `SfxCue` / `SfxBankData` / `SfxPlayer` / `AudioBackend.playCue` | 12 cue tổng hợp Web Audio trong `data/audio/sfx_bank.json`; bus SFX riêng tách khỏi master nhạc; chặn dồn tiếng theo `minIntervalS` và `maxVoices` |
| Âm lượng hiệu ứng người chơi | `Settings.sfxVolume` / `SfxPlayer.setUserSfxVolume` | Hệ số nhân vào gain mỗi cue |
| Đổi phím | `KeyBindings` / `applyKeyBindings` / `rebind` / `KeyCapture` / `RemapTuning` | Phím chính người chơi chọn cho 10 action, lưu trong `Settings.keyBindings`; xung đột thì hoán đổi; `pause` và `hint` cố định; áp dụng tức thì qua `ActionInput.setMap` |
| Hiệu ứng hình tức thì | `RoomVisuals.setFlags` / `changedEffects` / `MainScene.applyEffectFlags` | Đổi 8 cờ hiệu ứng lúc chạy từ menu tạm dừng, không tải lại; `?fx=` vẫn thắng Settings |
| Tiếng bước chân / mặt đất | `FootstepTracker` / `surfaceAt` / `RoomData.surfaces` / `SurfaceKind` | Nhịp bước theo quãng đường chạy trên đất; hai mặt đất trong slice: `floor` (sàn ga) và `puddle` (vũng nước); cue `footstepFloor`, `footstepPuddle` |
| Tự giảm hiệu ứng | `FrameMonitor` / `Settings.autoEffects` / `Settings.autoOff` | Đo khung vẽ thật, tự tắt từng hiệu ứng theo thứ tự trong `auto_quality.json` khi máy chậm; không ghi đè lựa chọn tay |
| Tên hiệu ứng | `EFFECT_NAMES` | Danh sách 8 cờ hiệu ứng hình dùng chung cho Settings và menu |
| Cửa thoát | `RoomExitData` / `RoomData.exits` | Vùng dẫn sang phòng kề; chân Lam vào là đổi phòng (F10a) |
| Điểm vào | `RoomEntryData` / `RoomData.entries` | Nơi Lam xuất hiện khi vào phòng từ một cửa |
| Bản đồ Khu 1 | `WorldMapData` / `world_map.json` / `RoomRegistry` | Danh sách phòng của khu, phòng đầu, kiểm chéo cửa/thư/ghế |
| Đổi phòng | `RoomTravel` / `startTravel` | Phát hiện bước vào cửa, mờ dần, khởi động lại scene ở phòng đích |
| Trạng thái phiên | `SessionState` | `GameState` và máu/dầu giữ qua các lần đổi phòng, không ghi đĩa |

## Hình dáng nhân vật (F20)

| Tiếng Việt | Identifier | Ghi chú |
| --- | --- | --- |
| Hình dáng nhân vật | `FigureDef` / `figures.json` | danh sách bộ phận theo tỉ lệ thân, `data/visuals/figures.json` |
| Bộ phận hình dáng | `FigurePart` | `rect`, `ellipse` hoặc `poly`, có thể có `anim` |
| Mô hình hình dáng (thuần) | `buildFigure` (`src/visuals/figure_model.ts`) | tính đa giác từ định nghĩa, thời gian, chuyển động |
| Lớp vẽ hình dáng | `FigureView` (`src/scenes/figure_view.ts`) | Phaser `Graphics`, tô lại mỗi khung |
| Diễn viên sprite | `SpriteActor` / `sprite_actors.json` | clip, tỉ lệ, điểm chân của một nhân vật vẽ bằng sprite sheet (F21) |

## Rừng Vĩnh Dạ (F22): tên hiển thị và id

Id kỹ thuật giữ nguyên để đọc được bản lưu cũ (ADR 012).

| Tên trong game | Tên trước F22 | Id |
| --- | --- | --- |
| Rừng Vĩnh Dạ (khu) | Ga Tàu Mưa | `zone_rain_station` |
| Cửa Rừng | Sảnh Vé | `r1_sanh_ve` |
| Đồng Ma Trơi | Sân Ga Một | `r2_san_ga_mot` |
| Trại Cổ Mộc | Hành Lang Chờ | `r3_hanh_lang_cho` |
| Suối Rêu | Hầm Nước | `r4_ham_nuoc` |
| Đường Tán Cao | Cầu Vượt | `r5_cau_vuot` |
| Cổng Đền Nguyệt | Tiền Sảnh Soát Vé | `r6_tien_sanh_soat_ve` |
| Sân Đền Nguyệt | Sân Ga Chính | `f07_boss_arena` |
| Ma Trơi | Quạ Ô Rách | `crow` |
| Nấm Dù | Bầy Vé Lạc | `ticket_swarm` |
| Yêu Tinh Đá | Hành Khách Đợi Mãi | `passenger` |
| Thạch Vệ | Người Soát Vé Không Mặt | `ticket_inspector` |
| Trang nhật ký | Lá thư | `letter_*` |
| Trại lửa | Ghế đá | `bench_*` |
| Đảo đá trôi | Toa tàu | `train_set.json` |

| Tiếng Việt | Identifier | Ghi chú |
| --- | --- | --- |
| Sắc thái phòng | `RoomMood` / `atmosphere.json` | màu, sương, tia sáng, đom đóm, lá, nhân vật phụ của từng phòng |
| Khí quyển | `Atmosphere` (`src/scenes/atmosphere.ts`) | vẽ sương, tia sáng, đom đóm, lá theo thời gian mô phỏng |
| Lời dẫn | `StoryDirector` / `captions.json` | câu kể chuyện theo phòng và vị trí, ở lại tới khi bấm E hoặc rời xa (F39) |
| Lớp nhân vật F22 | `AdventureArt` (`src/scenes/adventure_art.ts`) | Lam, Bơ, quái, trang nhật ký, trại lửa |
| Lớp vẽ trùm F22 | `BossArt` (`src/scenes/boss_art.ts`) | Thạch Vệ, vòng rune, tinh thể, thân cây, gió |
| Hiệu ứng ngắn | `Effects` / `PulseSpec` (`src/scenes/effects.ts`) | hạt và ảnh nở–quay–tan: vệt chém, tia va chạm |
| Nén giãn | `Squash` (`src/visuals/squash.ts`) | lò xo làm Lam dẹt khi đáp, dài ra khi nhảy |

## Đường xuyên rừng (F23)

| Tiếng Việt | Identifier | Ghi chú |
| --- | --- | --- |
| Vật cản dọc đường | `TrailWorld` (`src/world/trail_world.ts`) / `trail_tuning.json` | mô phỏng thuần: đảo trôi, bệ mục, nấm nảy, hố, gai, chỗ an toàn |
| Bệ một chiều | `Solid.oneWay` | nhảy xuyên từ dưới lên, đáp được từ trên |
| Đảo trôi | `RoomTrailData.movers` | bệ qua lại giữa hai điểm, chở người đứng trên |
| Bệ mục | `RoomTrailData.crumbles` | rung, sụp rồi mọc lại sau khi bị giẫm |
| Nấm nảy | `RoomTrailData.springs` | bật Lam lên cao, trả lượt nhảy trên không |
| Bụi gai | `RoomTrailData.thorns` | mất 1 tim, về chỗ an toàn |
| Cánh Đom Đóm | `ability_firefly_wings` / `double_jump_tuning.json` | nhảy thêm một lần trên không |
| Miếu | `RoomTrailData.relics` | nơi nhận kỹ năng |
| Hạt mơ | `DreamSeeds` / `GameState.dreamSeeds` | 60 hạt (F24), 12 hạt thêm 1 tim |
| Người máy dò đường | `explore` (`tests/unit/world/trail_explorer.ts`) | dùng vật lý thật của Lam để chứng minh phòng đi được |

## Tầng tán cây (F24)

| Tiếng Việt | Identifier | Ghi chú |
| --- | --- | --- |
| Cành lớn | `Solid.bough` | bệ một chiều dài, tính như mặt đất khi đặt cổng và đèn |
| Rơi xuống tầng dưới | `RoomTrailData.softFall` | phòng nhiều tầng: rơi sâu không tính là hố nếu bên dưới có đất |
| Cửa trên cao | `to_next_high`, `to_prev_high` | nối tán cây hai phòng kề |
| Cổng Nguyệt | `RoomExitData.whenAsleep` (`to_moon`) | mở khi khu đã ngủ, một chiều về Trại Cổ Mộc |
| Dòng nhắc | `roomHint` (`src/world/room_hint.ts`) | hạt, trang và chỗ cần Bước Sương còn lại trong phòng |

## Rừng rậm (F25)

| Tiếng Việt | Identifier | Ghi chú |
| --- | --- | --- |
| Khối rậm | `Solid.thicket` | khối đặc vẽ bằng lá và rễ; không tính là mặt đất khi đặt cổng và đèn |
| Mép hở | `exposedEdges` (`src/visuals/thicket.ts`) | đoạn mép khối không bị khối khác che, chỗ mọc lá |
| Chỗ kẹt | `Reach.stuck` | chỗ đứng được mà không còn đường tới cửa ra |

## Bùa và rèn (F26)

| Tiếng Việt | Identifier | Ghi chú |
| --- | --- | --- |
| Bùa rừng (tem thư trong GDD) | `charm_*`, `GameState.charms`, `equipped` | tám bùa, tối đa bốn ô |
| Bụi mơ | `GameState.dreamDust` | tiêu khi rèn, ngã không mất |
| Rèn: Kiếm, Đèn, Áo Rêu | `forge.blade`, `forge.lamp`, `forge.cloak` | ba cấp mỗi món |
| Nâng cấp nhân vật | `Growth` (`src/growth/growth.ts`) | chỗ duy nhất đổi bùa, bụi, cấp rèn |
| Hiệu ứng bùa | `CharmEffects` | bùa có hồi chiêu hoặc có hitbox |
| Sổ tay | `JournalPanel`, `journalModel` | bảng gắn bùa và rèn |
| Lưỡi trăng | `CharmEffects.blades` | đạn của bùa Trăng Khuyết |

## Mộc Linh, nắng loang, nhạc rừng (F27–F29)

| Tiếng Việt | Identifier | Ghi chú |
| --- | --- | --- |
| Mộc Linh, Cáo Rêu | `lam`, sheet `lam_*` (F40) | hình của Lam; id người chơi không đổi |
| Bóng tán lá | `shadeColor`, `shadeBack`, `shadeFront` | hai lớp bóng loang, sau và trước nhân vật |
| Cột nắng | `shaftSpots`, `Shaft` (`src/visuals/dapple.ts`) | rọi từ khe tán xuống mặt đi |
| Lung linh | `shimmer` | nhịp tỏ mờ của cột nắng và quầng đèn |
| Bè | `MusicPartData` | một nhạc cụ trong một lớp nhạc |
| Nhạc cụ | `InstrumentData` | họa âm, độ vào, độ tắt |
| Dấu nối | `TIE` (`-2`) | ngân nốt trước thêm một ô |

## Rừng Đèn Lồng Rêu (F30–F32)

| Tiếng Việt | Identifier | Ghi chú |
| --- | --- | --- |
| Rừng Đèn Lồng Rêu | `zone_lantern_moss` | Khu 2, phòng `l1`–`l5` |
| Đèn lồng tắt | `Lantern`, `GameState.lanternsLit` | chém thì cháy; đèn đấu trường có `phase` |
| Nấm Ngáp | `yawn_cap` | ngáp ra bào tử buồn ngủ, không gây sát thương |
| Hươu Gỗ Mục | `rot_stag` | cào đất rồi húc |
| Đom Đóm Ăn Sáng | `oil_moth` | bám đèn hút dầu |
| Buồn ngủ, hút dầu | `Ailments`, `Influence` | ảnh hưởng không phải đòn đánh |
| Mẹ Rễ | `mother_root` | trùm Khu 2, thắng bằng sáu ngọn đèn (`LanternTrial`) |
| Rễ Trồi, Sóng Rễ, Răng Lược | `ticketPunchRing`, `rootWave`, `rootComb` | ba đòn của Mẹ Rễ |
| Dây Leo Đom Đóm | `ability_firefly_vine`, `vine_pull` | móc kéo tới nụ dây leo |
| Nụ dây leo | `HookData` (`RoomTrailData.hooks`) | điểm móc |
| Bộ dữ liệu khu | `ZoneBundle` (`src/zones/zone_catalog.ts`) | nhạc, trùm, parallax của một khu |
| Bùa Khu 2 | `charm_spore`, `charm_wick`, `charm_musicbox` | Áo Bào Tử, Bấc Nghìn Đèn, Hộp Nhạc Nhỏ |

## Chợ Nổi Hoàng Hôn (F33–F35)

| Tiếng Việt | Identifier | Ghi chú |
| --- | --- | --- |
| Chợ Nổi Hoàng Hôn | `zone_dusk_market` | Khu 3, phòng `k1`–`k5` |
| Mặt nước | `WaterData` (`RoomTrailData.waters`), `HazardKind` `water` | chưa có Ghe Giấy thì chìm là mất 1 tim |
| Ghe Giấy | `ability_paper_boat`, `surfing`, `surfFactor` | đứng và lướt trên nước |
| Cá Mặc Cả | `haggle_fish` | cắn lấy dầu (`oilPrice`), hết dầu mới mất tim |
| Nón Lá Bay | `leaf_hat` | nảy trong `Enemy.box` |
| Ghe Không Người | `ghost_boat` | dùng hành vi `rot_stag` trên mặt nước |
| Kình Ngư | `debt_whale` | trùm Khu 3, lặn và trồi (`Boss.depth`) |
| Trồi, Mưa Giấy, Cột Nước, Sóng Đuôi | `surfacing`, `pageRain`, `ticketPunchRing`, `rootWave` | lượt trồi và ba đòn của Kình Ngư |
| Dáng vật theo khu | `ZoneSkin` (`src/visuals/zone_skin.ts`) | ghe thay đảo trôi, lục bình thay bệ mục, hoa súng thay nấm nảy |
| Bùa Khu 3 | `charm_scale`, `charm_purse`, `charm_crane` | Vảy Mặc Cả, Túi Bụi Mơ, Hạc Giấy |

## Hồn nhân vật (F36)

| Tiếng Việt | Identifier | Ghi chú |
| --- | --- | --- |
| Động tác nối | `LamMotion` (`src/visuals/lam_motion.ts`) | xoay người `turn`, phanh `brake`, đáp đất `land`, lộn vòng `spin`; chỉ là hình |
| Biểu cảm | `LamFeeling`: `wonder`, `joy`; clip `fear`, `look` | chỉ diễn khi đứng yên |
| Lướt nước, đu dây, ngồi trại | clip `surf`, `vine`, `sit` | hình của Ghe Giấy, Dây Leo Đom Đóm, trại lửa |
| Chữ nhắc nụ hoa | `vineHintKey`, `ui.hint.swing*` | theo kỹ năng và thiết bị |

## Hốc bùa (F37)

| Tiếng Việt | Identifier | Ghi chú |
| --- | --- | --- |
| Hốc kín | `Nook`, `nookOf` (`src/visuals/nook.ts`) | đọc từ khối rậm quanh bùa: phía vách, phía cửa |
| Vách rễ | `rootPanel`, ảnh `root_wall` | phủ vách mỏng; chỉ là hình |
| Cửa sáng, đom đóm dẫn đường | `NookArt`, `guideFly` | tắt sau khi nhặt bùa |

## Chuyện mở đầu (F38)

| Tiếng Việt | Identifier | Ghi chú |
| --- | --- | --- |
| Chuyện mở đầu | `Prologue` (`src/hud/prologue.ts`, `data/story/prologue.json`) | sáu tranh trước khi vào game; `?intro=0` tắt |
| Phím bất kỳ | `AnyKey` (`src/core/input/any_key.ts`) | chỉ dùng khi đang kể chuyện |
| Thầy An | `an_walk`, `an_kneel` (`tools/art/prologue_cast.js`) | người thầy nuôi Lam, vào rừng trước một tháng |

## Gợi ý ở lại (F39)

| Tiếng Việt | Identifier | Ghi chú |
| --- | --- | --- |
| Bảng chữ ở lại | `HeldNote` (`src/world/held_note.ts`) | đoạn kết: tắt bằng E hoặc khi đi xa |
| Rời xa | `leavePx` | trong `captions.json`, `letter_tuning.json` |
| Dòng nhắc cách tắt | `ui.hint.dismiss*` | "E: đã đọc", "✋ Đã đọc" |

## Bộ hình của người chơi (F40)

| Thuật ngữ | Trong mã | Nghĩa |
| --- | --- | --- |
| Lưới uốn | `BendMesh` | một ảnh liền chia ô, đặt lại vị trí các nút mỗi khung hình để uốn mượt |
| Nổi giận | clip `rage` | dáng Thạch Vệ nứt lửa ở nửa sau trận |
| Hình rối | `Puppet` (công cụ) | hình gốc gắn khớp, uốn theo xương để dựng các khung |
