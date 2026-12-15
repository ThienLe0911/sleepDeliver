class_name PlayerState
extends State
## Lớp cơ sở cho state của Lam. Gom phần chung: trọng lực, chuyển động ngang, một bước vật lý.

var player: Player:
	get:
		return machine.get_parent() as Player


## Trọng lực: nhân `fall_gravity_multiplier` khi đi xuống; chặn vận tốc rơi tối đa.
func apply_gravity(delta: float) -> void:
	var gravity: float = player.tuning.gravity_px_s2()
	if player.velocity.y > 0.0:
		gravity *= player.tuning.fall_gravity_multiplier
	player.velocity.y = minf(player.velocity.y + gravity * delta, player.tuning.max_fall_speed_px_s)


## Vận tốc ngang tiến tuyến tính tới `axis * run_speed`. Giữ hướng thì dùng thời gian tăng tốc,
## thả thì dùng thời gian giảm tốc; trên không nhân `air_control_factor`.
func apply_horizontal(delta: float) -> void:
	var tuning: PlayerTuning = player.tuning
	var axis: float = player.move_axis()
	var time_s: float = tuning.ground_accel_time_s if axis != 0.0 else tuning.ground_decel_time_s
	var rate: float = tuning.run_speed_px_s / time_s
	if not player.is_on_floor():
		rate *= tuning.air_control_factor
	player.velocity.x = move_toward(player.velocity.x, axis * tuning.run_speed_px_s, rate * delta)


## Một bước: chuyển động ngang, trọng lực, rồi di chuyển.
func move_step(delta: float) -> void:
	apply_horizontal(delta)
	apply_gravity(delta)
	player.move_and_slide()


## State khi đang đứng trên đất: `run` nếu còn giữ hướng hoặc còn vận tốc ngang, ngược lại `idle`.
func grounded_state() -> StringName:
	if player.move_axis() != 0.0 or player.velocity.x != 0.0:
		return &"run"
	return &"idle"


## Bắt đầu nhảy nếu có lệnh nhảy còn trong jump buffer và đang đứng trên đất hoặc còn coyote time.
## Dùng hết cả coyote và buffer (BR2): không nhảy đôi, một lần bấm một cú nhảy.
## Trả về true nếu đã nhảy; state gọi nên chuyển sang `jump` ngay sau đó.
func try_start_jump() -> bool:
	if player.jump_buffer_left_s <= 0.0:
		return false
	if not (player.is_on_floor() or player.coyote_left_s > 0.0):
		return false
	player.velocity.y = -player.tuning.jump_speed_px_s()
	player.jump_buffer_left_s = 0.0
	player.coyote_left_s = 0.0
	return true
