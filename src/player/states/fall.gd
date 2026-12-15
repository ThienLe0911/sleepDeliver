extends PlayerState
## Trên không (rơi, hoặc còn đang bay lên sau cú đẩy).


func physics_update(delta: float) -> void:
	apply_gravity(delta)
	player.move_and_slide()
	if player.is_on_floor() and player.velocity.y >= 0.0:
		machine.transition_to(&"idle")
