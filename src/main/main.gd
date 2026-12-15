class_name Main
extends Node
## Scene gốc của game. Giữ các lớp hiển thị theo architecture.md §3.

## Phòng nạp vào `World` lúc khởi động. Để trống thì chỉ hiện nhãn khởi động.
@export var start_room: PackedScene

@onready var _boot_title: Label = $UI/BootTitle
@onready var _world: Node2D = $World


func _ready() -> void:
	_boot_title.text = tr("ui.boot.title")
	if start_room != null:
		_world.add_child(start_room.instantiate())
		_boot_title.hide()
