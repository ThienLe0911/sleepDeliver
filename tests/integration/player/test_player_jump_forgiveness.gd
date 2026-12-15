extends GdUnitTestSuite

const PlayerWorld: GDScript = preload("res://tests/integration/player/fixtures/player_world.gd")
const DT: float = 1.0 / 60.0
const NEVER: int = -1

var _tuning: PlayerTuning


func before_test() -> void:
	_tuning = PlayerWorld.make_tuning()


func after_test() -> void:
	for action: StringName in [&"jump", &"move_right", &"move_left"]:
		Input.action_release(action)


func _ticks(count: int) -> void:
	for i: int in range(count):
		await get_tree().physics_frame


## Bấm `jump` như input thật (giữa hai tick), rồi chờ tới đầu tick kế tiếp: tốn đúng một tick.
func _press_jump() -> void:
	await get_tree().process_frame
	Input.action_press(&"jump")
	await get_tree().physics_frame


func _window_ticks(seconds: float) -> int:
	return floori(seconds / DT + 0.001)


## Lam đứng ở mép một bệ (mép phải x = 200), giữ `move_right` để bước khỏi mép.
## Bấm `jump` ở tick `press_tick` (NEVER = không bấm). Trả về tick rời mép, và Lam có nhảy không.
func _ledge_run(press_tick: int) -> Dictionary:
	var root: Node2D = auto_free(Node2D.new())
	add_child(root)
	PlayerWorld.add_box(root, Vector2(-1800.0, 620.0), Vector2(4000.0, 40.0))
	var player: Player = PlayerWorld.spawn_player(root, Vector2(150.0, 600.0), _tuning)
	await _ticks(5)
	Input.action_press(&"move_right")
	var leave_tick: int = NEVER
	var jumped: bool = false
	for tick: int in range(1, 80):
		if tick == press_tick:
			await _press_jump()
		else:
			await _ticks(1)
		if leave_tick == NEVER and not player.is_on_floor():
			leave_tick = tick
		if (
			press_tick != NEVER
			and tick >= press_tick
			and player.velocity.y < -_tuning.jump_speed_px_s() * 0.5
		):
			jumped = true
	Input.action_release(&"move_right")
	Input.action_release(&"jump")
	root.queue_free()
	return {"leave_tick": leave_tick, "jumped": jumped}


## Lam rơi từ độ cao cố định xuống sàn. Bấm `jump` ở tick `press_tick` (NEVER = không bấm).
## Trả về tick chạm đất (khi không bấm), và Lam có nhảy ngay khi chạm đất không.
func _landing_run(press_tick: int) -> Dictionary:
	var root: Node2D = auto_free(Node2D.new())
	add_child(root)
	PlayerWorld.add_floor(root)
	var player: Player = PlayerWorld.spawn_player(
		root, Vector2(0.0, PlayerWorld.FLOOR_TOP - 300.0), _tuning
	)
	var land_tick: int = NEVER
	var jumped_at_landing: bool = false
	for tick: int in range(1, 80):
		if tick == press_tick:
			await _press_jump()
		else:
			await _ticks(1)
		if land_tick == NEVER and player.is_on_floor():
			land_tick = tick
		if (
			land_tick != NEVER
			and tick <= land_tick + 1
			and player.velocity.y < -_tuning.jump_speed_px_s() * 0.5
		):
			jumped_at_landing = true
	Input.action_release(&"jump")
	root.queue_free()
	return {"land_tick": land_tick, "jumped": jumped_at_landing}


func test_f1a_tc_14_jump_just_inside_coyote_window() -> void:
	var baseline: Dictionary = await _ledge_run(NEVER)
	assert_int(baseline["leave_tick"]).is_not_equal(NEVER)
	var press: int = baseline["leave_tick"] + _window_ticks(_tuning.coyote_time_s) - 2
	var result: Dictionary = await _ledge_run(press)
	assert_bool(result["jumped"]).is_true()


func test_f1a_tc_15_jump_just_outside_coyote_window() -> void:
	var baseline: Dictionary = await _ledge_run(NEVER)
	var press: int = baseline["leave_tick"] + _window_ticks(_tuning.coyote_time_s) + 2
	var result: Dictionary = await _ledge_run(press)
	assert_bool(result["jumped"]).is_false()


func test_f1a_tc_16_no_coyote_after_jumping() -> void:
	var root: Node2D = auto_free(Node2D.new())
	add_child(root)
	PlayerWorld.add_floor(root)
	var player: Player = PlayerWorld.spawn_player(
		root, Vector2(0.0, PlayerWorld.FLOOR_TOP), _tuning
	)
	await _ticks(5)
	await _press_jump()
	await _ticks(2)
	Input.action_release(&"jump")
	await _ticks(1)
	await _press_jump()  # bấm lần hai trong khoảng coyote_time kể từ lúc rời đất
	var gravity_step: float = _tuning.gravity_px_s2() * DT
	for i: int in range(4):
		var before: float = player.velocity.y
		await _ticks(1)
		# Không có cú nhảy thứ hai: vận tốc chỉ tăng theo trọng lực (không bật ngược lên).
		assert_float(player.velocity.y - before).is_equal_approx(gravity_step, gravity_step * 0.05)


func test_f1a_tc_17_buffered_jump_just_inside_window() -> void:
	var baseline: Dictionary = await _landing_run(NEVER)
	assert_int(baseline["land_tick"]).is_not_equal(NEVER)
	var press: int = baseline["land_tick"] - (_window_ticks(_tuning.jump_buffer_s) - 2)
	var result: Dictionary = await _landing_run(press)
	assert_bool(result["jumped"]).is_true()


func test_f1a_tc_18_buffered_jump_just_outside_window() -> void:
	var baseline: Dictionary = await _landing_run(NEVER)
	var press: int = baseline["land_tick"] - (_window_ticks(_tuning.jump_buffer_s) + 4)
	var result: Dictionary = await _landing_run(press)
	assert_bool(result["jumped"]).is_false()


func test_f1a_tc_19_holding_jump_through_landing_does_not_rejump() -> void:
	var root: Node2D = auto_free(Node2D.new())
	add_child(root)
	PlayerWorld.add_floor(root)
	var player: Player = PlayerWorld.spawn_player(
		root, Vector2(0.0, PlayerWorld.FLOOR_TOP), _tuning
	)
	await _ticks(5)
	await _press_jump()  # bấm và giữ tới hết
	await _ticks(100)
	assert_bool(player.is_on_floor()).is_true()
	assert_str(player.state_machine.current_state.name).is_equal("idle")
	Input.action_release(&"jump")


func test_f1a_tc_19_second_press_in_air_is_not_a_double_jump() -> void:
	var root: Node2D = auto_free(Node2D.new())
	add_child(root)
	PlayerWorld.add_floor(root)
	var player: Player = PlayerWorld.spawn_player(
		root, Vector2(0.0, PlayerWorld.FLOOR_TOP), _tuning
	)
	await _ticks(5)
	await _press_jump()
	await _ticks(2)
	Input.action_release(&"jump")
	await _ticks(2)
	var gravity_step: float = _tuning.gravity_px_s2() * DT
	await _press_jump()
	for i: int in range(3):
		var before: float = player.velocity.y
		await _ticks(1)
		assert_float(player.velocity.y - before).is_less_equal(gravity_step * 1.05)
	assert_float(player.velocity.y).is_greater(-_tuning.jump_speed_px_s() * 0.9)


## Nhảy dưới trần rất thấp: đập trần sau 1–2 tick, chuyển sang `fall` trong lúc coyote cũ chưa hết.
func _low_ceiling_world(headroom_px: float) -> Player:
	var root: Node2D = auto_free(Node2D.new())
	add_child(root)
	PlayerWorld.add_floor(root)
	# Đầu Lam khi đứng ở y = FLOOR_TOP - 160; đáy trần cách đầu `headroom_px`.
	var ceiling_bottom: float = PlayerWorld.FLOOR_TOP - 160.0 - headroom_px
	PlayerWorld.add_box(root, Vector2(0.0, ceiling_bottom - 20.0), Vector2(2000.0, 40.0))
	var player: Player = PlayerWorld.spawn_player(
		root, Vector2(0.0, PlayerWorld.FLOOR_TOP), _tuning
	)
	await _ticks(5)
	return player


func test_f1a_tc_16_no_coyote_after_jump_even_when_bumping_into_ceiling() -> void:
	var player: Player = await _low_ceiling_world(40.0)
	var jump_entries: Array[int] = [0]
	player.state_machine.state_changed.connect(
		func(_from: StringName, to: StringName) -> void:
			if to == &"jump":
				jump_entries[0] += 1
	)
	await _press_jump()
	Input.action_release(&"jump")
	for i: int in range(20):
		await _ticks(1)
		if player.state_machine.current_state.name == &"fall" and not player.is_on_floor():
			break
	assert_str(player.state_machine.current_state.name).is_equal("fall")
	await _press_jump()  # bấm lại ngay sau khi đập trần, vẫn trong coyote_time kể từ lúc rời đất
	await _ticks(4)
	# Đang sát trần nên vận tốc có thể bị chặn về 0: kiểm bằng số lần vào state `jump`.
	assert_int(jump_entries[0]).override_failure_message("không được có cú nhảy thứ hai").is_equal(
		1
	)


func test_f1a_tc_19_one_press_is_one_jump_even_with_a_very_short_hop() -> void:
	var player: Player = await _low_ceiling_world(10.0)
	var jump_entries: Array[int] = [0]
	player.state_machine.state_changed.connect(
		func(_from: StringName, to: StringName) -> void:
			if to == &"jump":
				jump_entries[0] += 1
	)
	await _press_jump()
	Input.action_release(&"jump")
	await _ticks(60)
	(
		assert_int(jump_entries[0])
		. override_failure_message("một lần bấm phải là một cú nhảy")
		. is_equal(1)
	)
	assert_bool(player.is_on_floor()).is_true()
