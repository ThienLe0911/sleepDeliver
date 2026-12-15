extends GdUnitTestSuite

const RecordingState: GDScript = preload("res://tests/unit/core/fakes/recording_state.gd")

var _log: Array[String] = []


func before_test() -> void:
	_log = []


func _make_state(state_name: String) -> State:
	var state: State = RecordingState.new()
	state.name = state_name
	state.set("log", _log)
	return state


## Dựng máy với các state con; chưa thêm vào cây để test chủ động cấu hình.
func _make_machine(names: Array[String], initial: String) -> StateMachine:
	var machine: StateMachine = auto_free(StateMachine.new())
	for state_name: String in names:
		machine.add_child(_make_state(state_name))
	if initial != "":
		machine.initial_state = NodePath(initial)
	return machine


func _start(names: Array[String], initial: String) -> StateMachine:
	var machine: StateMachine = _make_machine(names, initial)
	add_child(machine)
	_log.clear()
	machine.state_changed.connect(
		func(from: StringName, to: StringName) -> void:
			_log.append("state_changed(%s,%s)" % [from, to])
	)
	return machine


func test_f0_tc_12_initial_state_entered_once() -> void:
	var machine: StateMachine = _make_machine(["a", "b"], "a")
	add_child(machine)
	assert_array(_log).is_equal(["a.enter()"])
	assert_str(machine.current_state.name).is_equal("a")


func test_f0_tc_13_transition_order() -> void:
	var machine: StateMachine = _start(["a", "b"], "a")
	machine.transition_to(&"b")
	assert_array(_log).is_equal(["a.exit", "b.enter(a)", "state_changed(a,b)"])
	assert_str(machine.current_state.name).is_equal("b")


func test_f0_tc_14_unknown_state_logs_error_and_keeps_state() -> void:
	var machine: StateMachine = _start(["a", "b"], "a")
	await (
		assert_error(func() -> void: machine.transition_to(&"khong_co"))
		. is_push_error("StateMachine: không có state 'khong_co'")
	)
	assert_str(machine.current_state.name).is_equal("a")
	assert_array(_log).is_empty()


func test_f0_tc_15_same_state_is_noop() -> void:
	var machine: StateMachine = _start(["a", "b"], "a")
	machine.transition_to(&"a")
	assert_array(_log).is_empty()


func test_f0_tc_16_force_reenter() -> void:
	var machine: StateMachine = _start(["a", "b"], "a")
	machine.transition_to(&"a", {"force_reenter": true})
	assert_array(_log).is_equal(["a.exit", "a.enter(a)", "state_changed(a,a)"])


func test_f0_tc_17_nested_transition_is_queued() -> void:
	var machine: StateMachine = _make_machine(["a", "b", "c"], "a")
	add_child(machine)
	machine.get_node("b").set("transition_on_enter", &"c")
	_log.clear()
	machine.state_changed.connect(
		func(from: StringName, to: StringName) -> void:
			_log.append("state_changed(%s,%s)" % [from, to])
	)
	machine.transition_to(&"b")
	(
		assert_array(_log)
		. is_equal(
			[
				"a.exit",
				"b.enter(a)",
				"state_changed(a,b)",
				"b.exit",
				"c.enter(b)",
				"state_changed(b,c)",
			]
		)
	)
	assert_str(machine.current_state.name).is_equal("c")


func test_f0_tc_18_empty_initial_state_logs_error() -> void:
	var machine: StateMachine = _make_machine(["a"], "")
	await (
		assert_error(func() -> void: add_child(machine))
		. is_push_error("StateMachine: initial_state trống")
	)
	assert_object(machine.current_state).is_null()
	machine.transition_to(&"a")
	assert_str(machine.current_state.name).is_equal("a")


func test_f0_tc_18_initial_state_pointing_to_non_state_logs_error() -> void:
	var machine: StateMachine = _make_machine(["a"], "Junk")
	var junk: Node = auto_free(Node.new())
	junk.name = "Junk"
	machine.add_child(junk)
	await (
		assert_error(func() -> void: add_child(machine))
		. is_push_error("StateMachine: initial_state 'Junk' không phải State")
	)
	assert_object(machine.current_state).is_null()
	machine.transition_to(&"a")
	assert_str(machine.current_state.name).is_equal("a")


func test_f0_tc_19_only_current_state_gets_physics_update() -> void:
	var machine: StateMachine = _start(["a", "b"], "a")
	for i: int in range(3):
		machine._physics_process(0.016)
	assert_int(machine.get_node("a").get("physics_calls")).is_equal(3)
	assert_int(machine.get_node("b").get("physics_calls")).is_equal(0)


func test_f0_tc_19_engine_drives_physics_update() -> void:
	var machine: StateMachine = _start(["a", "b"], "a")
	await get_tree().physics_frame
	await get_tree().physics_frame
	assert_int(machine.get_node("a").get("physics_calls")).is_greater(0)
	assert_int(machine.get_node("b").get("physics_calls")).is_equal(0)


func test_f0_tc_19_input_forwarded_to_current_state_only() -> void:
	var machine: StateMachine = _start(["a", "b"], "a")
	machine._unhandled_input(InputEventKey.new())
	assert_int(machine.get_node("a").get("input_calls")).is_equal(1)
	assert_int(machine.get_node("b").get("input_calls")).is_equal(0)


func test_f0_tc_20_history_keeps_last_32() -> void:
	var machine: StateMachine = _start(["a", "b"], "a")
	for i: int in range(33):
		machine.transition_to(&"b" if i % 2 == 0 else &"a")
	var history: Array[Dictionary] = machine.get_history()
	assert_int(history.size()).is_equal(32)
	# 33 lần chuyển, i = 0 là a→b; mục cũ nhất (a→b của i = 0) và mục lần vào đầu đã bị bỏ.
	assert_str(history[0]["from"]).is_equal("b")
	assert_str(history[0]["to"]).is_equal("a")
	assert_str(history[31]["from"]).is_equal("a")
	assert_str(history[31]["to"]).is_equal("b")


func test_f0_tc_21_data_passed_to_enter() -> void:
	var machine: StateMachine = _start(["a", "b"], "a")
	machine.transition_to(&"b", {"x": 1})
	assert_dict(machine.get_node("b").get("last_data")).is_equal({"x": 1})
