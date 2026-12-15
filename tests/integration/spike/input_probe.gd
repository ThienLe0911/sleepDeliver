extends Node

var accepted: bool = false


func _input(event: InputEvent) -> void:
	if event.is_action_pressed("ui_accept"):
		accepted = true
