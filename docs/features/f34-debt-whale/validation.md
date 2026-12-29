# Validation F34

| Mã | AC | Cách kiểm |
| --- | --- | --- |
| F34-TC-01 | AC1 | Vitest `tests/unit/bosses/debt_whale.test.ts` |
| F34-TC-02 | AC2 | Vitest cùng file: 45 giây liền, chỗ trồi không lặp, báo hơn 1 giây, chỗ nào cũng có ghe hoặc bè |
| F34-TC-03 | AC3 | Vitest cùng file: đo giờ báo của mọi đòn trong 45 giây |
| F34-TC-04 | AC4 | Vitest cùng file |
| F34-TC-05 | AC5 | Vitest cùng file; Playwright `tests/e2e/dusk_market.test.ts` |
| F34-TC-30 | AC6 | Kiểm tay, chờ người chơi (`docs/playtest_checklist.md` §C10) |
