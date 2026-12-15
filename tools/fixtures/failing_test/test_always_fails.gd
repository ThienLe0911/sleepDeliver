extends GdUnitTestSuite


func test_always_fails() -> void:
	assert_int(1).is_equal(2)
