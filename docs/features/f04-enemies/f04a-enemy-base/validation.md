# Validation F4a — Nền quái

| Mã | AC | Kịch bản | Kỳ vọng | Loại | Task |
| --- | --- | --- | --- | --- | --- |
| F4A-TC-01 | AC1 | Nạp `idle_test.json` (dữ liệu thật); sai từng trường | Hợp lệ; sai trường báo tên trường | Tự động | T1 |
| F4A-TC-02 | AC2 | `takeHit` quái `restless` | Mất máu, nháy `flashS`, có giật lùi; hurtbox đúng thân | Tự động | T2 |
| F4A-TC-03 | AC2 | `stagger()` khi hành vi đang đặt hitbox | Hitbox bị hủy; trong `staggerS` hành vi không chạy | Tự động | T2 |
| F4A-TC-04 | AC3 | Hết máu | `dozing`: không hurtbox/hitbox, `dozingProgress` 0→1 trong `dozingS`, rồi `gone`; `gone` không nhận đòn | Tự động | T2 |
| F4A-TC-05 | AC4 | `setMode('asleep')` với quái sống / đang `dozing` / `gone` | Vào `asleep`: không hurtbox/hitbox; đi lại trong `wanderRangePx` quanh gốc, đúng tốc độ | Tự động | T3 |
| F4A-TC-06 | AC4 | `setMode('restless')` từ `asleep` | Về `restless`, đầy máu | Tự động | T3 |
| F4A-TC-07 | AC5 | `reset()` sau khi bị đánh/gone/đã di chuyển | Đầy máu, về điểm gốc, `restless`; đang `asleep` thì giữ `asleep` | Tự động | T3 |
| F4A-TC-08 | AC6 | Lam vào/ra `detectRadiusPx`; quái ngủ thiếp; đã ngủ | `onAggroChanged` đúng một lần mỗi lần đổi; hết máu ⇒ `false` | Tự động | T3 |
| F4A-TC-09 | AC7 | `CombatWorld` với quái: đòn Lam trúng | Mất máu quái, nạp dầu, hit-stop | Tự động | T4 |
| F4A-TC-10 | AC7 | Quái có hitbox chạm Lam; Lam guard đúng lúc | Lam bị đánh/đỡ; parry thì quái choáng, `onParried` gọi | Tự động | T4 |
| F4A-TC-11 | AC5 | Lam chết rồi hồi sinh | Mọi quái và hình nộm được reset | Tự động | T4 |
| F4A-TC-12 | AC7 | Nạp hai phòng thử; phòng cũ không có `enemies` | Hợp lệ, `enemies` mặc định rỗng; sai kiểu bị từ chối kèm đường dẫn; kind lạ bị từ chối khi tạo (`createEnemy`) | Tự động | T5 |
| F4A-TC-13 | AC7 | Playwright `?room=plain&zone=asleep` | Quái ở `asleep`; không mất máu khi đứng cạnh | Tự động | T5 |
| F4A-TC-14 | AC3 | Playwright: đánh bại quái ở phòng thử | Quái vào `dozing` rồi `gone` | Tự động | T5 |
| F4A-TC-30 | US1–US3 | **Kiểm tay**: xem quái ngủ thiếp tan thành đốm sáng; `?zone=asleep` | Cảm giác "giải thoát", đốm sáng có đẹp không | Kiểm tay | T5 |
