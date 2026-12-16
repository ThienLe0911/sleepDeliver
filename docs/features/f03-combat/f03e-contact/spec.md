# Spec F3e — Quái chặn đường và va chạm gây sát thương

- Trạng thái: **Đã duyệt** (người dùng: "sửa chặn đi xuyên nhé. va chạm quái cũng sẽ mất máu").
- GDD: §Chiến đấu; mở rộng F4a (quái). Không thêm quái hay cơ chế mới ngoài hai yêu cầu của người dùng.

## Yêu cầu

- **FR1. Quái chặn Lam.** Quái ở trạng thái `restless` là vật cản cứng theo phương ngang đối với Lam: sau mỗi tick, nếu thân Lam chồng lên thân quái thì Lam bị đẩy ra phía có độ chồng nhỏ hơn, đến sát mép (không chồng). Lam bị đẩy qua `SolidWorld.moveX` nên không xuyên tường; nếu tường chặn phần còn lại thì quái bị đẩy ngược lại phần đó. Quái `asleep`, `dozing`, `gone` và hình nộm không chặn.
- **FR2. Va chạm gây sát thương.** Quái `restless`, không choáng, có `contactDamage > 0` thì thân của nó là hitbox sát thương lên Lam (phe quái, không parry được). Sát thương, đẩy lùi, hit-stop, rung lấy từ `data/enemies/<id>.json` (`contactDamage`, `contactKnockbackPxS`, `contactHitStopS`, `contactShakeStrength`). Khi quái đang ra đòn riêng (`attackHitbox`) thì hitbox đòn thay thế hitbox va chạm. Thời gian bất khả xâm phạm sau khi trúng (`invulnerableAfterHitS`) chống trừ máu liên tục; Đêm Nhẹ vẫn nhân hệ số.
- **FR3. Thứ tự.** Trong một tick: Lam và quái bước → phân xử đòn (thấy chồng thân thì tính va chạm) → tách Lam khỏi quái. Nhờ vậy Lam đi vào quái là bị trừ máu rồi bị đẩy ra; đứng sát nhưng không chồng thì không bị trừ.

## Dữ liệu

| Quái | contactDamage | contactKnockbackPxS | contactHitStopS | contactShakeStrength |
| --- | --- | --- | --- | --- |
| idle_test | 0 | 0 | 0 | 0 |
| crow | 1 | 250 | 0.05 | 3 |
| ticket_swarm | 0 | 0 | 0 | 0 |
| passenger | 1 | 250 | 0.05 | 3 |

## Quyết định

- **Q1.** Chỉ chặn theo phương ngang; Lam nhảy chồng lên quái từ trên xuống vẫn bị đẩy sang bên (chưa có đứng lên đầu quái).
- **Q2.** Hình nộm tập không chặn (giữ nguyên các ca F3 đứng sát hình nộm).
- **Q3.** Quái đang `asleep` (khu đã yên) hiền: không chặn, không gây sát thương.

- **Q4. Bầy Vé Lạc không có sát thương va chạm.** Bầy bay áp sát Lam đến đúng mép thân (khoảng cách ≈ tổng nửa thân) rồi báo hiệu và cắt (`pulse`). Nếu thêm va chạm thì chỉ cần chạm mép là mất máu, làm mất báo hiệu và parry của `pulse`. Sát thương của bầy vẫn chỉ đến từ đợt cắt; bầy vẫn chặn Lam đi xuyên.
- **Q5. Đợt cắt của bầy vươn thêm.** Vì thân bầy chặn Lam nên hai thân chỉ chạm mép, hitbox `pulse` (đúng thân) không còn chồng lên Lam. Thêm param `pulseReachPx` (30) vươn hitbox thêm mỗi bên.

## AC

- **AC1.** Lam đi vào quái `restless` từ trái hoặc phải dừng sát mép, không bao giờ chồng sau tick.
- **AC2.** Lam chồng lên quái `restless` có `contactDamage` thì mất máu `contactDamage`; trong thời gian bất khả xâm phạm không mất thêm.
- **AC3.** Quái `asleep`/`dozing`/`gone`/choáng, hoặc `contactDamage = 0`: không gây sát thương; `asleep`/`dozing`/`gone` không chặn.
- **AC4.** Sát tường: Lam không vào tường, quái bị đẩy lùi phần còn lại.
- **AC5.** Toàn bộ test cũ vẫn xanh.
