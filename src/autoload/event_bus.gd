extends Node
## Kênh signal toàn cục (ADR 009). Chỉ khai báo signal, không có logic, không giữ trạng thái.

@warning_ignore_start("unused_signal")
signal boss_defeated(boss_id: StringName)
signal bench_sat(bench_id: StringName)
signal zone_state_changed(zone_id: StringName, from_state: int, to_state: int)
signal zone_blend_changed(zone_id: StringName, blend: float)
signal parry_succeeded(attacker: Node)
signal player_died
signal letter_collected(letter_id: StringName)
signal enemy_aggro_changed(enemy: Node, aggro: bool)
signal cinematic_requested(shot_id: StringName)
signal letterbox_requested(enabled: bool)
signal camera_shake_requested(strength: float, duration_s: float)
@warning_ignore_restore("unused_signal")
