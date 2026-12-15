class_name Main
extends Node
## Scene gốc của game. Giữ các lớp hiển thị theo architecture.md §3.

@onready var _boot_title: Label = $UI/BootTitle


func _ready() -> void:
	_boot_title.text = tr("ui.boot.title")
