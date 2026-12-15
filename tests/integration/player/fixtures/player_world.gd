extends RefCounted
## Helper dựng thế giới thử cho test Player: hộp tĩnh, Lam, và tuning số cố định.

const PLAYER_SCENE: PackedScene = preload("res://src/player/player.tscn")
const FLOOR_TOP: float = 600.0


## Hộp tĩnh ở layer `world` (1).
static func add_box(parent: Node, center: Vector2, size: Vector2) -> StaticBody2D:
	var body: StaticBody2D = StaticBody2D.new()
	body.collision_layer = 1
	body.position = center
	var shape: CollisionShape2D = CollisionShape2D.new()
	var rect: RectangleShape2D = RectangleShape2D.new()
	rect.size = size
	shape.shape = rect
	body.add_child(shape)
	parent.add_child(body)
	return body


## Sàn rộng, mặt trên ở y = FLOOR_TOP.
static func add_floor(parent: Node) -> StaticBody2D:
	return add_box(parent, Vector2(0.0, FLOOR_TOP + 20.0), Vector2(8000.0, 40.0))


## Tuning số cố định, không phụ thuộc data/ (để chỉnh cảm giác không làm vỡ test).
static func make_tuning() -> PlayerTuning:
	var t: PlayerTuning = PlayerTuning.new()
	t.run_speed_px_s = 400.0
	t.ground_accel_time_s = 0.1
	t.ground_decel_time_s = 0.08
	t.air_control_factor = 0.8
	t.jump_apex_height_px = 260.0
	t.jump_time_to_apex_s = 0.4
	t.jump_cut_factor = 0.45
	t.jump_min_hold_s = 0.06
	t.fall_gravity_multiplier = 1.5
	t.max_fall_speed_px_s = 1100.0
	t.coyote_time_s = 0.1
	t.jump_buffer_s = 0.12
	return t


## Lam với gốc ở chân; `feet` là vị trí chân.
static func spawn_player(parent: Node, feet: Vector2, tuning: PlayerTuning) -> Player:
	var player: Player = PLAYER_SCENE.instantiate()
	player.tuning = tuning
	player.position = feet
	parent.add_child(player)
	return player
