# Validation F4d — Hành Khách Đợi Mãi

| Mã | AC | Kịch bản | Kỳ vọng | Loại | Task |
| --- | --- | --- | --- | --- | --- |
| F4D-TC-01 | AC1 | Nạp JSON thật; sai/thiếu param | Hợp lệ; lỗi nêu tên param | Tự động | T1 |
| F4D-TC-02 | AC2 | `isWatched` trước/sau/ngang Lam, hai hướng mặt | Đúng quy ước; dx = 0 là không bị nhìn | Tự động | T1 |
| F4D-TC-03 | AC2 | Lam nhìn nó trong lúc nó ở `still` / `creep` | Không tiến, không hitbox | Tự động | T2 |
| F4D-TC-04 | AC3 | Lam quay lưng | Chờ `unwatchedDelayS` rồi tiến đúng `creepSpeedPxS`; không qua Lam; không vượt leash/detect | Tự động | T2 |
| F4D-TC-05 | AC4 | Lam quay lưng trong tầm | `warn` đúng `strikeWarnS` không hitbox → `strike` đúng `strikeActiveS` có hitbox một `swingId` phía trước → `recover` → `still` | Tự động | T2 |
| F4D-TC-06 | AC2/AC4 | Lam quay lại nhìn giữa `warn`; giữa `strike` | `warn` bị hủy về `still`; `strike` vẫn hoàn tất | Tự động | T2 |
| F4D-TC-07 | AC5/AC6 | Choáng giữa `warn`/`strike`; hết máu; `asleep` | Hủy, đứng yên `staggerS`; ngủ thiếp; hiền | Tự động | T2 |
| F4D-TC-08 | AC7 | `CombatWorld`: Lam quay lưng gần nó; Lam nhìn nó | Lam bị đánh (mất 2 máu) / không bao giờ bị đánh | Tự động | T3 |
| F4D-TC-09 | AC7 | Phòng thử | Có `passenger_1` tạo được | Tự động | T3 |
| F4D-TC-10 | AC7 | Playwright: Lam quay lưng cạnh hành khách; rồi quay mặt | Nó tiến và đánh trúng; khi nhìn thì nó đứng yên | Tự động | T4 |
| F4D-TC-30 | US1–US2 | **Kiểm tay**: quay lưng/quay mặt, parry | Quy tắc "nhìn thì đứng yên" có dễ hiểu; báo hiệu đủ; 2 sát thương có tàn nhẫn không | Kiểm tay | T4 |
