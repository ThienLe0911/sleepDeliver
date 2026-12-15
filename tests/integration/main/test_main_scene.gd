extends GdUnitTestSuite

const MAIN_SCENE: String = "res://src/main/main.tscn"


func test_f0_tc_03_main_scene_structure() -> void:
	var runner: GdUnitSceneRunner = scene_runner(MAIN_SCENE)
	var root: Node = runner.scene()
	assert_object(root.get_node_or_null("WorldEnvironment")).is_instanceof(WorldEnvironment)
	assert_object(root.get_node_or_null("World")).is_not_null()
	assert_object(root.get_node_or_null("CameraRig")).is_instanceof(Camera2D)
	var post_fx: CanvasLayer = root.get_node_or_null("PostFX")
	var letterbox: CanvasLayer = root.get_node_or_null("Letterbox")
	var ui: CanvasLayer = root.get_node_or_null("UI")
	assert_object(post_fx).is_instanceof(CanvasLayer)
	assert_object(letterbox).is_instanceof(CanvasLayer)
	assert_object(ui).is_instanceof(CanvasLayer)
	assert_int(post_fx.layer).is_equal(50)
	assert_int(letterbox.layer).is_equal(60)
	assert_int(ui.layer).is_equal(100)


func test_f0_tc_03_boot_label_has_translated_text() -> void:
	TranslationServer.set_locale("vi")
	var runner: GdUnitSceneRunner = scene_runner(MAIN_SCENE)
	var label: Label = runner.scene().get_node_or_null("UI/BootTitle")
	assert_object(label).is_instanceof(Label)
	assert_str(label.text).is_not_empty()
	assert_str(label.text).is_not_equal("ui.boot.title")
