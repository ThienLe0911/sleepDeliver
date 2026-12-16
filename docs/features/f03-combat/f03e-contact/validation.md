# Validation F3e

| Mã | AC | Ca | Kỳ vọng | Loại | Task |
| --- | --- | --- | --- | --- | --- |
| F3E-TC-01 | AC2,AC3 | `Enemy.hitbox` | Restless + contactDamage>0 → hitbox = thân; asleep/dozing/choáng/damage 0 → null; có `attackHitbox` thì ưu tiên | Tự động | T2 |
| F3E-TC-02 | AC1 | Lam đi phải/trái vào quái trong `CombatWorld` | Dừng sát mép, không chồng ở mọi tick | Tự động | T3 |
| F3E-TC-03 | AC2 | Lam đi vào quái | Mất đúng `contactDamage`; không mất thêm trong bất khả xâm phạm | Tự động | T3 |
| F3E-TC-04 | AC3 | Quái `asleep` | Lam đi xuyên, không mất máu | Tự động | T3 |
| F3E-TC-05 | AC4 | Quái giữa Lam và tường | Lam không vào tường; quái bị đẩy | Tự động | T3 |
| F3E-TC-06 | AC1,AC2 | Dữ liệu thật | Mỗi quái trong `data/enemies` đọc và hợp lệ; trường contact ≥ 0 | Tự động | T1 |
| F3E-TC-10 | AC1,AC2 | Chơi thật: quái bị cản | e2e: Lam chạy vào `idle`/`passenger` thì không xuyên, mất máu | Tự động | T4 |
| F3E-TC-30 | — | Chạm quái cảm giác thế nào | Cản đúng chỗ, bị hất lùi rõ, không kẹt | Kiểm tay | T4 |
