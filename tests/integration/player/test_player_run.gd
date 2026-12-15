extends GdUnitTestSuite

const PlayerWorld: GDScript = preload("res://tests/integration/player/fixtures/player_world.gd")
const ACTIONS: Array[StringName] = [&"move_left", &"move_right", &"jump"]

var _root: Node2D
var _tuning: PlayerTuning


func before_test() -> void:
	_root = auto_free(Node2D.new())
	add_child(_root)
	PlayerWorld.add_floor(_root)
	_tuning = PlayerWorld.make_tuning()


func after_test() -> void:
	for action: StringName in ACTIONS:
		Input.action_release(action)


func _ticks(count: int) -> void:
	for i: int in range(count):
		await get_tree().physics_frame


func _standing_player(x: float = 0.0) -> Player:
	var player: Player = PlayerWorld.spawn_player(_root, Vector2(x, PlayerWorld.FLOOR_TOP), _tuning)
	await _ticks(5)
	return player


func _state_name(player: Player) -> StringName:
	return player.state_machine.current_state.name


func test_f1a_tc_01_accelerates_linearly_to_run_speed() -> void:
	var player: Player = await _standing_player()
	Input.action_press(&"move_right")
	await _ticks(3)
	assert_float(player.velocity.x).is_equal_approx(_tuning.run_speed_px_s / 2.0, 4.0)
	await _ticks(3)
	assert_float(player.velocity.x).is_equal_approx(_tuning.run_speed_px_s, 4.0)
	await _ticks(10)
	assert_float(player.velocity.x).is_equal_approx(_tuning.run_speed_px_s, 4.0)
	assert_str(_state_name(player)).is_equal("run")


func test_f1a_tc_02_decelerates_to_stop_and_returns_to_idle() -> void:
	var player: Player = await _standing_player()
	Input.action_press(&"move_right")
	await _ticks(10)
	Input.action_release(&"move_right")
	await _ticks(4)
	assert_float(player.velocity.x).is_greater(0.0)
	await _ticks(2)
	assert_float(player.velocity.x).is_equal(0.0)
	assert_str(_state_name(player)).is_equal("idle")


func test_f1a_tc_03_holding_both_directions_does_not_move() -> void:
	var player: Player = await _standing_player()
	Input.action_press(&"move_left")
	Input.action_press(&"move_right")
	await _ticks(10)
	assert_float(player.velocity.x).is_equal(0.0)
	assert_int(player.facing).is_equal(1)
	Input.action_release(&"move_right")
	await _ticks(10)
	assert_float(player.velocity.x).is_less(0.0)
	assert_int(player.facing).is_equal(-1)


func test_f1a_tc_03_facing_follows_last_pressed_direction() -> void:
	var player: Player = await _standing_player()
	Input.action_press(&"move_left")
	await _ticks(2)
	assert_int(player.facing).is_equal(-1)
	Input.action_release(&"move_left")
	Input.action_press(&"move_right")
	await _ticks(2)
	assert_int(player.facing).is_equal(1)


func test_f1a_tc_04_facing_changes_in_air() -> void:
	var player: Player = PlayerWorld.spawn_player(_root, Vector2(0.0, -3000.0), _tuning)
	await _ticks(3)
	assert_bool(player.is_on_floor()).is_false()
	assert_int(player.facing).is_equal(1)
	Input.action_press(&"move_left")
	await _ticks(1)
	assert_int(player.facing).is_equal(-1)


func test_f1a_tc_05_air_control_scales_acceleration() -> void:
	var ground: Player = await _standing_player(-500.0)
	var air: Player = PlayerWorld.spawn_player(_root, Vector2(500.0, -3000.0), _tuning)
	await _ticks(3)
	Input.action_press(&"move_right")
	await _ticks(1)
	assert_float(ground.velocity.x).is_greater(0.0)
	assert_float(air.velocity.x / ground.velocity.x).is_equal_approx(
		_tuning.air_control_factor, 0.01
	)


func test_f1a_tc_12b_landing_while_holding_direction_goes_run() -> void:
	Input.action_press(&"move_right")
	var player: Player = PlayerWorld.spawn_player(
		_root, Vector2(0.0, PlayerWorld.FLOOR_TOP - 100.0), _tuning
	)
	await _ticks(60)
	assert_bool(player.is_on_floor()).is_true()
	assert_str(_state_name(player)).is_equal("run")
