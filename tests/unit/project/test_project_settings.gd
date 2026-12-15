extends GdUnitTestSuite

# Enum của project setting, khác CanvasItem.TextureFilter.
const PROJECT_FILTER_LINEAR: int = 1
const WARNING_AS_ERROR: int = 2
const LAYER_NAMES: Array[String] = [
	"world",
	"player",
	"enemy",
	"player_hitbox",
	"enemy_hitbox",
	"interactable",
	"hazard",
	"camera_zone",
]


func test_f0_tc_02_display_settings() -> void:
	assert_str(ProjectSettings.get_setting("application/config/name")).is_equal(
		"Nguoi Dua Thu Cua Giac Ngu"
	)
	assert_int(ProjectSettings.get_setting("display/window/size/viewport_width")).is_equal(1920)
	assert_int(ProjectSettings.get_setting("display/window/size/viewport_height")).is_equal(1080)
	assert_str(ProjectSettings.get_setting("display/window/stretch/mode")).is_equal("canvas_items")
	assert_str(ProjectSettings.get_setting("display/window/stretch/aspect")).is_equal("keep")
	assert_bool(ProjectSettings.get_setting("rendering/viewport/hdr_2d")).is_true()
	var filter: int = ProjectSettings.get_setting(
		"rendering/textures/canvas_textures/default_texture_filter"
	)
	assert_int(filter).is_equal(PROJECT_FILTER_LINEAR)


func test_f0_tc_02_physics_and_warnings() -> void:
	assert_int(ProjectSettings.get_setting("physics/common/physics_ticks_per_second")).is_equal(60)
	assert_int(ProjectSettings.get_setting("debug/gdscript/warnings/untyped_declaration")).is_equal(
		WARNING_AS_ERROR
	)


func test_f0_tc_02_collision_layer_names() -> void:
	for i: int in range(LAYER_NAMES.size()):
		var key: String = "layer_names/2d_physics/layer_%d" % (i + 1)
		assert_str(ProjectSettings.get_setting(key, "")).is_equal(LAYER_NAMES[i])


func test_f0_tc_04_translation_known_and_missing_key() -> void:
	TranslationServer.set_locale("vi")
	var known: String = tr("ui.boot.title")
	assert_str(known).is_not_empty()
	assert_str(known).is_not_equal("ui.boot.title")
	assert_str(tr("ui.boot.missing")).is_equal("ui.boot.missing")


func test_f0_tc_04_default_locale_is_vi() -> void:
	assert_str(ProjectSettings.get_setting("internationalization/locale/fallback")).is_equal("vi")
