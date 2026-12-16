# Validation F3c — Đèn lồng, HUD, Đêm Nhẹ

| Mã | AC | Kịch bản | Kỳ vọng | Loại | Task |
| --- | --- | --- | --- | --- | --- |
| F3C-TC-01 | AC1 | `spend` đủ / thiếu; `gain` vượt; `restoreFull` | Đúng như spec; thiếu thì không đổi | Tự động | T1 |
| F3C-TC-02 | FR3 | Nạp data thật; sai trường | Hợp lệ; trường sai báo tên trường | Tự động | T1 |
| F3C-TC-03 | AC2 | Bấm L đủ dầu đứng đất | Vào `lantern_cast`, trừ `castCost`, đứng yên, đúng startup/active/recovery rồi về `idle` | Tự động | T2 |
| F3C-TC-04 | AC2 | Thiếu dầu; đang trên không; đang cast bấm L lần nữa | Không vào / không cast chồng; dầu không đổi | Tự động | T2 |
| F3C-TC-05 | AC2 | Hitbox tia sáng | Chỉ sống trong active, phía trước đúng `reachPx`, `parryable` và `grantsOil` đều `false` | Tự động | T2 |
| F3C-TC-06 | AC6 | Hết máu rồi hồi sinh | Dầu về đầy cùng máu | Tự động | T2 |
| F3C-TC-07 | AC3 | `CombatWorld`: đòn ô giấy trúng hình nộm | Dầu +`oilGainPerHit`, kẹp ở max | Tự động | T3 |
| F3C-TC-08 | AC3 | Đòn đèn lồng trúng; đánh hình nộm đã nằm; Lam bị đánh | Dầu không tăng | Tự động | T3 |
| F3C-TC-09 | AC2/AC7 | `CombatWorld`: cast trúng hình nộm trong tầm, và hình nộm ngoài tầm | Trong tầm mất `damage`, ngoài tầm không, một lần mỗi lần cast | Tự động | T3 |
| F3C-TC-10 | AC4 | `damageTakenFactor` = 0,5 với đòn 2 sát thương; đòn 1 sát thương | Mất 1; mất 1 | Tự động | T3 |
| F3C-TC-11 | AC5 | `hudModel` với máu/dầu khác nhau | Ô đầy/rỗng và tỉ lệ dầu đúng; kẹp trong [0,1] | Tự động | T4 |
| F3C-TC-12 | AC4/AC6 | Đếm nút cảm ứng; `?gentle=1` | 6 nút; hệ số 0,5 | Tự động | T5 |
| F3C-TC-13 | AC7 | Playwright `?room=plain`: bấm J gần hình nộm rồi L | Dầu tăng sau J; giảm đúng `castCost` sau L; hình nộm mất máu; F0W–F3b vẫn xanh; build dưới 3 MB | Tự động | T5 |
| F3C-TC-30 | US1–US3 | **Kiểm tay** trên iPhone 17.5 (nút ❂) và máy tính (L): đánh nạp dầu, tung chiêu; bật Đêm Nhẹ (`?gentle=1`) rồi để hình nộm đánh; nhìn HUD | Chiêu đèn có "đã" và có đáng tốn dầu không; HUD đủ rõ trên màn nhỏ; Đêm Nhẹ có đủ nhẹ không; số dầu cần chỉnh | Kiểm tay | T5 |
