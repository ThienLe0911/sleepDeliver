extends GdUnitTestSuite
## F1A-TC-22 (BR1): không có hằng số gameplay trong src/player/. Chỉ cho phép 0, 1, 2
## (không, đơn vị, và hệ số 2 trong g = 2h/t²).

const ALLOWED: Array[String] = ["0", "1", "2", "0.0", "1.0", "2.0"]
const ROOT: String = "res://src/player"


func _gd_files(dir_path: String) -> Array[String]:
	var files: Array[String] = []
	for file_name: String in DirAccess.get_files_at(dir_path):
		if file_name.ends_with(".gd"):
			files.append(dir_path.path_join(file_name))
	for sub: String in DirAccess.get_directories_at(dir_path):
		files.append_array(_gd_files(dir_path.path_join(sub)))
	return files


## Bỏ chú thích (#...) và chuỗi "..." để không đếm số trong văn bản.
func _strip(line: String) -> String:
	var string_re: RegEx = RegEx.create_from_string("\"[^\"]*\"|'[^']*'")
	var cleaned: String = string_re.sub(line, '""', true)
	var hash_at: int = cleaned.find("#")
	if hash_at >= 0:
		cleaned = cleaned.substr(0, hash_at)
	return cleaned


func _offenders(source: String) -> Array[String]:
	var number_re: RegEx = RegEx.create_from_string("(?<![\\w.])\\d+(?:\\.\\d+)?(?![\\w])")
	var found: Array[String] = []
	for line: String in source.split("\n"):
		for match: RegExMatch in number_re.search_all(_strip(line)):
			if not ALLOWED.has(match.get_string()):
				found.append(match.get_string())
	return found


func test_f1a_tc_22_no_gameplay_literals_in_player_code() -> void:
	var files: Array[String] = _gd_files(ROOT)
	assert_int(files.size()).is_greater(0)
	for path: String in files:
		var source: String = FileAccess.get_file_as_string(path)
		var offenders: Array[String] = _offenders(source)
		(
			assert_array(offenders)
			. override_failure_message("%s có hằng số gameplay: %s" % [path, offenders])
			. is_empty()
		)


func test_f1a_tc_22_detector_catches_a_planted_literal() -> void:
	assert_array(_offenders("var speed: float = 380.0")).is_equal(["380.0"])
	assert_array(_offenders("var g: float = 2.0 * h  # 500 ở chú thích")).is_empty()
	assert_array(_offenders('print("giá 50")')).is_empty()
