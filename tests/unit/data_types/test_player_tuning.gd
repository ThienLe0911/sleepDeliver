extends GdUnitTestSuite

const TUNING_PATH: String = "res://data/player/player_tuning.tres"

## Mỗi mục: tên trường, giá trị sai.
const INVALID_VALUES: Array[Array] = [
	["run_speed_px_s", 0.0],
	["ground_accel_time_s", -0.1],
	["ground_decel_time_s", 0.0],
	["air_control_factor", 0.0],
	["air_control_factor", 1.5],
	["jump_apex_height_px", 0.0],
	["jump_time_to_apex_s", -1.0],
	["jump_cut_factor", 1.5],
	["jump_cut_factor", 0.0],
	["jump_cut_factor", 1.0],
	["jump_min_hold_s", 0.0],
	["jump_min_hold_s", 0.5],
	["fall_gravity_multiplier", 0.0],
	["max_fall_speed_px_s", -5.0],
	["coyote_time_s", 0.0],
	["jump_buffer_s", -0.01],
]


func _valid() -> PlayerTuning:
	var t: PlayerTuning = PlayerTuning.new()
	t.run_speed_px_s = 400.0
	t.ground_accel_time_s = 0.1
	t.ground_decel_time_s = 0.08
	t.air_control_factor = 0.8
	t.jump_apex_height_px = 260.0
	t.jump_time_to_apex_s = 0.4
	t.jump_cut_factor = 0.45
	t.jump_min_hold_s = 0.06
	t.fall_gravity_multiplier = 1.5
	t.max_fall_speed_px_s = 1100.0
	t.coyote_time_s = 0.1
	t.jump_buffer_s = 0.12
	return t


func test_f1a_tc_20_real_tuning_file_loads_and_validates() -> void:
	var loaded: Resource = load(TUNING_PATH)
	assert_object(loaded).is_instanceof(PlayerTuning)
	var errors: PackedStringArray = (loaded as PlayerTuning).validate()
	assert_array(Array(errors)).override_failure_message(str(errors)).is_empty()


func test_f1a_tc_21_valid_values_pass() -> void:
	assert_array(Array(_valid().validate())).is_empty()


func test_f1a_tc_21_each_invalid_field_reports_its_name() -> void:
	for case: Array in INVALID_VALUES:
		var field: String = case[0]
		var t: PlayerTuning = _valid()
		t.set(field, case[1])
		var errors: PackedStringArray = t.validate()
		var named: bool = false
		for message: String in errors:
			if message.contains(field):
				named = true
		(
			assert_bool(named)
			. override_failure_message(
				"Giá trị %s = %s phải bị báo lỗi, nhận: %s" % [field, case[1], errors]
			)
			. is_true()
		)


func test_f1a_tc_21_only_the_bad_field_is_reported() -> void:
	var t: PlayerTuning = _valid()
	t.coyote_time_s = -1.0
	assert_int(t.validate().size()).is_equal(1)


func test_f1a_derived_gravity_and_jump_speed() -> void:
	var t: PlayerTuning = _valid()
	# g = 2h/t^2, v0 = 2h/t
	assert_float(t.gravity_px_s2()).is_equal_approx(2.0 * 260.0 / (0.4 * 0.4), 0.001)
	assert_float(t.jump_speed_px_s()).is_equal_approx(2.0 * 260.0 / 0.4, 0.001)
