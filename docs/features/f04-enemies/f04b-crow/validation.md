# Validation F4b — Quạ Ô Rách

| Mã | AC | Kịch bản | Kỳ vọng | Loại | Task |
| --- | --- | --- | --- | --- | --- |
| F4B-TC-01 | AC1 | Nạp `crow.json`; sai/thiếu từng param | Hợp lệ; lỗi nêu tên param | Tự động | T1 |
| F4B-TC-02 | AC3 | `Flock`: hai quạ xin token | Chỉ một được; trả rồi quạ kia được; `join` trả thứ tự 0,1,2 | Tự động | T1 |
| F4B-TC-03 | AC2 | Lượn 10 s | Vị trí trong elip quanh gốc; pha các con lệch nhau; không hitbox | Tự động | T2 |
| F4B-TC-04 | AC4 | Lam trong/ngoài `diveRangePx`; sau cooldown | Chỉ báo hiệu khi trong tầm và hết cooldown; báo hiệu đúng `telegraphS`, không hitbox | Tự động | T2 |
| F4B-TC-05 | AC5 | Lao tới Lam đứng yên | Hitbox = thân; hướng đúng (đường chéo xuống phía Lam); tốc độ đúng; không xuống dưới sàn chốt; một `swingId` mỗi lần lao | Tự động | T2 |
| F4B-TC-06 | AC6 | Kết thúc lao | `retreat`: không hitbox, về quỹ đạo, trả token, chờ cooldown | Tự động | T2 |
| F4B-TC-07 | AC3 | Đàn 3 quạ cùng thấy Lam | Không lúc nào có hai quạ lao/báo hiệu cùng lúc | Tự động | T2 |
| F4B-TC-08 | AC7 | `stagger` giữa báo hiệu / giữa lao; quạ bị hạ khi đang giữ token | Hủy lao, trả token, về `retreat` sau choáng; hạ ⇒ trả token | Tự động | T2 |
| F4B-TC-09 | AC7 | `CombatWorld`: cú lao trúng Lam; Lam guard đúng lúc | Mất máu / parry, quạ choáng | Tự động | T3 |
| F4B-TC-10 | AC7 | Nạp phòng thử | Có đàn `crows_1` 3 quạ, kind `crow` tạo được | Tự động | T3 |
| F4B-TC-11 | AC7 | Playwright: Lam đứng dưới đàn | Có quạ vào `dive` và Lam mất máu hoặc parry thành công | Tự động | T4 |
| F4B-TC-30 | US1–US2 | **Kiểm tay**: né, parry, chém quạ | Báo hiệu đủ rõ; cú lao né được; quạ có "hung" nhưng công bằng không | Kiểm tay | T4 |
