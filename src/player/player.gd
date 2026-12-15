class_name Player
extends CharacterBody2D
## Lam, nhân vật chính. Gốc node đặt ở chân. Hành vi nằm trong các State dưới StateMachine.

## Thông số cảm giác (ADR 006). Scene gán sẵn data/player/player_tuning.tres.
@export var tuning: PlayerTuning

## Hướng nhìn: -1 trái, 1 phải.
var facing: int = 1

@onready var state_machine: StateMachine = $StateMachine


func _ready() -> void:
	if tuning == null:
		push_error("Player: thiếu tuning")
		return
	var errors: PackedStringArray = tuning.validate()
	for message: String in errors:
		push_error("Player: tuning không hợp lệ: %s" % message)


## Chạy trước các State (node cha xử lý trước con) nên mọi state thấy `facing` mới nhất.
func _physics_process(_delta: float) -> void:
	var axis: float = move_axis()
	if axis > 0.0:
		facing = 1
	elif axis < 0.0:
		facing = -1


## Trục ngang -1..1 từ InputMap (ADR 004). Giữ cả hai hướng thì bằng 0.
func move_axis() -> float:
	return Input.get_axis(&"move_left", &"move_right")
