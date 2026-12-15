class_name Player
extends CharacterBody2D
## Lam, nhân vật chính. Gốc node đặt ở chân. Hành vi nằm trong các State dưới StateMachine.

## Thông số cảm giác (ADR 006). Scene gán sẵn data/player/player_tuning.tres.
@export var tuning: PlayerTuning

## Hướng nhìn: -1 trái, 1 phải.
var facing: int = 1
## Thời gian còn lại để nhảy được sau khi rời mép (coyote time). Đầy khi đứng đất.
var coyote_left_s: float = 0.0
## Thời gian còn lại của lệnh nhảy bấm sớm (jump buffer).
var jump_buffer_left_s: float = 0.0

@onready var state_machine: StateMachine = $StateMachine


func _ready() -> void:
	if tuning == null:
		push_error("Player: thiếu tuning")
		return
	var errors: PackedStringArray = tuning.validate()
	for message: String in errors:
		push_error("Player: tuning không hợp lệ: %s" % message)


## Chạy trước các State (node cha xử lý trước con) nên mọi state thấy dữ liệu mới nhất:
## hướng nhìn, coyote time và jump buffer.
func _physics_process(delta: float) -> void:
	var axis: float = move_axis()
	if axis > 0.0:
		facing = 1
	elif axis < 0.0:
		facing = -1
	if is_on_floor() and velocity.y >= 0.0:
		coyote_left_s = tuning.coyote_time_s
	else:
		coyote_left_s = maxf(coyote_left_s - delta, 0.0)
	if Input.is_action_just_pressed(&"jump"):
		jump_buffer_left_s = tuning.jump_buffer_s
	else:
		jump_buffer_left_s = maxf(jump_buffer_left_s - delta, 0.0)


## Trục ngang -1..1 từ InputMap (ADR 004). Giữ cả hai hướng thì bằng 0.
func move_axis() -> float:
	return Input.get_axis(&"move_left", &"move_right")
