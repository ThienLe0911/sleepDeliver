# Validation F4c — Bầy Vé Lạc

| Mã | AC | Kịch bản | Kỳ vọng | Loại | Task |
| --- | --- | --- | --- | --- | --- |
| F4C-TC-01 | AC1 | Nạp JSON thật; sai/thiếu param | Hợp lệ; lỗi nêu tên param | Tự động | T1 |
| F4C-TC-02 | AC2 | `ticketOffsets` | Đúng số điểm, cách đều trên vòng bán kính, xoay theo góc | Tự động | T1 |
| F4C-TC-03 | AC2/AC3 | Lam xa / gần / ngoài leash | Xoáy luôn tăng; trôi về Lam đúng tốc độ khi trong tầm; về lượn quanh gốc khi ngoài; không rời gốc quá `leashPx` | Tự động | T2 |
| F4C-TC-04 | AC4 | Lam trong `biteRangePx` | `warn` đúng `pulseWarnS`, không hitbox, `tightness` > 1; `pulse` đúng `pulseActiveS` có hitbox một `swingId`; đợt kế cách `pulseIntervalS` | Tự động | T2 |
| F4C-TC-05 | AC5 | Choáng giữa `warn` / `pulse` | Hủy, đứng yên `staggerS`, cooldown đặt lại | Tự động | T2 |
| F4C-TC-06 | AC6 | Hết máu; `setMode('asleep')` | Ngủ thiếp / hiền, không hitbox | Tự động | T2 |
| F4C-TC-07 | AC7/BR2 | `CombatWorld` + dữ liệu thật: Lam đứng yên cạnh bầy | Mỗi đợt cắt trừ 1 máu; `pulseIntervalS` > `invulnerableAfterHitS`; guard đúng lúc ⇒ parry | Tự động | T3 |
| F4C-TC-08 | AC7 | Phòng thử | Có `swarm_1` tạo được | Tự động | T3 |
| F4C-TC-09 | AC7 | Playwright: đứng gần bầy | Bầy vào `pulse` và Lam mất máu | Tự động | T4 |
| F4C-TC-30 | US1–US2 | **Kiểm tay**: né, parry, chém bầy vé | Xoáy chặt có báo hiệu đủ không; nhịp cắt có quá dày; chém xua có đã không | Kiểm tay | T4 |
