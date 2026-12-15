extends State
## State giả: ghi thứ tự các lần gọi vào một log dùng chung.

var log: Array[String] = []
var transition_on_enter: StringName = &""
var last_data: Dictionary = {}
var physics_calls: int = 0
var input_calls: int = 0


func enter(previous: StringName, data: Dictionary) -> void:
	last_data = data
	log.append("%s.enter(%s)" % [name, previous])
	if transition_on_enter != &"":
		machine.transition_to(transition_on_enter)


func exit() -> void:
	log.append("%s.exit" % name)


func handle_input(_event: InputEvent) -> void:
	input_calls += 1


func physics_update(_delta: float) -> void:
	physics_calls += 1
