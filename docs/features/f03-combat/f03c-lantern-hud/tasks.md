# Tasks F3c — Đèn lồng, HUD, Đêm Nhẹ

- Trạng thái: **Đã duyệt** (Claude, theo ủy quyền). Quy trình: viết test → đỏ → code → xanh → lint → chạy lại toàn bộ test.
- Blast radius: `src/data_types/combat_tuning.ts`, `data/combat/combat_tuning.json`, `src/combat/{attack_info,combat_world}.ts` + `lamp_oil.ts` mới, `src/player/{player.ts,states/*}`, `src/ui/hud_model.ts` + `src/scenes/hud_scene.ts` mới, `src/scenes/main_scene.ts`, `src/main.ts` (đăng ký scene), `src/core/input/touch_controls.ts`, `index.html`, `tests/unit/player/fixtures.ts`, `tests/e2e/touch.test.ts`. Test F0W–F3b phải vẫn xanh.

## T1. `LampOil`, tuning `lantern`, `grantsOil` (AC1, AC3 một phần) ✅
## T2. State `lantern_cast` (AC2, AC6 hồi sinh) ✅
## T3. `CombatWorld`: nạp dầu, Đêm Nhẹ (AC3, AC4, AC7 phần mô phỏng) ✅
## T4. `hud_model` + `HudScene` (AC5) ✅
## T5. `MainScene`, nút ❂, e2e, glossary, kiểm tay (AC4, AC6, AC7) ✅ (trừ kiểm tay F3C-TC-30)
