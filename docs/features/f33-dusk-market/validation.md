# Validation F33

| Mã | AC | Cách kiểm |
| --- | --- | --- |
| F33-TC-01 | AC1 | Vitest `tests/unit/world/dusk_market.test.ts`; cửa hai chiều ở `tests/unit/world/world_map.test.ts` |
| F33-TC-02 | AC2 | Vitest: người máy dò năm phòng, `tests/unit/world/dusk_rooms_mouth.test.ts` và bốn file `dusk_rooms_*` cùng thư mục |
| F33-TC-03 | AC3 | Vitest `tests/unit/world/dusk_market.test.ts` |
| F33-TC-04 | AC4 | Vitest `tests/unit/enemies/dusk_enemies.test.ts` |
| F33-TC-05 | AC5 | Vitest cùng file; Playwright `tests/e2e/dusk_market.test.ts` (đủ đèn thì có Túi Bụi Mơ) |
| F33-TC-06 | AC6 | Vitest `tests/unit/world/dusk_market.test.ts` (nửa cung); Playwright `tests/e2e/boot.test.ts` (dung lượng từng khu) |
| F33-TC-07 | AC1, AC6 | Playwright `tests/e2e/dusk_market.test.ts`: đi từ Lòng Mẹ Rễ sang Cửa Sông, nhạc đổi |
| F33-TC-30 | AC7 | Kiểm tay, chờ người chơi (`docs/playtest_checklist.md` §C10) |

Lỗi tìm thấy khi kiểm: Cá Mặc Cả nhắm để đỉnh vòng cung đi qua Lam nên luôn bay vọt qua đầu, không bao giờ cắn được ai đứng yên; nay nhắm lúc rơi xuống (`biteAt`).
