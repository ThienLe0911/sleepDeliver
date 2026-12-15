class_name PlayerTuning
extends Resource
## Thông số cảm giác di chuyển của Lam (ADR 006). Bản thể: data/player/player_tuning.tres.
## Trọng lực và vận tốc nhảy suy ra từ chiều cao và thời gian lên tới đỉnh, không lưu riêng.

@export_group("Chạy")
@export var run_speed_px_s: float = 0.0
@export var ground_accel_time_s: float = 0.0
@export var ground_decel_time_s: float = 0.0
## Hệ số nhân gia tốc ngang khi trên không, trong (0, 1].
@export var air_control_factor: float = 0.0

@export_group("Nhảy")
@export var jump_apex_height_px: float = 0.0
@export var jump_time_to_apex_s: float = 0.0
## Hệ số nhân vận tốc dọc khi nhả phím sớm, trong (0, 1).
@export var jump_cut_factor: float = 0.0
## Phải giữ ít nhất chừng này trước khi nhả phím có tác dụng cắt.
@export var jump_min_hold_s: float = 0.0

@export_group("Rơi")
@export var fall_gravity_multiplier: float = 0.0
@export var max_fall_speed_px_s: float = 0.0

@export_group("Độ tha thứ")
@export var coyote_time_s: float = 0.0
@export var jump_buffer_s: float = 0.0


## Trọng lực khi đi lên (px/s²): g = 2h/t².
func gravity_px_s2() -> float:
	return 2.0 * jump_apex_height_px / (jump_time_to_apex_s * jump_time_to_apex_s)


## Vận tốc nhảy ban đầu (px/s, độ lớn): v0 = 2h/t.
func jump_speed_px_s() -> float:
	return 2.0 * jump_apex_height_px / jump_time_to_apex_s


## Trả danh sách lỗi (rỗng nếu hợp lệ). Mỗi lỗi nêu tên trường (BR6).
func validate() -> PackedStringArray:
	var errors: PackedStringArray = []
	var must_be_positive: Dictionary = {
		"run_speed_px_s": run_speed_px_s,
		"ground_accel_time_s": ground_accel_time_s,
		"ground_decel_time_s": ground_decel_time_s,
		"jump_apex_height_px": jump_apex_height_px,
		"jump_time_to_apex_s": jump_time_to_apex_s,
		"jump_min_hold_s": jump_min_hold_s,
		"fall_gravity_multiplier": fall_gravity_multiplier,
		"max_fall_speed_px_s": max_fall_speed_px_s,
		"coyote_time_s": coyote_time_s,
		"jump_buffer_s": jump_buffer_s,
	}
	for field: String in must_be_positive:
		if float(must_be_positive[field]) <= 0.0:
			errors.append("%s phải > 0 (hiện %s)" % [field, must_be_positive[field]])
	if jump_cut_factor <= 0.0 or jump_cut_factor >= 1.0:
		errors.append("jump_cut_factor phải trong (0, 1) (hiện %s)" % jump_cut_factor)
	if air_control_factor <= 0.0 or air_control_factor > 1.0:
		errors.append("air_control_factor phải trong (0, 1] (hiện %s)" % air_control_factor)
	if jump_time_to_apex_s > 0.0 and jump_min_hold_s >= jump_time_to_apex_s:
		errors.append("jump_min_hold_s phải < jump_time_to_apex_s")
	return errors
