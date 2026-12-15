class_name PlayerState
extends State
## Lớp cơ sở cho state của Lam. Gom phần chung: trọng lực.

var player: Player:
	get:
		return machine.get_parent() as Player


## Trọng lực: nhân `fall_gravity_multiplier` khi đi xuống; chặn vận tốc rơi tối đa.
func apply_gravity(delta: float) -> void:
	var gravity: float = player.tuning.gravity_px_s2()
	if player.velocity.y > 0.0:
		gravity *= player.tuning.fall_gravity_multiplier
	player.velocity.y = minf(player.velocity.y + gravity * delta, player.tuning.max_fall_speed_px_s)
