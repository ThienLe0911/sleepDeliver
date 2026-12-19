# Tasks F12

- Trạng thái: **Đã duyệt** (Claude, theo ủy quyền của người dùng 2026-12-19). Test đỏ → code → xanh → lint → chạy lại toàn bộ.
- Blast radius: file mới `data/audio/sfx_bank.json`, `src/data_types/sfx_bank.ts`, `src/audio/sfx_player.ts`, `tests/unit/audio/sfx.test.ts`, `tests/e2e/sfx.test.ts`; sửa `src/audio/audio_backend.ts` (+`playCue`, `FakeBackend`), `src/audio/web_audio_backend.ts` (+bus SFX), `src/player/player.ts` (+`onCue`), `src/player/states/{attack,lantern_cast}.ts`, `src/enemies/enemy.ts` (+`onSlept`), `src/combat/combat_world.ts` (+`onTargetHit`), `src/scenes/main_scene.ts`, `docs/glossary.md`, backlog. Grep trước: mọi `implements AudioBackend`, `BackendCall`, `new WebAudioBackend`. Không thêm sự kiện EventBus (ADR 009).

## T1. `SfxBank` dữ liệu + loader ✅
`sfx_bank.json` 12 cue, `validateSfxBank`, `loadSfxBank`. Test F12-TC-01, TC-02.

## T2. `SfxPlayer` + `AudioBackend.playCue` ✅
Chặn `minIntervalS`/`maxVoices`, gain × sfxVolume; `FakeBackend` ghi `sfx`. Test F12-TC-03, 04, 05, 08.

## T3. Bus SFX trong `WebAudioBackend` ✅
`GainNode` riêng nối thẳng destination; oscillator hoặc nhiễu qua bandpass; bỏ qua khi `AudioContext` chưa `running` (FR8); dọn node khi hết cue.

## T4. Điểm phát tiếng ✅
`Player.onCue` (swing, lanternSkill, lamHurt), `Enemy.onSlept`, `CombatWorld.onTargetHit`; `MainScene` nối EventBus (parry, thư, ghế, boss, chết), Bơ phát sáng, `uiConfirm`, thanh âm lượng. Test F12-TC-06, 06b.

## T5. e2e và docs ✅
e2e F12-TC-10 (vung đòn phát cue trên backend thật); glossary; validation.md. Kiểm tay F12-TC-30 chờ người chơi.
