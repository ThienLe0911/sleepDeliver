extends GdUnitTestSuite


func test_f0_tc_22_smoke_runner_executes() -> void:
	assert_int(1 + 1).is_equal(2)
