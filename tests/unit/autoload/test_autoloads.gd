extends GdUnitTestSuite

const EXPECTED_ORDER: Array[String] = ["EventBus", "Settings", "ContentDB", "GameState"]


func _registered_autoloads() -> Array[String]:
	var entries: Array[Dictionary] = []
	for prop: Dictionary in ProjectSettings.get_property_list():
		var prop_name: String = prop["name"]
		if prop_name.begins_with("autoload/"):
			entries.append(
				{
					"name": prop_name.trim_prefix("autoload/"),
					"order": ProjectSettings.get_order(prop_name)
				}
			)
	entries.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return a["order"] < b["order"])
	var names: Array[String] = []
	for entry: Dictionary in entries:
		names.append(entry["name"])
	return names


func test_f0_tc_09_autoload_registration_order() -> void:
	assert_array(_registered_autoloads()).is_equal(EXPECTED_ORDER)


func test_f0_tc_09_autoloads_present_in_tree() -> void:
	var root: Window = (Engine.get_main_loop() as SceneTree).root
	for autoload_name: String in EXPECTED_ORDER:
		(
			assert_object(root.get_node_or_null(autoload_name))
			. override_failure_message("Thiếu autoload %s" % autoload_name)
			. is_not_null()
		)
