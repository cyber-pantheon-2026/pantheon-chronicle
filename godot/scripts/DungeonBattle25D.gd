extends Control

signal battle_finished()

var battle_mode: String = "dungeon" # "dungeon" | "duel"
var battle_title: String = ""

var _arena: Control = null
var _hud_hp_lbl: Label = null
var _hud_pot_btn: Button = null
var _hud_s1_btn: Button = null
var _hud_s2_btn: Button = null
var _result_panel: PanelContainer = null
var _result_lbl: Label = null

# Player combat state
var player_pos: Vector2 = Vector2(300, 340)
var player_facing: Vector2 = Vector2(1, 0)
var player_hp: int = 120
var player_max_hp: int = 120
var player_mp: int = 80
var player_max_mp: int = 80
var atk_cd: float = 0.0
var s1_cd: float = 0.0
var s2_cd: float = 0.0
var shield_timer: float = 0.0
var player_tex: Texture2D = null

# Allies, Enemies, Projectiles, VFX, Floating Numbers
var allies: Array = []
var enemies: Array = []
var projectiles: Array = []
var vfx_rings: Array = []
var popups: Array = []
var battle_over: bool = false
var victory: bool = false
var earned_gold: int = 0
var earned_exp: int = 0
var earned_fame: int = 0
var time_sec: float = 0.0

const ARENA_MIN := Vector2(85, 95)
const ARENA_MAX := Vector2(1195, 575)

func _ready() -> void:
	player_max_hp = GameState.get_max_hp()
	player_hp = clampi(GameState.hp, 30, player_max_hp)
	player_max_mp = GameState.get_max_mp()
	player_mp = clampi(GameState.mp, 20, player_max_mp)
	player_tex = load("res://assets/sprites/%s.webp" % GameState.apostle_id)

	_spawn_allies()
	_spawn_enemies()
	_build_ui()
	GameState.sync_web_debug({
		"battleMode": battle_mode,
		"enemiesLeft": enemies.size(),
		"alliesCount": allies.size(),
		"playerHp": player_hp
	})

func _spawn_allies() -> void:
	allies.clear()
	for i in range(GameState.party.size()):
		var m: Dictionary = GameState.party[i]
		allies.append({
			"name": str(m.get(I18n.locale, m["en"])),
			"pos": Vector2(210 - i * 32, 260 + i * 85),
			"hp": int(m["max_hp"]),
			"max_hp": int(m["max_hp"]),
			"atk": int(m["atk"]),
			"cd": randf_range(0.2, 0.7),
			"color": Color(str(m.get("color_hex", "52e896")))
		})

func _spawn_enemies() -> void:
	enemies.clear()
	if battle_mode == "duel":
		enemies.append({
			"name": "Guard Captain",
			"pos": Vector2(960, 330),
			"hp": 140 + GameState.level * 35,
			"max_hp": 140 + GameState.level * 35,
			"atk": 14 + GameState.level * 3,
			"spd": 115.0,
			"radius": 28.0,
			"cd": 1.0,
			"boss": true,
			"color": Color(0.95, 0.25, 0.38)
		})
		for i in range(2):
			enemies.append({
				"name": "Town Enforcer",
				"pos": Vector2(880, 200 + i * 240),
				"hp": 65 + GameState.level * 18,
				"max_hp": 65 + GameState.level * 18,
				"atk": 9 + GameState.level * 2,
				"spd": 100.0,
				"radius": 20.0,
				"cd": 1.2 + i * 0.4,
				"boss": false,
				"color": Color(0.92, 0.56, 0.24)
			})
	else:
		var fl: int = GameState.dungeon_floor
		for i in range(4):
			enemies.append({
				"name": "Shadow Fiend",
				"pos": Vector2(780 + randf_range(-60, 140), 150 + i * 115),
				"hp": 58 + fl * 26,
				"max_hp": 58 + fl * 26,
				"atk": 8 + fl * 3,
				"spd": 88.0 + fl * 6.0,
				"radius": 19.0,
				"cd": randf_range(0.6, 1.4),
				"boss": false,
				"color": Color(0.68, 0.30, 0.92)
			})
		enemies.append({
			"name": "Abyss Warden",
			"pos": Vector2(1040, 335),
			"hp": 150 + fl * 55,
			"max_hp": 150 + fl * 55,
			"atk": 15 + fl * 4,
			"spd": 96.0,
			"radius": 30.0,
			"cd": 1.1,
			"boss": true,
			"color": Color(0.95, 0.22, 0.45)
		})

func _build_ui() -> void:
	_arena = Control.new()
	_arena.set_anchors_preset(Control.PRESET_FULL_RECT)
	_arena.draw.connect(_draw_arena)
	_arena.gui_input.connect(_on_arena_input)
	add_child(_arena)

	# Top Battle Header (Walnut Wood & Gold Trim)
	var top_bar: PanelContainer = PanelContainer.new()
	top_bar.set_anchors_preset(Control.PRESET_TOP_WIDE)
	top_bar.offset_left = 16; top_bar.offset_right = -16; top_bar.offset_top = 12; top_bar.offset_bottom = 64
	top_bar.add_theme_stylebox_override("panel", UITheme.make_wood_bar(12))
	add_child(top_bar)

	var th: HBoxContainer = HBoxContainer.new()
	th.add_theme_constant_override("separation", 14)
	top_bar.add_child(th)

	var ttl: Label = Label.new()
	ttl.text = battle_title if battle_title != "" else I18n.tf("battle_dungeon_title", [GameState.dungeon_floor])
	ttl.add_theme_font_size_override("font_size", 18)
	ttl.add_theme_color_override("font_color", UITheme.GOLD_BRIGHT)
	th.add_child(ttl)

	_hud_hp_lbl = Label.new()
	_hud_hp_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_hud_hp_lbl.add_theme_color_override("font_color", UITheme.PARCHMENT)
	th.add_child(_hud_hp_lbl)

	var ret_btn: Button = Button.new()
	ret_btn.text = I18n.t("battle_btn_retreat")
	UITheme.style_button(ret_btn, UITheme.GOLD_DIM, false)
	ret_btn.pressed.connect(func():
		AudioSynth.play("click")
		GameState.apply_battle_result(false, battle_mode, 0, 0, 0, player_hp, player_mp)
		emit_signal("battle_finished")
	)
	th.add_child(ret_btn)

	# Bottom Action Bar (Warm Parchment & Wood Frame)
	var bot_bar: PanelContainer = PanelContainer.new()
	bot_bar.set_anchors_preset(Control.PRESET_BOTTOM_WIDE)
	bot_bar.offset_left = 16; bot_bar.offset_right = -16; bot_bar.offset_top = -102; bot_bar.offset_bottom = -12
	bot_bar.add_theme_stylebox_override("panel", UITheme.make_panel(UITheme.PARCHMENT, UITheme.WOOD_FRAME, 10, 10))
	add_child(bot_bar)

	var bv: VBoxContainer = VBoxContainer.new()
	bv.add_theme_constant_override("separation", 6)
	bot_bar.add_child(bv)

	var hint: Label = Label.new()
	hint.text = I18n.t("battle_controls")
	hint.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	hint.add_theme_font_size_override("font_size", 12)
	hint.add_theme_color_override("font_color", UITheme.TEXT_SUB)
	bv.add_child(hint)

	var bh: HBoxContainer = HBoxContainer.new()
	bh.alignment = BoxContainer.ALIGNMENT_CENTER
	bh.add_theme_constant_override("separation", 12)
	bv.add_child(bh)

	var atk_btn: Button = Button.new()
	atk_btn.text = I18n.t("battle_btn_atk")
	UITheme.style_button(atk_btn, UITheme.GOLD, true)
	atk_btn.pressed.connect(_do_primary_attack)
	bh.add_child(atk_btn)

	_hud_s1_btn = Button.new()
	_hud_s1_btn.text = I18n.t("battle_btn_s1")
	UITheme.style_button(_hud_s1_btn, UITheme.CYAN, true)
	_hud_s1_btn.pressed.connect(_do_skill_1)
	bh.add_child(_hud_s1_btn)

	_hud_s2_btn = Button.new()
	_hud_s2_btn.text = I18n.t("battle_btn_s2")
	UITheme.style_button(_hud_s2_btn, UITheme.CRIMSON, true)
	_hud_s2_btn.pressed.connect(_do_skill_2)
	bh.add_child(_hud_s2_btn)

	_hud_pot_btn = Button.new()
	_hud_pot_btn.text = I18n.tf("battle_btn_pot", [GameState.potions])
	UITheme.style_button(_hud_pot_btn, UITheme.EMERALD, false)
	_hud_pot_btn.pressed.connect(_do_drink_potion)
	bh.add_child(_hud_pot_btn)

	# Result Overlay Panel (hidden until battle ends)
	_result_panel = PanelContainer.new()
	_result_panel.visible = false
	_result_panel.set_anchors_preset(Control.PRESET_CENTER)
	_result_panel.offset_left = -280; _result_panel.offset_right = 280; _result_panel.offset_top = -110; _result_panel.offset_bottom = 110
	_result_panel.add_theme_stylebox_override("panel", UITheme.make_panel(UITheme.PARCHMENT, UITheme.WOOD_FRAME, 14, 22))
	add_child(_result_panel)

	var rv: VBoxContainer = VBoxContainer.new()
	rv.alignment = BoxContainer.ALIGNMENT_CENTER
	rv.add_theme_constant_override("separation", 18)
	_result_panel.add_child(rv)

	_result_lbl = Label.new()
	_result_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_result_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_result_lbl.add_theme_font_size_override("font_size", 20)
	_result_lbl.add_theme_color_override("font_color", UITheme.GOLD)
	rv.add_child(_result_lbl)

	var r_btn: Button = Button.new()
	r_btn.text = I18n.t("battle_return_btn")
	r_btn.custom_minimum_size = Vector2(260, 46)
	UITheme.style_button(r_btn, UITheme.GOLD, true)
	r_btn.pressed.connect(func():
		AudioSynth.play("coin")
		emit_signal("battle_finished")
	)
	rv.add_child(r_btn)

func _on_arena_input(event: InputEvent) -> void:
	if battle_over:
		return
	if event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
		var dir: Vector2 = (event.position - player_pos)
		if dir.length() > 4.0:
			player_facing = dir.normalized()
		_do_primary_attack()

func _process(delta: float) -> void:
	time_sec += delta
	atk_cd = maxf(0.0, atk_cd - delta)
	s1_cd = maxf(0.0, s1_cd - delta)
	s2_cd = maxf(0.0, s2_cd - delta)
	shield_timer = maxf(0.0, shield_timer - delta)

	if not battle_over:
		# WASD / Arrow movement
		var move: Vector2 = Vector2.ZERO
		if Input.is_key_pressed(KEY_W) or Input.is_key_pressed(KEY_UP):
			move.y -= 1.0
		if Input.is_key_pressed(KEY_S) or Input.is_key_pressed(KEY_DOWN):
			move.y += 1.0
		if Input.is_key_pressed(KEY_A) or Input.is_key_pressed(KEY_LEFT):
			move.x -= 1.0
		if Input.is_key_pressed(KEY_D) or Input.is_key_pressed(KEY_RIGHT):
			move.x += 1.0
		if move.length_squared() > 0.01:
			move = move.normalized()
			player_facing = move
			player_pos += move * float(GameState.get_spd()) * delta
			player_pos.x = clampf(player_pos.x, ARENA_MIN.x, ARENA_MAX.x)
			player_pos.y = clampf(player_pos.y, ARENA_MIN.y, ARENA_MAX.y)

		player_mp = mini(player_max_mp, player_mp + (1 if int(time_sec * 4.0) != int((time_sec - delta) * 4.0) else 0))

		_update_allies(delta)
		_update_enemies(delta)
		_update_projectiles(delta)

	# Animate VFX & floating damage numbers
	for i in range(vfx_rings.size() - 1, -1, -1):
		var v: Dictionary = vfx_rings[i]
		v["t"] = float(v["t"]) + delta
		if float(v["t"]) >= float(v["dur"]):
			vfx_rings.remove_at(i)

	for i in range(popups.size() - 1, -1, -1):
		var pop: Dictionary = popups[i]
		pop["t"] = float(pop["t"]) + delta
		pop["pos"] = (pop["pos"] as Vector2) + Vector2(0, -34.0 * delta)
		if float(pop["t"]) >= 0.75:
			popups.remove_at(i)

	if _hud_hp_lbl:
		_hud_hp_lbl.text = "%s: %d/%d   %s: %d/%d   %s: %d   %s: %d" % [
			I18n.t("lbl_hp"), player_hp, player_max_hp,
			I18n.t("lbl_mp"), player_mp, player_max_mp,
			I18n.t("lbl_allies"), allies.size(),
			I18n.t("lbl_enemies"), enemies.size()
		]
	if _hud_s1_btn:
		_hud_s1_btn.disabled = s1_cd > 0.0 or player_mp < 15 or battle_over
	if _hud_s2_btn:
		_hud_s2_btn.disabled = s2_cd > 0.0 or player_mp < 30 or battle_over
	if _hud_pot_btn:
		_hud_pot_btn.text = I18n.tf("battle_btn_pot", [GameState.potions])
		_hud_pot_btn.disabled = GameState.potions <= 0 or battle_over

	if _arena:
		_arena.queue_redraw()

func _unhandled_input(event: InputEvent) -> void:
	if battle_over:
		return
	if event is InputEventKey and event.pressed and not event.echo:
		if event.keycode == KEY_SPACE:
			_do_primary_attack()
		elif event.keycode == KEY_Q:
			_do_skill_1()
		elif event.keycode == KEY_E:
			_do_skill_2()
		elif event.keycode == KEY_R:
			_do_drink_potion()

func _nearest_enemy_dir(origin: Vector2) -> Vector2:
	if enemies.is_empty():
		return player_facing
	var best_d: float = 999999.0
	var best_p: Vector2 = origin + player_facing * 100.0
	for e in enemies:
		var ep: Vector2 = e["pos"]
		var d: float = origin.distance_to(ep)
		if d < best_d:
			best_d = d
			best_p = ep
	return (best_p - origin).normalized()

func _do_primary_attack() -> void:
	if atk_cd > 0.0 or battle_over:
		return
	atk_cd = 0.28
	var aim: Vector2 = _nearest_enemy_dir(player_pos)
	player_facing = aim
	if GameState.job_id == "mage":
		AudioSynth.play("magic")
		projectiles.append({
			"pos": player_pos + aim * 20.0,
			"vel": aim * 540.0,
			"dmg": int(GameState.get_mag() * 1.15),
			"from_player": true,
			"color": UITheme.CYAN,
			"r": 9.0,
			"life": 1.6
		})
	else:
		AudioSynth.play("slash")
		var range_px: float = 115.0 if GameState.job_id == "swordsman" else 95.0
		var dmg: int = int(GameState.get_atk() * (1.25 if GameState.job_id == "swordsman" else 1.15))
		vfx_rings.append({"pos": player_pos + aim * 36.0, "r0": 18.0, "r1": range_px, "t": 0.0, "dur": 0.22, "color": UITheme.GOLD})
		_damage_enemies_in_radius(player_pos + aim * 36.0, range_px, dmg)
		if GameState.job_id == "rogue":
			projectiles.append({
				"pos": player_pos + aim * 18.0,
				"vel": aim * 620.0,
				"dmg": int(GameState.get_atk() * 0.8),
				"from_player": true,
				"color": Color(0.82, 0.42, 1.0),
				"r": 7.0,
				"life": 0.85
			})

func _do_skill_1() -> void:
	if s1_cd > 0.0 or player_mp < 15 or battle_over:
		return
	player_mp -= 15
	s1_cd = 2.6
	AudioSynth.play("magic")
	var dmg: int = int((GameState.get_mag() + GameState.get_atk()) * 1.35)
	vfx_rings.append({"pos": player_pos, "r0": 24.0, "r1": 210.0, "t": 0.0, "dur": 0.36, "color": UITheme.CYAN})
	_damage_enemies_in_radius(player_pos, 210.0, dmg)

func _do_skill_2() -> void:
	if s2_cd > 0.0 or player_mp < 30 or battle_over:
		return
	player_mp -= 30
	s2_cd = 5.5
	shield_timer = 3.0
	AudioSynth.play("victory")
	var dmg: int = int((GameState.get_mag() + GameState.get_atk()) * 2.15)
	for e in enemies:
		var ep: Vector2 = e["pos"]
		vfx_rings.append({"pos": ep, "r0": 16.0, "r1": 135.0, "t": 0.0, "dur": 0.42, "color": UITheme.CRIMSON})
	_damage_enemies_in_radius(Vector2(640, 340), 900.0, dmg)

func _do_drink_potion() -> void:
	if GameState.potions <= 0 or battle_over:
		return
	GameState.potions -= 1
	var heal_amt: int = int(player_max_hp * 0.55)
	player_hp = mini(player_max_hp, player_hp + heal_amt)
	AudioSynth.play("heal")
	vfx_rings.append({"pos": player_pos, "r0": 12.0, "r1": 85.0, "t": 0.0, "dur": 0.35, "color": UITheme.EMERALD})
	popups.append({"pos": player_pos + Vector2(0, -28), "text": "+%d HP" % heal_amt, "color": UITheme.EMERALD, "t": 0.0})

func _damage_enemies_in_radius(center: Vector2, radius: float, dmg: int) -> void:
	for i in range(enemies.size() - 1, -1, -1):
		var e: Dictionary = enemies[i]
		var ep: Vector2 = e["pos"]
		if ep.distance_to(center) <= radius + float(e["radius"]):
			e["hp"] = int(e["hp"]) - dmg
			popups.append({"pos": ep + Vector2(randf_range(-14, 14), -24), "text": "-%d" % dmg, "color": UITheme.GOLD, "t": 0.0})
			if int(e["hp"]) <= 0:
				var is_boss: bool = bool(e["boss"])
				earned_gold += 85 if is_boss else 28
				earned_exp += 65 if is_boss else 24
				earned_fame += 12 if is_boss else 3
				vfx_rings.append({"pos": ep, "r0": 10.0, "r1": 72.0, "t": 0.0, "dur": 0.32, "color": UITheme.GOLD})
				enemies.remove_at(i)
	if enemies.is_empty() and not battle_over:
		_finish_battle(true)

func _update_allies(delta: float) -> void:
	for a in allies:
		var apos: Vector2 = a["pos"]
		if enemies.is_empty():
			continue
		var target: Dictionary = enemies[0]
		var best_d: float = 99999.0
		for e in enemies:
			var d: float = apos.distance_to(e["pos"])
			if d < best_d:
				best_d = d
				target = e
		var dir: Vector2 = ((target["pos"] as Vector2) - apos).normalized()
		if best_d > 140.0:
			apos += dir * 135.0 * delta
			a["pos"] = apos
		a["cd"] = float(a["cd"]) - delta
		if float(a["cd"]) <= 0.0:
			a["cd"] = 0.85
			projectiles.append({
				"pos": apos + dir * 16.0,
				"vel": dir * 420.0,
				"dmg": int(a["atk"]),
				"from_player": true,
				"color": a["color"],
				"r": 6.5,
				"life": 1.3
			})

func _update_enemies(delta: float) -> void:
	for e in enemies:
		var ep: Vector2 = e["pos"]
		var to_p: Vector2 = player_pos - ep
		var dist: float = to_p.length()
		if dist > 48.0:
			ep += to_p.normalized() * float(e["spd"]) * delta
			e["pos"] = ep
		e["cd"] = float(e["cd"]) - delta
		if float(e["cd"]) <= 0.0:
			e["cd"] = 1.45 if bool(e["boss"]) else 1.8
			if dist <= 75.0:
				_hurt_player(int(e["atk"]))
			elif bool(e["boss"]):
				projectiles.append({
					"pos": ep,
					"vel": to_p.normalized() * 310.0,
					"dmg": int(e["atk"]),
					"from_player": false,
					"color": UITheme.CRIMSON,
					"r": 8.0,
					"life": 2.2
				})

func _update_projectiles(delta: float) -> void:
	for i in range(projectiles.size() - 1, -1, -1):
		var pr: Dictionary = projectiles[i]
		pr["pos"] = (pr["pos"] as Vector2) + (pr["vel"] as Vector2) * delta
		pr["life"] = float(pr["life"]) - delta
		var ppos: Vector2 = pr["pos"]
		if float(pr["life"]) <= 0.0 or ppos.x < 40 or ppos.x > 1240 or ppos.y < 60 or ppos.y > 620:
			projectiles.remove_at(i)
			continue
		if bool(pr["from_player"]):
			var hit_idx: int = -1
			for ei in range(enemies.size()):
				var e: Dictionary = enemies[ei]
				if ppos.distance_to(e["pos"]) <= float(e["radius"]) + float(pr["r"]):
					hit_idx = ei
					break
			if hit_idx != -1:
				_damage_enemies_in_radius(enemies[hit_idx]["pos"], 4.0, int(pr["dmg"]))
				projectiles.remove_at(i)
		else:
			if ppos.distance_to(player_pos) <= 24.0 + float(pr["r"]):
				_hurt_player(int(pr["dmg"]))
				projectiles.remove_at(i)

func _hurt_player(raw_dmg: int) -> void:
	if battle_over:
		return
	var reduced: int = maxi(3, raw_dmg - int(GameState.get_def() / 2))
	if shield_timer > 0.0:
		reduced = maxi(1, int(reduced * 0.4))
	player_hp = maxi(0, player_hp - reduced)
	AudioSynth.play("hit")
	popups.append({"pos": player_pos + Vector2(0, -28), "text": "-%d" % reduced, "color": UITheme.CRIMSON, "t": 0.0})
	if player_hp <= 0:
		_finish_battle(false)

func _finish_battle(won: bool) -> void:
	battle_over = true
	victory = won
	AudioSynth.play("victory" if won else "hit")
	GameState.apply_battle_result(won, battle_mode, earned_gold, earned_exp, earned_fame, player_hp, player_mp)
	_result_lbl.text = I18n.tf("battle_victory", [earned_gold, earned_exp, earned_fame]) if won else I18n.t("battle_defeat")
	_result_panel.visible = true
	GameState.sync_web_debug({
		"battleMode": battle_mode,
		"battleOver": true,
		"victory": won,
		"enemiesLeft": enemies.size()
	})

func _draw_arena() -> void:
	var c: Control = _arena
	# 2.5D Dark Dungeon Stone Chamber / Cobblestone Town Plaza
	var floor_col: Color = Color(0.11, 0.09, 0.16, 1.0) if battle_mode == "dungeon" else Color(0.14, 0.13, 0.19, 1.0)
	var wall_col: Color = Color(0.06, 0.045, 0.095, 1.0)
	c.draw_rect(Rect2(0, 0, 1280, 720), wall_col)
	c.draw_rect(Rect2(60, 76, 1160, 526), floor_col)
	c.draw_rect(Rect2(60, 76, 1160, 526), UITheme.GOLD_DIM, false, 3.0)

	# 2.5D perspective stone tiles
	var tile_line: Color = Color(0.22, 0.18, 0.30, 0.55)
	for x in range(120, 1220, 80):
		c.draw_line(Vector2(x, 78), Vector2(x, 600), tile_line, 1.5)
	for y in range(120, 600, 54):
		c.draw_line(Vector2(62, y), Vector2(1218, y), tile_line, 1.5)

	# Glowing 2.5D Corner Torch Braziers
	var pulse: float = 0.85 + sin(time_sec * 5.0) * 0.15
	for bp in [Vector2(100, 110), Vector2(1180, 110), Vector2(100, 560), Vector2(1180, 560)]:
		c.draw_circle(bp, 76.0 * pulse, Color(1.0, 0.58, 0.18, 0.10))
		c.draw_circle(bp, 14.0, Color(0.24, 0.18, 0.28, 1.0))
		c.draw_circle(bp, 7.0 * pulse, Color(1.0, 0.72, 0.28, 0.95))

	# VFX Rings
	for v in vfx_rings:
		var u: float = clampf(float(v["t"]) / float(v["dur"]), 0.0, 1.0)
		var r: float = lerpf(float(v["r0"]), float(v["r1"]), u)
		var vc: Color = v["color"]
		vc.a = (1.0 - u) * 0.85
		c.draw_arc(v["pos"], r, 0.0, TAU, 36, vc, 4.0)

	# Depth-sorted actors (2.5D Y-sort!)
	var draw_list: Array = []
	draw_list.append({"y": player_pos.y, "kind": "player"})
	for a in allies:
		draw_list.append({"y": (a["pos"] as Vector2).y, "kind": "ally", "ref": a})
	for e in enemies:
		draw_list.append({"y": (e["pos"] as Vector2).y, "kind": "enemy", "ref": e})
	draw_list.sort_custom(func(x, y): return float(x["y"]) < float(y["y"]))

	var font: Font = theme.default_font if theme else ThemeDB.fallback_font
	for item in draw_list:
		var kind: String = str(item["kind"])
		if kind == "player":
			# Soft 2.5D contact shadow
			c.draw_circle(player_pos + Vector2(0, 18), 20.0, Color(0, 0, 0, 0.45))
			if shield_timer > 0.0:
				c.draw_arc(player_pos, 34.0, 0.0, TAU, 32, UITheme.CYAN, 3.0)
			if player_tex:
				c.draw_texture_rect(player_tex, Rect2(player_pos - Vector2(38, 52), Vector2(76, 76)), false)
			else:
				c.draw_circle(player_pos, 22.0, UITheme.GOLD)
			_draw_hp_bar(c, player_pos + Vector2(-28, -58), 56.0, float(player_hp) / float(player_max_hp), UITheme.EMERALD)
		elif kind == "ally":
			var a: Dictionary = item["ref"]
			var ap: Vector2 = a["pos"]
			c.draw_circle(ap + Vector2(0, 14), 15.0, Color(0, 0, 0, 0.42))
			c.draw_circle(ap, 16.0, a["color"])
			c.draw_arc(ap, 16.0, 0.0, TAU, 24, Color.WHITE, 2.0)
			_draw_hp_bar(c, ap + Vector2(-18, -28), 36.0, float(a["hp"]) / float(a["max_hp"]), UITheme.CYAN)
		else:
			var e: Dictionary = item["ref"]
			var ep: Vector2 = e["pos"]
			var er: float = float(e["radius"])
			c.draw_circle(ep + Vector2(0, er * 0.72), er * 0.9, Color(0, 0, 0, 0.48))
			c.draw_circle(ep, er, e["color"])
			c.draw_arc(ep, er, 0.0, TAU, 28, UITheme.GOLD if bool(e["boss"]) else Color(1, 0.8, 0.85, 0.6), 2.5)
			_draw_hp_bar(c, ep + Vector2(-er, -er - 12.0), er * 2.0, float(e["hp"]) / float(e["max_hp"]), UITheme.CRIMSON)

	# Projectiles
	for pr in projectiles:
		c.draw_circle(pr["pos"], float(pr["r"]), pr["color"])
		c.draw_circle(pr["pos"], float(pr["r"]) * 0.5, Color.WHITE)

	# Floating Damage Popups
	for pop in popups:
		c.draw_string(font, pop["pos"], str(pop["text"]), HORIZONTAL_ALIGNMENT_CENTER, -1, 16, pop["color"])

func _draw_hp_bar(c: Control, pos: Vector2, width: float, ratio: float, fill: Color) -> void:
	c.draw_rect(Rect2(pos, Vector2(width, 6.0)), Color(0.05, 0.05, 0.08, 0.85))
	c.draw_rect(Rect2(pos, Vector2(width * clampf(ratio, 0.0, 1.0), 6.0)), fill)
