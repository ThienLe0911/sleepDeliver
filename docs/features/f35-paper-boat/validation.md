# Validation F35

| Mã | AC | Cách kiểm |
| --- | --- | --- |
| F35-TC-01 | AC1 | Vitest `tests/unit/world/dusk_market.test.ts` |
| F35-TC-02 | AC2 | Vitest cùng file |
| F35-TC-03 | AC3 | Vitest: người máy dò phòng `tests/unit/world/dusk_rooms_mouth.test.ts` và các file `dusk_rooms_*`; dòng gợi ý ở `tests/unit/world/dusk_market.test.ts` |
| F35-TC-04 | AC1 | Playwright `tests/e2e/dusk_market.test.ts`: có Ghe Giấy thì chạy qua sông không mất tim |
| F35-TC-30 | AC4 | Kiểm tay, chờ người chơi (`docs/playtest_checklist.md` §C10) |
