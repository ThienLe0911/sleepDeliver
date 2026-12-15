extends GdUnitTestSuite

const InputProbe: GDScript = preload("res://tests/integration/spike/input_probe.gd")


func test_f0_tc_22_scene_runner_simulates_ui_accept() -> void:
	var probe: Node = auto_free(InputProbe.new())
	var runner: GdUnitSceneRunner = scene_runner(probe)
	runner.simulate_action_pressed("ui_accept")
	await runner.await_input_processed()
	assert_bool(probe.get("accepted")).is_true()
