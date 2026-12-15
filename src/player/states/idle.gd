extends PlayerState
## Đứng yên trên đất.


func physics_update(delta: float) -> void:
	var jumped: bool = try_start_jump()
	move_step(delta)
	if jumped:
		machine.transition_to(&"jump")
	elif not player.is_on_floor():
		machine.transition_to(&"fall")
	elif grounded_state() == &"run":
		machine.transition_to(&"run")
