extends GdUnitTestSuite

const MAIN_SCENE: String = "res://src/main/main.tscn"
## Phòng thử 1920×1080: sàn mặt trên y = 1000, tường trong ở x = 40 và x = 1880.
const FLOOR_Y: float = 1000.0
const LEFT_WALL_INNER: float = 40.0
const RIGHT_WALL_INNER: float = 1880.0
const HALF_WIDTH: float = 32.0
## Bệ thấp nhất của phòng thử cao 200 px so với sàn. Kiểm phòng khớp với tuning thật:
## giữ phím nhảy thì lên được độ cao đó, bấm nhanh thì không. Nếu chỉnh `player_tuning.tres`
## làm test này đỏ thì chỉnh lại độ cao bệ trong phòng (hoặc tuning) cho khớp.
const LOW_PLATFORM_RISE: float = 200.0

var _main: Node
var _player: Player


func before_test() -> void:
	var runner: GdUnitSceneRunner = scene_runner(MAIN_SCENE)
	_main = runner.scene()
	_player = _main.find_child("Player", true, false) as Player


func after_test() -> void:
	for action: StringName in [&"move_left", &"move_right", &"jump"]:
		Input.action_release(action)


func _ticks(count: int) -> void:
	for i: int in range(count):
		await get_tree().physics_frame


func test_f1a_tc_23_main_loads_room_with_player_and_hides_boot_title() -> void:
	assert_object(_player).is_not_null()
	assert_object(_main.get_node("World").find_child("Player", true, false)).is_not_null()
	var title: Label = _main.get_node("UI/BootTitle")
	assert_bool(title.visible).is_false()
	assert_str(title.text).is_not_empty()


func test_f1a_tc_24_player_rests_on_floor() -> void:
	await _ticks(180)
	assert_bool(_player.is_on_floor()).is_true()
	assert_float(_player.global_position.y).is_equal_approx(FLOOR_Y, 1.0)
	assert_str(_player.state_machine.current_state.name).is_equal("idle")


func test_f1a_tc_25_walls_keep_player_inside_room() -> void:
	Input.action_press(&"move_right")
	await _ticks(360)
	assert_float(_player.global_position.x).is_less_equal(RIGHT_WALL_INNER - HALF_WIDTH + 1.0)
	assert_float(_player.global_position.x).is_greater(RIGHT_WALL_INNER - HALF_WIDTH - 20.0)
	Input.action_release(&"move_right")
	Input.action_press(&"move_left")
	await _ticks(720)
	assert_float(_player.global_position.x).is_greater_equal(LEFT_WALL_INNER + HALF_WIDTH - 1.0)
	assert_float(_player.global_position.x).is_less(LEFT_WALL_INNER + HALF_WIDTH + 20.0)


func _press_jump() -> void:
	await get_tree().process_frame
	Input.action_press(&"jump")
	await get_tree().physics_frame


func _jump_min_y_from_open_floor(hold_ticks: int) -> float:
	# Khoảng trống giữa hai bệ, không có gì phía trên.
	_player.global_position = Vector2(1100.0, FLOOR_Y)
	_player.velocity = Vector2.ZERO
	await _ticks(10)
	var min_y: float = _player.global_position.y
	await _press_jump()
	for tick: int in range(1, 90):
		await _ticks(1)
		if hold_ticks > 0 and tick == hold_ticks:
			Input.action_release(&"jump")
		min_y = minf(min_y, _player.global_position.y)
	Input.action_release(&"jump")
	return min_y


func test_f1a_tc_24_low_platform_needs_a_held_jump() -> void:
	var held: float = await _jump_min_y_from_open_floor(0)
	assert_float(FLOOR_Y - held).is_greater(LOW_PLATFORM_RISE)
	await _ticks(90)
	var tapped: float = await _jump_min_y_from_open_floor(5)
	assert_float(FLOOR_Y - tapped).is_less(LOW_PLATFORM_RISE)
	assert_float(FLOOR_Y - tapped).is_greater(0.0)
