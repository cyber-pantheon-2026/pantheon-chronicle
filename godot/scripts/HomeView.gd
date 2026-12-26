extends Control

signal go_to_town()
signal restart_new_game()

const ActivityOverlayScript := preload("res://scripts/ActivityOverlay.gd")

var _show_jobs: bool = false
var _activity_busy: bool = false
var _standee_rect: TextureRect = null
var _speech_lbl: Label = null
var _idle_t: float = 0.0
var _tap_bounce: float = 0.0

func _ready() -> void:
	AudioSynth.play_bgm("town")
	I18n.locale_changed.connect(_rebuild)
	GameState.state_changed.connect(_rebuild_deferred)
	_rebuild("")

func _exit_tree() -> void:
	if I18n.locale_changed.is_connected(_rebuild):
		I18n.locale_changed.disconnect(_rebuild)
	if GameState.state_changed.is_connected(_rebuild_deferred):
		GameState.state_changed.disconnect(_rebuild_deferred)

func _rebuild_deferred() -> void:
	if _activity_busy:
		return
	call_deferred("_rebuild", "")

func _process(delta: float) -> void:
	_idle_t += delta
	_tap_bounce = maxf(0.0, _tap_bounce - delta * 3.5)
	if _standee_rect and is_instance_valid(_standee_rect):
		var breathe: float = sin(_idle_t * 2.0) * 4.0
		var pop: float = sin(_tap_bounce * PI) * 14.0
		_standee_rect.offset_top = breathe - pop
		_standee_rect.offset_bottom = breathe - pop

func _get_time_tint() -> Color:
	match GameState.time_slot:
		0: return Color(1.0, 0.96, 0.86, 0.05)
		1: return Color(1.0, 1.0, 1.0, 0.0)
		2: return Color(0.96, 0.56, 0.24, 0.20)
		_: return Color(0.10, 0.12, 0.30, 0.38)

func _run_activity(kind: String, arg: Variant = null) -> void:
	if _activity_busy:
		return
	var plan: Dictionary = GameState.plan_activity(kind, arg)
	if plan.has("error"):
		if _speech_lbl and is_instance_valid(_speech_lbl):
			_speech_lbl.text = str(plan["error"])
		AudioSynth.play("hit")
		return
	_activity_busy = true
	var overlay: Control = ActivityOverlayScript.new()
	overlay.set("plan", plan)
	overlay.connect("finished", func(_res: Dictionary):
		_activity_busy = false
		_rebuild("")
	)
	add_child(overlay)
	GameState.sync_web_debug({"activityRunning": kind})

func _rebuild(_loc: String) -> void:
	for ch in get_children():
		if _activity_busy and ch.has_signal("finished"):
			continue
		ch.queue_free()

	# Warm illustrated HOME room background (graceful fallback to starting town BG)
	var bg_tex: TextureRect = TextureRect.new()
	bg_tex.set_anchors_preset(Control.PRESET_FULL_RECT)
	bg_tex.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	bg_tex.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	var home_path: String = "res://assets/backgrounds/home_room.webp"
	var fallback_path: String = "res://assets/backgrounds/%s.webp" % GameState.town_id
	var tex: Texture2D = load(home_path if ResourceLoader.exists(home_path) else fallback_path)
	if tex:
		bg_tex.texture = tex
	add_child(bg_tex)

	var time_veil: ColorRect = ColorRect.new()
	time_veil.set_anchors_preset(Control.PRESET_FULL_RECT)
	time_veil.color = _get_time_tint()
	time_veil.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(time_veil)

	# Large clickable heroine standee gracefully standing in the sunlit room (center-right)
	var st_wrap: Control = Control.new()
	st_wrap.set_anchors_preset(Control.PRESET_FULL_RECT)
	st_wrap.offset_left = 420; st_wrap.offset_right = -260
	st_wrap.offset_top = 86; st_wrap.offset_bottom = -8
	st_wrap.gui_input.connect(func(ev):
		if ev is InputEventMouseButton and ev.pressed:
			_tap_bounce = 1.0
			AudioSynth.play("click")
			if _speech_lbl and is_instance_valid(_speech_lbl):
				_speech_lbl.text = GameState.get_apostle_greeting()
	)
	add_child(st_wrap)

	_standee_rect = TextureRect.new()
	_standee_rect.set_anchors_preset(Control.PRESET_FULL_RECT)
	_standee_rect.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	_standee_rect.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	var st_tex: Texture2D = load("res://assets/standees/%s.webp" % GameState.apostle_id)
	if st_tex:
		_standee_rect.texture = st_tex
	st_wrap.add_child(_standee_rect)

	# Slim floating Top Bar (Day/Slot, Gold/Fame, Lang, Audio Mute/Volume, New Game)
	var top_bar: PanelContainer = PanelContainer.new()
	top_bar.set_anchors_preset(Control.PRESET_TOP_WIDE)
	top_bar.offset_left = 18; top_bar.offset_right = -18; top_bar.offset_top = 12; top_bar.offset_bottom = 60
	top_bar.add_theme_stylebox_override("panel", UITheme.make_glass_panel(Color(0.11, 0.08, 0.05, 0.72), Color(0.96, 0.82, 0.48, 0.72), 12, 8))
	add_child(top_bar)

	var top_h: HBoxContainer = HBoxContainer.new()
	top_h.add_theme_constant_override("separation", 8)
	top_bar.add_child(top_h)

	var loc_l: Label = Label.new()
	loc_l.text = I18n.t("loc_home") + "  ·  " + I18n.tf("lbl_day", [GameState.day]) + " " + GameState.get_time_slot_label()
	loc_l.add_theme_font_size_override("font_size", 15)
	loc_l.add_theme_color_override("font_color", UITheme.GOLD_BRIGHT)
	top_h.add_child(loc_l)

	var res_l: Label = Label.new()
	res_l.text = "%s: %d G   |   %s: %d   |   %s: %d" % [
		I18n.t("lbl_gold"), GameState.gold,
		I18n.t("lbl_fame"), GameState.fame,
		I18n.t("lbl_charm"), GameState.charm
	]
	res_l.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	res_l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	res_l.add_theme_font_size_override("font_size", 14)
	res_l.add_theme_color_override("font_color", Color(0.99, 0.96, 0.88))
	top_h.add_child(res_l)

	# BGM Mute + Volume Slider
	var mute_b: Button = Button.new()
	mute_b.text = I18n.t("btn_audio_off") if AudioSynth.muted else I18n.t("btn_audio_on")
	UITheme.style_glass_button(mute_b, Color(0.55, 0.86, 1.0), not AudioSynth.muted)
	mute_b.pressed.connect(func():
		AudioSynth.set_muted(not AudioSynth.muted)
		_rebuild("")
	)
	top_h.add_child(mute_b)

	var vol_s: HSlider = HSlider.new()
	vol_s.min_value = 0.0; vol_s.max_value = 1.0; vol_s.step = 0.05
	vol_s.value = AudioSynth.bgm_volume
	vol_s.custom_minimum_size = Vector2(72, 24)
	vol_s.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	vol_s.value_changed.connect(func(v): AudioSynth.set_bgm_volume(v))
	top_h.add_child(vol_s)

	for loc_pair in [["zh-TW", "繁中"], ["en", "EN"], ["ja", "日本語"]]:
		var lb: Button = Button.new()
		lb.text = str(loc_pair[1])
		var code: String = str(loc_pair[0])
		UITheme.style_glass_button(lb, UITheme.GOLD_BRIGHT, I18n.locale == code)
		lb.pressed.connect(func():
			AudioSynth.play("click")
			I18n.set_locale(code)
		)
		top_h.add_child(lb)

	var ng_b: Button = Button.new()
	ng_b.text = I18n.t("btn_new_game")
	UITheme.style_glass_button(ng_b, UITheme.CRIMSON, false)
	ng_b.pressed.connect(func():
		AudioSynth.play("click")
		ChronicleModals.show_reset_confirm_modal(self, func():
			emit_signal("restart_new_game")
		)
	)
	top_h.add_child(ng_b)

	# Speech Bubble floating above heroine
	var bubble: PanelContainer = PanelContainer.new()
	bubble.set_anchors_preset(Control.PRESET_TOP_LEFT)
	bubble.offset_left = 408; bubble.offset_right = 955; bubble.offset_top = 74; bubble.offset_bottom = 136
	bubble.add_theme_stylebox_override("panel", UITheme.make_bubble())
	add_child(bubble)

	_speech_lbl = Label.new()
	_speech_lbl.text = GameState.get_apostle_greeting()
	_speech_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_speech_lbl.add_theme_font_size_override("font_size", 14)
	_speech_lbl.add_theme_color_override("font_color", UITheme.INK)
	bubble.add_child(_speech_lbl)

	# LEFT SLIM TRANSLUCENT CHARACTER STATUS CARD
	var stat_card: PanelContainer = PanelContainer.new()
	stat_card.set_anchors_preset(Control.PRESET_LEFT_WIDE)
	stat_card.offset_left = 20; stat_card.offset_right = 330
	stat_card.offset_top = 76; stat_card.offset_bottom = -22
	stat_card.add_theme_stylebox_override("panel", UITheme.make_glass_panel(Color(0.11, 0.08, 0.05, 0.72), Color(0.96, 0.82, 0.48, 0.70), 14, 14))
	add_child(stat_card)

	var sv: VBoxContainer = VBoxContainer.new()
	sv.add_theme_constant_override("separation", 7)
	stat_card.add_child(sv)

	var nm_l: Label = Label.new()
	nm_l.text = GameState.player_name + "  ·  " + I18n.t("apostle_" + GameState.apostle_id)
	nm_l.add_theme_font_size_override("font_size", 17)
	nm_l.add_theme_color_override("font_color", UITheme.GOLD_BRIGHT)
	sv.add_child(nm_l)

	var cls_l: Label = Label.new()
	cls_l.text = "%s %d  ·  %s: %s" % [I18n.t("lbl_level"), GameState.level, I18n.t("lbl_class"), GameState.get_job_display()]
	cls_l.add_theme_font_size_override("font_size", 13)
	cls_l.add_theme_color_override("font_color", Color(0.94, 0.90, 0.80))
	sv.add_child(cls_l)

	var h_name: String = str(GameState.HOUSES[GameState.house_tier].get(I18n.locale, GameState.HOUSES[GameState.house_tier]["en"]))
	var house_l: Label = Label.new()
	house_l.text = I18n.t("lbl_house") + ": " + h_name
	house_l.add_theme_font_size_override("font_size", 12)
	house_l.add_theme_color_override("font_color", Color(0.84, 0.80, 0.72))
	sv.add_child(house_l)

	sv.add_child(HSeparator.new())

	_add_meter(sv, I18n.t("lbl_mood"), GameState.mood, 100, Color(0.32, 0.82, 0.54))
	_add_meter(sv, I18n.t("lbl_fatigue"), GameState.fatigue, 100, Color(0.92, 0.44, 0.32))
	_add_meter(sv, I18n.t("lbl_hp"), GameState.hp, GameState.get_max_hp(), Color(0.86, 0.28, 0.36))
	_add_meter(sv, I18n.t("lbl_mp"), GameState.mp, GameState.get_max_mp(), Color(0.34, 0.66, 0.96))

	var stats_grid: GridContainer = GridContainer.new()
	stats_grid.columns = 2
	stats_grid.add_theme_constant_override("h_separation", 10)
	stats_grid.add_theme_constant_override("v_separation", 4)
	sv.add_child(stats_grid)
	for pair in [
		[I18n.t("lbl_atk"), GameState.get_atk()],
		[I18n.t("lbl_def"), GameState.get_def()],
		[I18n.t("lbl_mag"), GameState.get_mag()],
		[I18n.t("lbl_spd"), GameState.get_spd()],
		[I18n.t("lbl_charm"), GameState.charm],
		[I18n.t("lbl_prosperity"), GameState.town_prosperity]
	]:
		var sl: Label = Label.new()
		sl.text = "%s: %d" % [str(pair[0]), int(pair[1])]
		sl.add_theme_font_size_override("font_size", 13)
		sl.add_theme_color_override("font_color", Color(0.98, 0.94, 0.86))
		stats_grid.add_child(sl)

	var spacer: Control = Control.new()
	spacer.size_flags_vertical = Control.SIZE_EXPAND_FILL
	sv.add_child(spacer)

	# House Upgrade shortcut
	if GameState.house_tier < GameState.HOUSES.size() - 1:
		var nxt: Dictionary = GameState.HOUSES[GameState.house_tier + 1]
		var ub: Button = Button.new()
		ub.text = I18n.tf("house_upgrade", [int(nxt["cost"])])
		ub.disabled = GameState.gold < int(nxt["cost"])
		UITheme.style_glass_button(ub, UITheme.GOLD_BRIGHT, false)
		ub.pressed.connect(func(): _run_activity("home_upgrade"))
		sv.add_child(ub)
	else:
		var ml: Label = Label.new()
		ml.text = "* " + I18n.t("house_max")
		ml.add_theme_font_size_override("font_size", 12)
		ml.add_theme_color_override("font_color", UITheme.GOLD_BRIGHT)
		sv.add_child(ml)

	# Quest & CG Gallery row inside bottom of status card
	var util_h: HBoxContainer = HBoxContainer.new()
	util_h.add_theme_constant_override("separation", 6)
	sv.add_child(util_h)

	var claim_n: int = GameState.get_claimable_quest_count()
	var qb: Button = Button.new()
	qb.text = I18n.t("btn_quests") + ((" (%d!)" % claim_n) if claim_n > 0 else "")
	qb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	UITheme.style_glass_button(qb, UITheme.GOLD_BRIGHT if claim_n > 0 else Color(0.55, 0.84, 0.98), claim_n > 0)
	qb.pressed.connect(func():
		AudioSynth.play("click")
		ChronicleModals.show_quest_modal(self, func(): _rebuild(""))
	)
	util_h.add_child(qb)

	var gb: Button = Button.new()
	gb.text = I18n.t("btn_gallery") + " (%d)" % GameState.unlocked_cgs.size()
	gb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	UITheme.style_glass_button(gb, Color(0.86, 0.64, 0.98), false)
	gb.pressed.connect(func():
		AudioSynth.play("click")
		ChronicleModals.show_cg_gallery_modal(self)
	)
	util_h.add_child(gb)

	# RIGHT SLIM ACTION MENU: Go Out CTA + Rest + Multiple Part-Time Jobs!
	var act_panel: PanelContainer = PanelContainer.new()
	act_panel.set_anchors_preset(Control.PRESET_RIGHT_WIDE)
	act_panel.offset_left = -282; act_panel.offset_right = -20
	act_panel.offset_top = 152; act_panel.offset_bottom = -22
	act_panel.add_theme_stylebox_override("panel", UITheme.make_glass_panel(Color(0.11, 0.08, 0.05, 0.72), Color(0.96, 0.82, 0.48, 0.70), 14, 14))
	add_child(act_panel)

	var av: VBoxContainer = VBoxContainer.new()
	av.add_theme_constant_override("separation", 10)
	act_panel.add_child(av)

	var go_out_b: Button = Button.new()
	go_out_b.text = I18n.t("btn_go_out") + "  >>"
	go_out_b.custom_minimum_size = Vector2(0, 58)
	go_out_b.add_theme_font_size_override("font_size", 20)
	UITheme.style_glass_button(go_out_b, UITheme.GOLD_BRIGHT, true)
	go_out_b.pressed.connect(func():
		AudioSynth.play("click")
		emit_signal("go_to_town")
	)
	av.add_child(go_out_b)

	var rest_b: Button = Button.new()
	rest_b.text = I18n.t("house_rest")
	rest_b.custom_minimum_size = Vector2(0, 44)
	UITheme.style_glass_button(rest_b, UITheme.EMERALD_LIGHT, false)
	rest_b.pressed.connect(func(): _run_activity("home_rest"))
	av.add_child(rest_b)

	var job_toggle: Button = Button.new()
	job_toggle.text = I18n.t("btn_part_time") + ("  [-]" if _show_jobs else "  [+]")
	job_toggle.custom_minimum_size = Vector2(0, 44)
	UITheme.style_glass_button(job_toggle, Color(0.98, 0.76, 0.40), _show_jobs)
	job_toggle.pressed.connect(func():
		AudioSynth.play("click")
		_show_jobs = not _show_jobs
		_rebuild("")
	)
	av.add_child(job_toggle)

	if _show_jobs:
		var j_scroll: ScrollContainer = ScrollContainer.new()
		j_scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
		av.add_child(j_scroll)
		var jv: VBoxContainer = VBoxContainer.new()
		jv.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		jv.add_theme_constant_override("separation", 6)
		j_scroll.add_child(jv)
		for jid in ["pt_cafe", "pt_library", "pt_smith", "pt_harbor"]:
			var jb: Button = Button.new()
			jb.text = I18n.t(jid) + "\n" + I18n.t(jid + "_desc")
			jb.alignment = HORIZONTAL_ALIGNMENT_LEFT
			jb.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
			jb.custom_minimum_size = Vector2(0, 52)
			jb.add_theme_font_size_override("font_size", 12)
			UITheme.style_glass_button(jb, Color(0.96, 0.80, 0.44), false)
			jb.pressed.connect(func(): _run_activity(jid))
			jv.add_child(jb)
	else:
		var hint_sp: Control = Control.new()
		hint_sp.size_flags_vertical = Control.SIZE_EXPAND_FILL
		av.add_child(hint_sp)
		var note_l: Label = Label.new()
		note_l.text = I18n.t("house_rest_sub")
		note_l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		note_l.add_theme_font_size_override("font_size", 12)
		note_l.add_theme_color_override("font_color", Color(0.90, 0.86, 0.78))
		av.add_child(note_l)

func _add_meter(parent: VBoxContainer, label_txt: String, val: int, max_val: int, fill_col: Color) -> void:
	var h: HBoxContainer = HBoxContainer.new()
	h.add_theme_constant_override("separation", 6)
	parent.add_child(h)
	var l: Label = Label.new()
	l.text = label_txt
	l.custom_minimum_size = Vector2(44, 0)
	l.add_theme_font_size_override("font_size", 12)
	l.add_theme_color_override("font_color", Color(0.94, 0.90, 0.80))
	h.add_child(l)
	var bg: Panel = Panel.new()
	bg.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	bg.custom_minimum_size = Vector2(0, 14)
	var sb: StyleBoxFlat = StyleBoxFlat.new()
	sb.bg_color = Color(0.08, 0.06, 0.05, 0.85)
	sb.set_corner_radius_all(6)
	bg.add_theme_stylebox_override("panel", sb)
	h.add_child(bg)
	var f: ColorRect = ColorRect.new()
	f.color = fill_col
	f.set_anchors_preset(Control.PRESET_LEFT_WIDE)
	f.offset_left = 2; f.offset_top = 2; f.offset_bottom = -2
	f.anchor_right = clampf(float(val) / maxf(1.0, float(max_val)), 0.0, 1.0)
	bg.add_child(f)
	var vl: Label = Label.new()
	vl.text = "%d" % val
	vl.custom_minimum_size = Vector2(36, 0)
	vl.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	vl.add_theme_font_size_override("font_size", 12)
	vl.add_theme_color_override("font_color", Color(0.99, 0.96, 0.88))
	h.add_child(vl)
