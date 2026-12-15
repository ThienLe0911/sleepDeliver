extends GdUnitTestSuite

const EXPECTED_ACTIONS: Array[StringName] = [
	&"move_left",
	&"move_right",
	&"move_up",
	&"move_down",
	&"jump",
	&"attack",
	&"guard",
	&"lantern",
	&"interact",
	&"hint",
	&"pause",
]


func _game_actions() -> Array[StringName]:
	var result: Array[StringName] = []
	for action: StringName in InputMap.get_actions():
		if not String(action).begins_with("ui_"):
			result.append(action)
	return result


func _same_set(a: Array[StringName], b: Array[StringName]) -> bool:
	if a.size() != b.size():
		return false
	for item: StringName in a:
		if not b.has(item):
			return false
	return true


func test_f0_tc_06_exactly_the_eleven_actions() -> void:
	assert_int(_game_actions().size()).is_equal(11)
	assert_bool(_same_set(_game_actions(), EXPECTED_ACTIONS)).is_true()


func test_f0_tc_07_each_action_has_key_and_gamepad() -> void:
	for action: StringName in EXPECTED_ACTIONS:
		var has_key: bool = false
		var has_pad: bool = false
		for event: InputEvent in InputMap.action_get_events(action):
			if event is InputEventKey:
				has_key = true
			elif event is InputEventJoypadButton or event is InputEventJoypadMotion:
				has_pad = true
		assert_bool(has_key).override_failure_message("%s thiếu phím" % action).is_true()
		assert_bool(has_pad).override_failure_message("%s thiếu tay cầm" % action).is_true()


func test_f0_tc_07_default_deadzone() -> void:
	for action: StringName in EXPECTED_ACTIONS:
		assert_float(InputMap.action_get_deadzone(action)).is_equal_approx(0.2, 0.0001)


func test_f0_tc_08_set_comparison_detects_extra_action() -> void:
	var with_extra: Array[StringName] = EXPECTED_ACTIONS.duplicate()
	with_extra.append(&"debug_x")
	assert_bool(_same_set(_game_actions(), with_extra)).is_false()
