extends PlayerState
## Đang đi lên sau cú nhảy. Nhả phím sớm thì cắt độ cao một lần (`jump_cut`).

var _held_s: float = 0.0
var _cut_done: bool = false


## Vận tốc ban đầu đã được `try_start_jump` đặt trong cùng tick bấm; ở đây chỉ khởi tạo bộ đếm.
func enter(_previous: StringName, _data: Dictionary) -> void:
	_held_s = 0.0
	_cut_done = false


func physics_update(delta: float) -> void:
	_held_s += delta
	if (
		not _cut_done
		and player.velocity.y < 0.0
		and not Input.is_action_pressed(&"jump")
		and _held_s >= player.tuning.jump_min_hold_s
	):
		player.velocity.y *= player.tuning.jump_cut_factor
		_cut_done = true
	move_step(delta)
	if player.is_on_ceiling() or player.velocity.y >= 0.0:
		machine.transition_to(&"fall")
