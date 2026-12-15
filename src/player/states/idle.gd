extends PlayerState
## Đứng yên trên đất.


func physics_update(delta: float) -> void:
	move_step(delta)
	if not player.is_on_floor():
		machine.transition_to(&"fall")
	elif grounded_state() == &"run":
		machine.transition_to(&"run")
