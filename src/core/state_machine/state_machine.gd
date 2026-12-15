class_name StateMachine
extends Node
## Máy trạng thái dùng chung cho thực thể (ADR 010). Các State là node con.
## Quy tắc chuyển: xem docs/features/f00-foundation/spec.md (BR1–BR5).

signal state_changed(from: StringName, to: StringName)

const HISTORY_LIMIT: int = 32
const FORCE_REENTER_KEY: String = "force_reenter"

@export var initial_state: NodePath

var current_state: State = null

var _states: Dictionary = {}
var _history: Array[Dictionary] = []
var _queue: Array[Dictionary] = []
var _transitioning: bool = false


func _ready() -> void:
	for child: Node in get_children():
		if child is State:
			var state: State = child
			state.machine = self
			_states[state.name] = state
	_enter_initial_state()


func _unhandled_input(event: InputEvent) -> void:
	if current_state != null:
		current_state.handle_input(event)


func _process(delta: float) -> void:
	if current_state != null:
		current_state.update(delta)


func _physics_process(delta: float) -> void:
	if current_state != null:
		current_state.physics_update(delta)


## Chuyển sang state tên `state_name`. Gọi trong enter/exit thì được xếp hàng (BR3).
func transition_to(state_name: StringName, data: Dictionary = {}) -> void:
	if not _states.has(state_name):
		push_error("StateMachine: không có state '%s'" % state_name)
		return
	if _transitioning:
		_queue.append({"name": state_name, "data": data})
		return
	_transitioning = true
	_perform_transition(state_name, data)
	while not _queue.is_empty():
		var next: Dictionary = _queue.pop_front()
		_perform_transition(next["name"], next["data"])
	_transitioning = false


## Bản sao lịch sử chuyển, cũ nhất ở đầu. Mỗi mục: {"from": StringName, "to": StringName}.
func get_history() -> Array[Dictionary]:
	return _history.duplicate()


func _enter_initial_state() -> void:
	if initial_state.is_empty():
		push_error("StateMachine: initial_state trống")
		return
	var node: Node = get_node_or_null(initial_state)
	if not node is State or not _states.has(node.name):
		push_error("StateMachine: initial_state '%s' không phải State" % initial_state)
		return
	transition_to(node.name)


func _perform_transition(state_name: StringName, data: Dictionary) -> void:
	var previous: StringName = current_state.name if current_state != null else &""
	if current_state != null and state_name == previous:
		if not data.get(FORCE_REENTER_KEY, false):
			return
	var next: State = _states[state_name]
	if current_state != null:
		current_state.exit()
	current_state = next
	next.enter(previous, data)
	_history.append({"from": previous, "to": state_name})
	if _history.size() > HISTORY_LIMIT:
		_history.pop_front()
	state_changed.emit(previous, state_name)
