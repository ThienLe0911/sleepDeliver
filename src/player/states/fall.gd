extends PlayerState
## Trên không (rơi, hoặc còn đang bay lên sau cú đẩy).


func physics_update(delta: float) -> void:
	# Còn coyote time thì vẫn nhảy được như đang đứng đất.
	var jumped: bool = try_start_jump()
	move_step(delta)
	if jumped:
		machine.transition_to(&"jump")
	elif player.is_on_floor() and player.velocity.y >= 0.0:
		# Chạm đất: nếu lệnh nhảy bấm sớm còn trong buffer thì nhảy ngay trong tick này.
		if try_start_jump():
			machine.transition_to(&"jump")
		else:
			machine.transition_to(grounded_state())
