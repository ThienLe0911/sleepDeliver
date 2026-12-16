# Tasks F3b — Parry

- Trạng thái: **Đã duyệt** (Claude, theo ủy quyền). Quy trình: viết test → đỏ → code → xanh → lint → chạy lại toàn bộ test.
- Blast radius: `src/data_types/combat_tuning.ts`, `data/combat/combat_tuning.json`, `src/combat/{attack_info,combat_world,training_dummy}.ts`, `src/player/{player.ts,states/*}`, `src/scenes/main_scene.ts`, `src/core/input/touch_controls.ts`, `index.html` (nút), `tests/unit/player/fixtures.ts`, `tests/e2e/touch.test.ts` (đếm nút). Test F0W–F3a phải vẫn xanh.

## T1. Tuning `guard` + `AttackInfo.parryable` (AC6) ✅
Thêm `guard` và `dummy.staggerS` vào `CombatTuning`, JSON, validator, fixtures; `parryable` vào `AttackInfo`.

## T2. State `guard`, `parry_success`, `Player.resolveHit` (AC1–AC4) ✅
Test cửa sổ, cooldown, trước/sau lưng, chặn, parry, bất khả xâm phạm.

## T3. `TrainingDummy.stagger` + `CombatWorld` (AC5, AC2, AC7 phần mô phỏng) ✅
`onParried`, hit-stop/rung parry.

## T4. `MainScene`, nút ⛨, e2e, glossary, kiểm tay (AC6, AC7)
