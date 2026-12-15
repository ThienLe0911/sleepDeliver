class_name State
extends Node
## Một trạng thái của StateMachine (ADR 010). Lớp con ghi đè các hàm cần dùng.

## StateMachine cha, do máy gán khi gom state con.
var machine: StateMachine


func enter(_previous: StringName, _data: Dictionary) -> void:
	pass


func exit() -> void:
	pass


func handle_input(_event: InputEvent) -> void:
	pass


func update(_delta: float) -> void:
	pass


func physics_update(_delta: float) -> void:
	pass
