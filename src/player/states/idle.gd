extends PlayerState
## Đứng yên trên đất.


func physics_update(delta: float) -> void:
	player.velocity.x = 0.0
	apply_gravity(delta)
	player.move_and_slide()
	if not player.is_on_floor():
		machine.transition_to(&"fall")
