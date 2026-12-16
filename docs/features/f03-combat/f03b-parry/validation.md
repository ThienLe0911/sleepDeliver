# Validation F3b — Parry

| Mã | AC | Kịch bản | Kỳ vọng | Loại | Task |
| --- | --- | --- | --- | --- | --- |
| F3B-TC-01 | AC6 | Nạp `combat_tuning.json` | Có `guard` và `dummy.staggerS` hợp lệ; thiếu hoặc `parryHitStopS` > MAX bị từ chối kèm tên trường | Tự động | T1 |
| F3B-TC-02 | AC1 | Đứng đất, bấm K | Vào `guard`; giữ K ở lại; thả K thoát về `idle`; trên không bấm K không vào | Tự động | T2 |
| F3B-TC-03 | AC1 | Thoát guard rồi bấm lại trước/sau `guardCooldownS` | Trước: không vào; sau: vào được | Tự động | T2 |
| F3B-TC-04 | AC1 | Giữ guard sau cửa sổ rồi thả/bấm lại | Cửa sổ chỉ mở lúc vào state | Tự động | T2 |
| F3B-TC-05 | AC2 | Đòn trúng ở tick cuối của cửa sổ, từ phía trước | `parried`, không mất máu, vào `parry_success`, bất khả xâm phạm `parrySuccessS` | Tự động | T2 |
| F3B-TC-06 | AC3 | Đòn trúng ngay sau cửa sổ | `blocked`: mất theo `guardDamageFactor`, không vào `hurt`, bất khả xâm phạm `guardInvulnerableS`, bị đẩy lùi `guardKnockbackPxS` | Tự động | T2 |
| F3B-TC-07 | AC3 | Đòn `parryable: false` trong cửa sổ | `blocked`, không `parried` | Tự động | T2 |
| F3B-TC-08 | AC4 | Đòn từ phía sau khi guard | `hurt` như F3a | Tự động | T2 |
| F3B-TC-09 | AC2 | Hết `parrySuccessS` | Về `idle`/`fall`; bấm đánh trong lúc parry_success được lưu buffer và vào đòn 1 khi thoát | Tự động | T2 |
| F3B-TC-10 | AC5 | `stagger` giữa báo hiệu, giữa đòn, và khi chờ | Hủy báo hiệu và hitbox; không ra đòn trong `staggerS`; sau đó chu kỳ bắt đầu lại; vẫn nhận đòn | Tự động | T3 |
| F3B-TC-11 | AC2/AC7 | `CombatWorld`: hình nộm đánh khi Lam guard đúng lúc | Máu Lam giữ nguyên, hình nộm choáng, `onParried` gọi một lần, hit-stop `parryHitStopS`, rung `parryShakeStrength` | Tự động | T3 |
| F3B-TC-12 | AC7 | `CombatWorld`: guard trễ | Mất máu theo hệ số, `onParried` không gọi, không choáng | Tự động | T3 |
| F3B-TC-13 | AC6 | Đếm nút cảm ứng | 5 nút gồm ⛨ (action `guard`) | Tự động | T4 |
| F3B-TC-14 | AC7 | Playwright `?room=plain`: Lam đối mặt hình nộm có đòn, giữ K đúng lúc | Không mất máu, `parrySucceeded` phát, hình nộm choáng; F0W–F3a vẫn xanh | Tự động | T4 |
| F3B-TC-30 | US1–US3 | **Kiểm tay** (iPhone 17.5, nút ⛨; máy tính K): đứng trước hình nộm đánh, thử parry sớm, đúng, trễ | Cửa sổ 0,15 s dễ hay khó; hit-stop/rung parry đã "đã" chưa; đỡ trễ có đáng không | Kiểm tay | T4 |
