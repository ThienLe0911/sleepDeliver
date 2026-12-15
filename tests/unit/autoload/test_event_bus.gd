extends GdUnitTestSuite

const EXPECTED_SIGNALS: Dictionary = {
	"boss_defeated": [TYPE_STRING_NAME],
	"bench_sat": [TYPE_STRING_NAME],
	"zone_state_changed": [TYPE_STRING_NAME, TYPE_INT, TYPE_INT],
	"zone_blend_changed": [TYPE_STRING_NAME, TYPE_FLOAT],
	"parry_succeeded": [TYPE_OBJECT],
	"player_died": [],
	"letter_collected": [TYPE_STRING_NAME],
	"enemy_aggro_changed": [TYPE_OBJECT, TYPE_BOOL],
	"cinematic_requested": [TYPE_STRING_NAME],
	"letterbox_requested": [TYPE_BOOL],
	"camera_shake_requested": [TYPE_FLOAT, TYPE_FLOAT],
}


func _bus() -> Node:
	return (Engine.get_main_loop() as SceneTree).root.get_node("EventBus")


func test_f0_tc_10_declares_exactly_eleven_signals_with_typed_args() -> void:
	var declared: Array[Dictionary] = _bus().get_script().get_script_signal_list()
	assert_int(declared.size()).is_equal(11)
	for sig: Dictionary in declared:
		var sig_name: String = sig["name"]
		(
			assert_bool(EXPECTED_SIGNALS.has(sig_name))
			. override_failure_message("Signal lạ: %s" % sig_name)
			. is_true()
		)
		var types: Array = []
		for arg: Dictionary in sig["args"]:
			types.append(arg["type"])
		assert_array(types).override_failure_message("Sai tham số: %s" % sig_name).is_equal(
			EXPECTED_SIGNALS[sig_name]
		)


func test_f0_tc_11_event_bus_has_no_methods() -> void:
	var methods: Array[Dictionary] = _bus().get_script().get_script_method_list()
	assert_int(methods.size()).override_failure_message(str(methods)).is_equal(0)
