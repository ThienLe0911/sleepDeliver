# Validation F3d

| Mã | AC | Ca | Kỳ vọng | Loại | Task |
| --- | --- | --- | --- | --- | --- |
| F3D-TC-01 | AC1 | `KnockbackSlide` đẩy 30 px trong 0,12 s | Tổng dx = quãng; không vượt; giảm dần | Tự động | T1 |
| F3D-TC-02 | AC1 | Quái nhận đòn 3 hướng phải/trái | `body.x` dịch đúng quãng và hướng | Tự động | T2 |
| F3D-TC-03 | AC1 | Hình nộm nhận đòn | Như trên | Tự động | T2 |
| F3D-TC-04 | AC2 | Quái ngủ thiếp/`asleep`/`down` nhận đòn; reset giữa đẩy | Không dịch / về home | Tự động | T2 |
| F3D-TC-05 | AC3 | Lam đánh 3 đòn sát hình nộm | Lao dừng khi trúng; đòn sau lao lại | Tự động | T3 |
| F3D-TC-06 | AC3 | Combo thật trên hình nộm trong `CombatWorld` | Khoảng cách Lam–hình nộm không giảm thêm sau khi trúng | Tự động | T3 |
| F3D-TC-30 | — | Đánh combo vào hình nộm và quái | Quái bị đẩy, Lam không chui vào thân, đòn có lực | Kiểm tay | T4 |
