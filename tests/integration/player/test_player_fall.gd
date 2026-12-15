extends GdUnitTestSuite

const PlayerWorld: GDScript = preload("res://tests/integration/player/fixtures/player_world.gd")

var _root: Node2D


func before_test() -> void:
	_root = auto_free(Node2D.new())
	add_child(_root)
	PlayerWorld.add_floor(_root)


func _ticks(count: int) -> void:
	for i: int in range(count):
		await get_tree().physics_frame


func _state_name(player: Player) -> StringName:
	return player.state_machine.current_state.name


func test_f1a_tc_10_fall_gravity_is_multiplied() -> void:
	var tuning: PlayerTuning = PlayerWorld.make_tuning()
	var player: Player = PlayerWorld.spawn_player(_root, Vector2(0.0, -3000.0), tuning)
	await _ticks(2)
	player.state_machine.transition_to(&"fall")
	var dt: float = 1.0 / 60.0
	var g: float = tuning.gravity_px_s2()
	# Đi lên: gia tốc g. Lấy mốc sau một tick, đo thêm đúng một tick.
	player.velocity.y = -300.0
	await _ticks(1)
	var up_before: float = player.velocity.y
	await _ticks(1)
	assert_float(player.velocity.y - up_before).is_equal_approx(g * dt, g * dt * 0.01)
	# Đi xuống: gia tốc g * hệ số.
	player.velocity.y = 300.0
	await _ticks(1)
	var down_before: float = player.velocity.y
	await _ticks(1)
	var down_delta: float = player.velocity.y - down_before
	assert_float(down_delta).is_equal_approx(g * tuning.fall_gravity_multiplier * dt, g * dt * 0.02)


func test_f1a_tc_11_fall_speed_is_clamped_and_reached() -> void:
	var tuning: PlayerTuning = PlayerWorld.make_tuning()
	var player: Player = PlayerWorld.spawn_player(_root, Vector2(0.0, -6000.0), tuning)
	var peak: float = 0.0
	for i: int in range(90):
		await _ticks(1)
		peak = maxf(peak, player.velocity.y)
		assert_float(player.velocity.y).is_less_equal(tuning.max_fall_speed_px_s)
	assert_float(peak).is_equal_approx(tuning.max_fall_speed_px_s, 0.001)


func test_f1a_tc_12_landing_without_input_goes_idle() -> void:
	var player: Player = PlayerWorld.spawn_player(
		_root, Vector2(0.0, PlayerWorld.FLOOR_TOP - 100.0), PlayerWorld.make_tuning()
	)
	await _ticks(60)
	assert_bool(player.is_on_floor()).is_true()
	assert_str(_state_name(player)).is_equal("idle")


func test_f1a_standing_on_floor_is_stable() -> void:
	var player: Player = PlayerWorld.spawn_player(
		_root, Vector2(0.0, PlayerWorld.FLOOR_TOP), PlayerWorld.make_tuning()
	)
	await _ticks(10)
	var rest_y: float = player.position.y
	for i: int in range(60):
		await _ticks(1)
		assert_bool(player.is_on_floor()).is_true()
		assert_str(_state_name(player)).is_equal("idle")
	assert_float(player.position.y).is_equal_approx(rest_y, 0.01)
	assert_float(rest_y).is_equal_approx(PlayerWorld.FLOOR_TOP, 1.0)


func test_f1a_tc_13_hitting_ceiling_zeroes_velocity_and_falls() -> void:
	PlayerWorld.add_box(_root, Vector2(0.0, 280.0), Vector2(2000.0, 40.0))  # đáy trần y = 300
	var tuning: PlayerTuning = PlayerWorld.make_tuning()
	var player: Player = PlayerWorld.spawn_player(_root, Vector2(0.0, 500.0), tuning)
	await _ticks(1)
	player.state_machine.transition_to(&"fall")
	player.velocity.y = -800.0
	var hit_ceiling: bool = false
	for i: int in range(40):
		await _ticks(1)
		if player.is_on_ceiling():
			hit_ceiling = true
			assert_float(player.velocity.y).is_greater_equal(0.0)
			assert_str(_state_name(player)).is_equal("fall")
			break
	assert_bool(hit_ceiling).is_true()
	await _ticks(90)
	assert_bool(player.is_on_floor()).is_true()
	assert_str(_state_name(player)).is_equal("idle")
