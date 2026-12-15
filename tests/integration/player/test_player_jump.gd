extends GdUnitTestSuite

const PlayerWorld: GDScript = preload("res://tests/integration/player/fixtures/player_world.gd")
const DT: float = 1.0 / 60.0

var _root: Node2D
var _tuning: PlayerTuning
var _player: Player


func before_test() -> void:
	_root = auto_free(Node2D.new())
	add_child(_root)
	PlayerWorld.add_floor(_root)
	_tuning = PlayerWorld.make_tuning()
	_player = PlayerWorld.spawn_player(_root, Vector2(0.0, PlayerWorld.FLOOR_TOP), _tuning)
	await _ticks(5)


func after_test() -> void:
	Input.action_release(&"jump")


func _ticks(count: int) -> void:
	for i: int in range(count):
		await get_tree().physics_frame


## Bấm `jump` như input thật: giữa hai tick (ở process_frame), rồi chờ tới đầu tick kế tiếp.
## Sau hàm này, `_ticks(1)` là tick đầu tiên nhìn thấy lệnh bấm (NFR3). Bấm ngay trong tín hiệu
## physics_frame sẽ bị `is_action_just_pressed` đọc trễ thêm một tick, không giống input thật.
func _press_jump() -> void:
	await get_tree().process_frame
	Input.action_press(&"jump")
	await get_tree().physics_frame


func _state_name() -> StringName:
	return _player.state_machine.current_state.name


## Bấm nhảy, giữ `hold_ticks` tick rồi nhả (0 = giữ tới hết).
## Trả về {"height": độ cao đỉnh (px), "apex_tick": số tick tới đỉnh}.
func _jump_and_measure(hold_ticks: int) -> Dictionary:
	var start_y: float = _player.position.y
	var min_y: float = start_y
	var apex_tick: int = -1
	await _press_jump()
	for tick: int in range(1, 121):
		await _ticks(1)
		if hold_ticks > 0 and tick == hold_ticks:
			Input.action_release(&"jump")
		if _player.position.y < min_y:
			min_y = _player.position.y
		elif apex_tick < 0 and tick > 1:
			apex_tick = tick - 1
		if apex_tick >= 0 and tick > apex_tick + 2:
			break
	Input.action_release(&"jump")
	return {"height": start_y - min_y, "apex_tick": apex_tick}


func _land() -> void:
	await _ticks(90)
	assert_str(_state_name()).is_equal("idle")


func test_f1a_tc_06_holding_jump_reaches_configured_apex() -> void:
	var result: Dictionary = await _jump_and_measure(0)
	var expected: float = _tuning.jump_apex_height_px
	assert_float(result["height"]).is_equal_approx(expected, expected * 0.08)
	var apex_ticks: float = _tuning.jump_time_to_apex_s / DT
	assert_float(float(result["apex_tick"])).is_equal_approx(apex_ticks, 2.0)


func test_f1a_tc_07_quick_tap_jumps_lower_but_not_zero() -> void:
	var full: Dictionary = await _jump_and_measure(0)
	await _land()
	var min_hold_ticks: int = ceili(_tuning.jump_min_hold_s / DT)
	var tap: Dictionary = await _jump_and_measure(min_hold_ticks + 1)
	assert_float(tap["height"]).is_greater(0.0)
	assert_float(tap["height"]).is_less(full["height"] * 0.75)


func test_f1a_tc_08_release_before_min_hold_delays_the_cut() -> void:
	var g_dt: float = _tuning.gravity_px_s2() * DT
	var v0: float = _tuning.jump_speed_px_s()
	await _press_jump()
	await _ticks(1)
	Input.action_release(&"jump")
	await _ticks(2)
	# Chưa đủ jump_min_hold_s: vận tốc vẫn đúng quỹ đạo không cắt (sau 3 tick).
	assert_float(_player.velocity.y).is_equal_approx(-v0 + 3.0 * g_dt, absf(v0) * 0.01)
	await _ticks(6)
	# Đã qua jump_min_hold_s mà vẫn đang nhả: đã bị cắt, vận tốc nhỏ hơn quỹ đạo không cắt.
	assert_float(_player.velocity.y).is_greater(-v0 + 9.0 * g_dt + absf(v0) * 0.05)


func test_f1a_tc_09_cut_applies_only_once() -> void:
	var g_dt: float = _tuning.gravity_px_s2() * DT
	await _press_jump()
	await _ticks(6)
	Input.action_release(&"jump")
	await _ticks(2)
	assert_float(_player.velocity.y).is_less(0.0)
	# Bấm và nhả lại khi đang lên: không cắt thêm, vận tốc chỉ đổi theo trọng lực.
	Input.action_press(&"jump")
	await _ticks(1)
	Input.action_release(&"jump")
	for i: int in range(3):
		var before: float = _player.velocity.y
		if before >= 0.0:
			break
		await _ticks(1)
		assert_float(_player.velocity.y - before).is_equal_approx(g_dt, g_dt * 0.01)


func test_f1a_tc_28_velocity_changes_in_the_tick_after_press() -> void:
	assert_float(_player.velocity.y).is_equal(0.0)
	await _press_jump()
	await _ticks(1)
	assert_float(_player.velocity.y).is_less(0.0)
	assert_str(_state_name()).is_equal("jump")


func test_f1a_tc_13_jump_into_low_ceiling_falls_back() -> void:
	# Trần có đáy ở y = 340, cách đầu Lam 100 px.
	PlayerWorld.add_box(_root, Vector2(0.0, 320.0), Vector2(2000.0, 40.0))
	await _press_jump()
	var hit_ceiling: bool = false
	for i: int in range(60):
		await _ticks(1)
		if _player.is_on_ceiling():
			hit_ceiling = true
			assert_float(_player.velocity.y).is_greater_equal(0.0)
			break
	Input.action_release(&"jump")
	assert_bool(hit_ceiling).is_true()
	await _ticks(2)
	assert_str(_state_name()).is_equal("fall")
	await _ticks(90)
	assert_str(_state_name()).is_equal("idle")
