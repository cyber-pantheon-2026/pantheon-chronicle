extends Control

signal back_to_title()

const ActivityOverlayScript := preload("res://scripts/ActivityOverlay.gd")

var active_tab: String = "street" # street | shop | market | home | guild
var show_diary: bool = false
var _status_label: Label = null
var _day_badge: Label = null
var _mood_bar: ColorRect = null
var _fatigue_bar: ColorRect = null
var _speech_lbl: Label = null
var _standee_rect: TextureRect = null
var _stats_label: Label = null
var _tab_content: VBoxContainer = null
var _shop_timer_label: Label = null
var _collect_btn: Button = null
var _activity_busy: bool = false
var _idle_t: float = 0.0
var _tap_bounce: float = 0.0

func _ready() -> void:
	I18n.locale_changed.connect(_full_rebuild)
	GameState.state_changed.connect(_on_state_changed)
	_full_rebuild("")

func _exit_tree() -> void:
	if I18n.locale_changed.is_connected(_full_rebuild):
		I18n.locale_changed.disconnect(_full_rebuild)
	if GameState.state_changed.is_connected(_on_state_changed):
		GameState.state_changed.disconnect(_on_state_changed)

func _process(delta: float) -> void:
	_idle_t += delta
	_tap_bounce = maxf(0.0, _tap_bounce - delta * 3.5)
	if _standee_rect and is_instance_valid(_standee_rect):
		var breathe: float = sin(_idle_t * 2.1) * 3.5
		var pop: float = sin(_tap_bounce * PI) * 14.0
		_standee_rect.position.y = breathe - pop

func _on_state_changed() -> void:
	if _status_label and is_instance_valid(_status_label):
		_status_label.text = _format_resources()
	if _day_badge and is_instance_valid(_day_badge):
		_day_badge.text = I18n.tf("lbl_day", [GameState.day]) + " · " + GameState.get_time_slot_label()
	if _mood_bar and is_instance_valid(_mood_bar):
		_mood_bar.anchor_right = float(GameState.mood) / 100.0
	if _fatigue_bar and is_instance_valid(_fatigue_bar):
		_fatigue_bar.anchor_right = float(GameState.fatigue) / 100.0
	if _stats_label and is_instance_valid(_stats_label):
		_stats_label.text = _format_stats_text()
	if _shop_timer_label and is_instance_valid(_shop_timer_label):
		if GameState.restock_timer > 0.0:
			_shop_timer_label.text = I18n.tf("shop_restock_wait", [int(ceilf(GameState.restock_timer))])
		else:
			_shop_timer_label.text = I18n.t("shop_restock_ready")
	if _collect_btn and is_instance_valid(_collect_btn):
		_collect_btn.text = I18n.tf("shop_collect", [GameState.pending_revenue])
		_collect_btn.disabled = GameState.pending_revenue <= 0

func _get_time_tint() -> Color:
	match GameState.time_slot:
		0: return Color(1.0, 0.96, 0.86, 0.08)   # Morning warm glow
		1: return Color(1.0, 1.0, 1.0, 0.0)      # Bright noon
		2: return Color(0.96, 0.56, 0.24, 0.24)  # Golden dusk
		_: return Color(0.12, 0.14, 0.34, 0.42)  # Starry night

func _format_resources() -> String:
	return "%s: %d G   |   %s: %d   |   %s: %d   |   %s: %d" % [
		I18n.t("lbl_gold"), GameState.gold,
		I18n.t("lbl_fame"), GameState.fame,
		I18n.t("lbl_prosperity"), GameState.town_prosperity,
		I18n.t("lbl_ingredients"), GameState.ingredients
	]

func _format_stats_text() -> String:
	var w_name: String = str(GameState.WEAPONS[GameState.weapon_tier].get(I18n.locale, GameState.WEAPONS[GameState.weapon_tier]["en"]))
	var a_name: String = str(GameState.ARMORS[GameState.armor_tier].get(I18n.locale, GameState.ARMORS[GameState.armor_tier]["en"]))
	var h_name: String = str(GameState.HOUSES[GameState.house_tier].get(I18n.locale, GameState.HOUSES[GameState.house_tier]["en"]))
	return "%s %d/%d   %s %d/%d\n%s %d  %s %d  %s %d  %s %d\n%s: %s  |  %s: %s\n%s: %s  |  %s: %d" % [
		I18n.t("lbl_hp"), GameState.hp, GameState.get_max_hp(),
		I18n.t("lbl_mp"), GameState.mp, GameState.get_max_mp(),
		I18n.t("lbl_atk"), GameState.get_atk(),
		I18n.t("lbl_def"), GameState.get_def(),
		I18n.t("lbl_mag"), GameState.get_mag(),
		I18n.t("lbl_spd"), GameState.get_spd(),
		I18n.t("lbl_weapon"), w_name,
		I18n.t("lbl_armor"), a_name,
		I18n.t("lbl_house"), h_name,
		I18n.t("lbl_potions"), GameState.potions
	]

func _run_activity(kind: String, arg: Variant = null) -> void:
	if _activity_busy:
		return
	var plan: Dictionary = GameState.plan_activity(kind, arg)
	if plan.has("error"):
		GameState.add_log(str(plan["error"]))
		if _speech_lbl and is_instance_valid(_speech_lbl):
			_speech_lbl.text = str(plan["error"])
		_tap_bounce = 1.0
		AudioSynth.play("hit")
		return
	_activity_busy = true
	var overlay: Control = ActivityOverlayScript.new()
	overlay.set("plan", plan)
	overlay.connect("finished", func(res: Dictionary):
		_activity_busy = false
		if bool(res.get("triggerDuel", false)):
			GameState.start_rival_duel()
		else:
			_full_rebuild("")
	)
	add_child(overlay)
	GameState.sync_web_debug({"activityRunning": kind})

func _full_rebuild(_loc: String) -> void:
	_shop_timer_label = null
	_collect_btn = null
	for ch in get_children():
		if _activity_busy and ch.has_signal("finished"):
			continue
		ch.queue_free()

	# 1. Illustrated Fantasy Town Background + Dynamic Morning/Noon/Dusk/Night Tint
	var bg_tex: TextureRect = TextureRect.new()
	bg_tex.set_anchors_preset(Control.PRESET_FULL_RECT)
	bg_tex.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	bg_tex.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	var t_bg: Texture2D = load("res://assets/backgrounds/%s.webp" % GameState.town_id)
	if t_bg:
		bg_tex.texture = t_bg
	add_child(bg_tex)

	var time_veil: ColorRect = ColorRect.new()
	time_veil.set_anchors_preset(Control.PRESET_FULL_RECT)
	time_veil.color = _get_time_tint()
	time_veil.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(time_veil)

	var margin: MarginContainer = MarginContainer.new()
	margin.set_anchors_preset(Control.PRESET_FULL_RECT)
	margin.add_theme_constant_override("margin_left", 16)
	margin.add_theme_constant_override("margin_right", 16)
	margin.add_theme_constant_override("margin_top", 12)
	margin.add_theme_constant_override("margin_bottom", 12)
	add_child(margin)

	var root_v: VBoxContainer = VBoxContainer.new()
	root_v.add_theme_constant_override("separation", 10)
	margin.add_child(root_v)

	# 2. Top Walnut Wood & Gold Status Bar
	var top_bar: PanelContainer = PanelContainer.new()
	top_bar.add_theme_stylebox_override("panel", UITheme.make_wood_bar(12))
	root_v.add_child(top_bar)

	var top_h: HBoxContainer = HBoxContainer.new()
	top_h.add_theme_constant_override("separation", 10)
	top_bar.add_child(top_h)

	var day_pill: PanelContainer = PanelContainer.new()
	day_pill.add_theme_stylebox_override("panel", UITheme.make_panel(UITheme.GOLD, UITheme.GOLD_BRIGHT, 8, 6))
	top_h.add_child(day_pill)

	_day_badge = Label.new()
	_day_badge.text = I18n.tf("lbl_day", [GameState.day]) + " · " + GameState.get_time_slot_label()
	_day_badge.add_theme_font_size_override("font_size", 15)
	_day_badge.add_theme_color_override("font_color", UITheme.INK)
	day_pill.add_child(_day_badge)

	_status_label = Label.new()
	_status_label.text = _format_resources()
	_status_label.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_status_label.add_theme_font_size_override("font_size", 14)
	_status_label.add_theme_color_override("font_color", UITheme.GOLD_BRIGHT)
	top_h.add_child(_status_label)

	for loc_pair in [["zh-TW", "繁中"], ["en", "EN"], ["ja", "日本語"]]:
		var lb: Button = Button.new()
		lb.text = str(loc_pair[1])
		var code: String = str(loc_pair[0])
		UITheme.style_button(lb, UITheme.GOLD_BRIGHT, I18n.locale == code)
		lb.pressed.connect(func():
			AudioSynth.play("click")
			I18n.set_locale(code)
		)
		top_h.add_child(lb)

	var diary_btn: Button = Button.new()
	diary_btn.text = I18n.t("btn_close") if show_diary else I18n.t("btn_diary")
	UITheme.style_button(diary_btn, UITheme.SAPPHIRE, show_diary)
	diary_btn.pressed.connect(func():
		AudioSynth.play("click")
		show_diary = not show_diary
		_full_rebuild("")
	)
	top_h.add_child(diary_btn)

	var save_btn: Button = Button.new()
	save_btn.text = I18n.t("btn_save")
	UITheme.style_button(save_btn, UITheme.EMERALD, true)
	save_btn.pressed.connect(func():
		AudioSynth.play("coin")
		GameState.save_game()
		GameState.add_log(I18n.t("msg_saved"))
		if _speech_lbl: _speech_lbl.text = I18n.t("msg_saved")
	)
	top_h.add_child(save_btn)

	var title_btn: Button = Button.new()
	title_btn.text = I18n.t("btn_title")
	UITheme.style_button(title_btn, UITheme.WOOD_LIGHT, false)
	title_btn.pressed.connect(func():
		AudioSynth.play("click")
		GameState.save_game()
		emit_signal("back_to_title")
	)
	top_h.add_child(title_btn)

	# 3. BODY: Left Heroine Stage (BIG Standee + Bubble + Parchment Stat Card) | Right Schedule Board
	var body_h: HBoxContainer = HBoxContainer.new()
	body_h.size_flags_vertical = Control.SIZE_EXPAND_FILL
	body_h.add_theme_constant_override("separation", 16)
	root_v.add_child(body_h)

	# LEFT STAGE — Princess Maker 4 Resident AI Girl Standee!
	var stage_v: VBoxContainer = VBoxContainer.new()
	stage_v.custom_minimum_size = Vector2(415, 0)
	stage_v.add_theme_constant_override("separation", 6)
	body_h.add_child(stage_v)

	var bubble: PanelContainer = PanelContainer.new()
	bubble.add_theme_stylebox_override("panel", UITheme.make_bubble())
	stage_v.add_child(bubble)

	_speech_lbl = Label.new()
	_speech_lbl.text = GameState.get_apostle_greeting()
	_speech_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_speech_lbl.add_theme_font_size_override("font_size", 14)
	_speech_lbl.add_theme_color_override("font_color", UITheme.INK)
	bubble.add_child(_speech_lbl)

	# Clickable big transparent standee right over the town street!
	var standee_wrap: Control = Control.new()
	standee_wrap.size_flags_vertical = Control.SIZE_EXPAND_FILL
	standee_wrap.gui_input.connect(func(ev):
		if ev is InputEventMouseButton and ev.pressed:
			_tap_bounce = 1.0
			AudioSynth.play("click")
			_speech_lbl.text = GameState.get_apostle_greeting()
	)
	stage_v.add_child(standee_wrap)

	_standee_rect = TextureRect.new()
	_standee_rect.set_anchors_preset(Control.PRESET_FULL_RECT)
	_standee_rect.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	_standee_rect.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	var st_tex: Texture2D = load("res://assets/standees/%s.webp" % GameState.apostle_id)
	if st_tex:
		_standee_rect.texture = st_tex
	standee_wrap.add_child(_standee_rect)

	# Compact Parchment Stats & Condition Card underneath standee
	var stat_card: PanelContainer = PanelContainer.new()
	stat_card.add_theme_stylebox_override("panel", UITheme.make_panel(UITheme.PARCHMENT, UITheme.WOOD_FRAME, 12, 10))
	stage_v.add_child(stat_card)

	var sv: VBoxContainer = VBoxContainer.new()
	sv.add_theme_constant_override("separation", 5)
	stat_card.add_child(sv)

	var head_row: HBoxContainer = HBoxContainer.new()
	sv.add_child(head_row)

	var name_l: Label = Label.new()
	name_l.text = "%s  ·  %s Lv.%d" % [I18n.t("apostle_" + GameState.apostle_id), I18n.t("job_" + GameState.job_id), GameState.level]
	name_l.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	name_l.add_theme_font_size_override("font_size", 15)
	name_l.add_theme_color_override("font_color", UITheme.WOOD_FRAME)
	head_row.add_child(name_l)

	var story_b: Button = Button.new()
	story_b.text = I18n.t("story_done") if GameState.story_chapter_done else I18n.t("btn_story_event")
	story_b.disabled = GameState.story_chapter_done
	UITheme.style_button(story_b, UITheme.GOLD, not GameState.story_chapter_done)
	story_b.pressed.connect(func(): _run_activity("evt_story"))
	head_row.add_child(story_b)

	# Mood & Fatigue bars
	var cond_h: HBoxContainer = HBoxContainer.new()
	cond_h.add_theme_constant_override("separation", 10)
	sv.add_child(cond_h)

	var mood_res: Dictionary = _make_mini_bar(I18n.t("lbl_mood"), float(GameState.mood) / 100.0, UITheme.EMERALD_LIGHT)
	cond_h.add_child(mood_res["wrap"] as Control)
	_mood_bar = mood_res["fill"] as ColorRect

	var fat_res: Dictionary = _make_mini_bar(I18n.t("lbl_fatigue"), float(GameState.fatigue) / 100.0, UITheme.CRIMSON)
	cond_h.add_child(fat_res["wrap"] as Control)
	_fatigue_bar = fat_res["fill"] as ColorRect

	_stats_label = Label.new()
	_stats_label.text = _format_stats_text()
	_stats_label.add_theme_font_size_override("font_size", 12)
	_stats_label.add_theme_color_override("font_color", UITheme.INK)
	sv.add_child(_stats_label)

	# RIGHT SIDE: Tabs + Parchment Schedule / Diary Board
	var right_v: VBoxContainer = VBoxContainer.new()
	right_v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	right_v.add_theme_constant_override("separation", 8)
	body_h.add_child(right_v)

	var tabs_row: HBoxContainer = HBoxContainer.new()
	tabs_row.add_theme_constant_override("separation", 6)
	right_v.add_child(tabs_row)

	for td in [
		["street", "tab_street", UITheme.GOLD],
		["shop", "tab_shop", UITheme.EMERALD],
		["market", "tab_market", UITheme.SAPPHIRE],
		["home", "tab_home", UITheme.AMBER],
		["guild", "tab_guild", UITheme.CRIMSON]
	]:
		var tid: String = str(td[0])
		var tb: Button = Button.new()
		tb.text = I18n.t(str(td[1]))
		tb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		UITheme.style_button(tb, td[2] as Color, active_tab == tid and not show_diary)
		tb.pressed.connect(func():
			AudioSynth.play("click")
			show_diary = false
			active_tab = tid
			_full_rebuild("")
		)
		tabs_row.add_child(tb)

	var content_panel: PanelContainer = PanelContainer.new()
	content_panel.size_flags_vertical = Control.SIZE_EXPAND_FILL
	content_panel.add_theme_stylebox_override("panel", UITheme.make_panel(UITheme.PARCHMENT, UITheme.WOOD_FRAME, 14, 16))
	right_v.add_child(content_panel)

	var c_scroll: ScrollContainer = ScrollContainer.new()
	c_scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	c_scroll.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	content_panel.add_child(c_scroll)

	_tab_content = VBoxContainer.new()
	_tab_content.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_tab_content.add_theme_constant_override("separation", 10)
	c_scroll.add_child(_tab_content)

	if show_diary:
		_build_diary_panel()
	else:
		match active_tab:
			"street": _build_street_tab()
			"shop": _build_shop_tab()
			"market": _build_market_tab()
			"home": _build_home_tab()
			"guild": _build_guild_tab()

	GameState.sync_web_debug({"tab": active_tab})

func _make_mini_bar(label_txt: String, ratio: float, fill_col: Color) -> Dictionary:
	var h: HBoxContainer = HBoxContainer.new()
	h.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	h.add_theme_constant_override("separation", 6)
	var l: Label = Label.new()
	l.text = label_txt
	l.add_theme_font_size_override("font_size", 12)
	l.add_theme_color_override("font_color", UITheme.INK_SOFT)
	h.add_child(l)
	var bg: Panel = Panel.new()
	bg.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	bg.custom_minimum_size = Vector2(70, 14)
	var sb: StyleBoxFlat = StyleBoxFlat.new()
	sb.bg_color = UITheme.PARCHMENT_DARK
	sb.border_color = UITheme.WOOD_FRAME
	sb.set_border_width_all(1)
	sb.set_corner_radius_all(6)
	bg.add_theme_stylebox_override("panel", sb)
	h.add_child(bg)
	var fill: ColorRect = ColorRect.new()
	fill.color = fill_col
	fill.set_anchors_preset(Control.PRESET_LEFT_WIDE)
	fill.offset_left = 2; fill.offset_top = 2; fill.offset_bottom = -2
	fill.anchor_right = clampf(ratio, 0.0, 1.0)
	bg.add_child(fill)
	return {"wrap": h, "fill": fill}

func _add_header(text: String, col: Color = UITheme.WOOD_FRAME) -> void:
	var l: Label = Label.new()
	l.text = text
	l.add_theme_font_size_override("font_size", 19)
	l.add_theme_color_override("font_color", col)
	_tab_content.add_child(l)

func _add_action_card(title: String, desc: String, btn_txt: String, accent: Color, disabled: bool, cb: Callable) -> void:
	var card: PanelContainer = PanelContainer.new()
	card.add_theme_stylebox_override("panel", UITheme.make_panel(UITheme.PARCHMENT_CARD, accent.darkened(0.15), 10, 10))
	_tab_content.add_child(card)
	var row: HBoxContainer = HBoxContainer.new()
	row.add_theme_constant_override("separation", 10)
	card.add_child(row)
	var v: VBoxContainer = VBoxContainer.new()
	v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	row.add_child(v)
	var tl: Label = Label.new()
	tl.text = title
	tl.add_theme_font_size_override("font_size", 15)
	tl.add_theme_color_override("font_color", UITheme.INK)
	v.add_child(tl)
	if desc != "":
		var dl: Label = Label.new()
		dl.text = desc
		dl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		dl.add_theme_font_size_override("font_size", 12)
		dl.add_theme_color_override("font_color", UITheme.INK_SOFT)
		v.add_child(dl)
	var b: Button = Button.new()
	b.text = btn_txt
	b.disabled = disabled
	b.custom_minimum_size = Vector2(148, 38)
	UITheme.style_button(b, accent, not disabled)
	b.pressed.connect(cb)
	row.add_child(b)

func _build_diary_panel() -> void:
	_add_header(I18n.t("btn_diary"), UITheme.WOOD_FRAME)
	for entry in GameState.recent_logs:
		var card: PanelContainer = PanelContainer.new()
		card.add_theme_stylebox_override("panel", UITheme.make_panel(UITheme.PARCHMENT_SOFT, UITheme.GOLD_DIM, 8, 8))
		_tab_content.add_child(card)
		var l: Label = Label.new()
		l.text = entry
		l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		l.add_theme_font_size_override("font_size", 13)
		l.add_theme_color_override("font_color", UITheme.INK)
		card.add_child(l)

func _build_street_tab() -> void:
	_add_header(I18n.t("town_" + GameState.town_id) + " — " + I18n.t("tab_street"), UITheme.WOOD_FRAME)
	var desc: Label = Label.new()
	desc.text = I18n.t("town_desc_" + GameState.town_id)
	desc.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	desc.add_theme_color_override("font_color", UITheme.INK_SOFT)
	_tab_content.add_child(desc)

	_add_action_card(I18n.t("evt_lost_child"), I18n.t("act_cost_slot"), I18n.t("act_go"), UITheme.EMERALD, false, func(): _run_activity("evt_lost_child"))
	_add_action_card(I18n.t("evt_civic_aid"), I18n.t("act_cost_slot"), I18n.t("act_go"), UITheme.SAPPHIRE, false, func(): _run_activity("evt_civic_aid"))
	_add_action_card(I18n.t("evt_train"), I18n.t("act_cost_slot"), I18n.t("act_train"), UITheme.AMBER, false, func(): _run_activity("evt_train"))
	_add_action_card(I18n.t("evt_steal"), I18n.t("act_cost_slot"), I18n.t("act_sneak"), UITheme.CRIMSON, false, func(): _run_activity("evt_steal"))
	_add_action_card(I18n.t("evt_duel"), I18n.t("battle_duel_title"), I18n.t("act_duel"), UITheme.CRIMSON, false, func(): GameState.start_rival_duel())

func _build_shop_tab() -> void:
	if GameState.shop_type == "":
		_add_header(I18n.t("shop_choose_title"), UITheme.EMERALD)
		for st in ["cafe", "bistro", "bakery"]:
			var st_key: String = str(st)
			_add_action_card(
				I18n.t("shop_" + st_key),
				I18n.tf("shop_open_btn", [120]),
				I18n.t("act_go"),
				UITheme.EMERALD, GameState.gold < 120,
				func(): _run_activity("shop_open", st_key)
			)
		return

	_add_header(I18n.t("shop_" + GameState.shop_type) + " — " + GameState.get_current_recipe_name(), UITheme.EMERALD)
	var info: Label = Label.new()
	info.text = "Recipes Lv.%d/5  |  Staff %d/4  |  Price %d G  |  %s: %d" % [
		GameState.shop_recipes, GameState.shop_staff, GameState.get_sale_price(),
		I18n.t("lbl_ingredients"), GameState.ingredients
	]
	info.add_theme_color_override("font_color", UITheme.SAPPHIRE)
	_tab_content.add_child(info)

	_shop_timer_label = Label.new()
	_shop_timer_label.text = I18n.tf("shop_restock_wait", [int(ceilf(GameState.restock_timer))]) if GameState.restock_timer > 0.0 else I18n.t("shop_restock_ready")
	_shop_timer_label.add_theme_color_override("font_color", UITheme.INK_SOFT)
	_tab_content.add_child(_shop_timer_label)

	_add_action_card(I18n.t("shop_shift"), I18n.t("act_cost_slot"), I18n.t("act_shift"), UITheme.GOLD, GameState.ingredients < 2, func(): _run_activity("shop_shift"))

	_collect_btn = Button.new()
	_collect_btn.text = I18n.tf("shop_collect", [GameState.pending_revenue])
	_collect_btn.disabled = GameState.pending_revenue <= 0
	UITheme.style_button(_collect_btn, UITheme.GOLD, GameState.pending_revenue > 0)
	_collect_btn.pressed.connect(func():
		GameState.collect_revenue()
		_full_rebuild("")
	)
	_tab_content.add_child(_collect_btn)

	var r_cost: int = GameState.get_restock_cost()
	_add_action_card(I18n.tf("shop_restock", [r_cost]), I18n.t("act_cost_slot"), I18n.t("act_restock"), UITheme.CYAN, GameState.gold < r_cost, func(): _run_activity("shop_restock"))

	var d_cost: int = 80 + GameState.shop_recipes * 65
	_add_action_card(I18n.tf("shop_develop", [d_cost]), I18n.t("act_cost_slot"), I18n.t("act_develop"), UITheme.EMERALD, GameState.shop_recipes >= 5 or GameState.gold < d_cost, func(): _run_activity("shop_develop"))

	var h_cost: int = 110 + GameState.shop_staff * 95
	_add_action_card(I18n.tf("shop_hire", [h_cost]), I18n.t("act_cost_slot"), I18n.t("act_hire"), UITheme.SAPPHIRE, GameState.shop_staff >= 4 or GameState.gold < h_cost, func(): _run_activity("shop_hire"))

func _build_market_tab() -> void:
	_add_header(I18n.t("market_potions"), UITheme.SAPPHIRE)
	_add_action_card(I18n.t("lbl_potions") + " x1", "+55% HP", I18n.tf("btn_buy", [35]), UITheme.EMERALD, GameState.gold < 35, func():
		GameState.buy_potion(1); _full_rebuild("")
	)
	var unit: int = maxi(5, GameState.market_ingredient_price - (2 if GameState.apostle_id == "deepseek" else 0))
	_add_action_card(I18n.t("lbl_ingredients") + " x5", "%d G / unit" % unit, I18n.tf("btn_buy", [unit * 5]), UITheme.CYAN, GameState.gold < unit * 5, func():
		GameState.buy_direct_ingredients(5); _full_rebuild("")
	)
	_add_header(I18n.t("market_weapons"), UITheme.AMBER)
	for i in range(1, GameState.WEAPONS.size()):
		var w: Dictionary = GameState.WEAPONS[i]
		var owned: bool = GameState.weapon_tier >= i
		var w_idx: int = i
		_add_action_card(
			str(w.get(I18n.locale, w["en"])),
			"+%d ATK / +%d MAG" % [int(w["atk"]), int(w["mag"])],
			I18n.t("btn_owned") if owned else I18n.tf("btn_buy", [int(w["cost"])]),
			UITheme.GOLD, owned or GameState.gold < int(w["cost"]),
			func():
				if GameState.buy_weapon(w_idx): _full_rebuild("")
		)
	_add_header(I18n.t("market_armors"), UITheme.SAPPHIRE)
	for i in range(1, GameState.ARMORS.size()):
		var a: Dictionary = GameState.ARMORS[i]
		var owned: bool = GameState.armor_tier >= i
		var a_idx: int = i
		_add_action_card(
			str(a.get(I18n.locale, a["en"])),
			"+%d DEF / +%d HP" % [int(a["def"]), int(a["hp"])],
			I18n.t("btn_owned") if owned else I18n.tf("btn_buy", [int(a["cost"])]),
			UITheme.SAPPHIRE, owned or GameState.gold < int(a["cost"]),
			func():
				if GameState.buy_armor(a_idx): _full_rebuild("")
		)

func _build_home_tab() -> void:
	var cur: Dictionary = GameState.HOUSES[GameState.house_tier]
	_add_header(I18n.t("lbl_house") + "：" + str(cur.get(I18n.locale, cur["en"])), UITheme.WOOD_FRAME)
	var b_lbl: Label = Label.new()
	b_lbl.text = "+%d Max HP   |   +%d ATK/MAG/DEF" % [int(cur["bonus_hp"]), int(cur["bonus_stat"])]
	b_lbl.add_theme_color_override("font_color", UITheme.EMERALD)
	_tab_content.add_child(b_lbl)

	_add_action_card(I18n.t("house_rest"), I18n.t("house_rest_sub"), I18n.t("act_rest"), UITheme.EMERALD, false, func(): _run_activity("home_rest"))
	if GameState.house_tier < GameState.HOUSES.size() - 1:
		var nxt: Dictionary = GameState.HOUSES[GameState.house_tier + 1]
		var n_cost: int = int(nxt["cost"])
		_add_action_card(
			str(nxt.get(I18n.locale, nxt["en"])),
			I18n.tf("house_upgrade", [n_cost]),
			I18n.t("act_move_in"), UITheme.GOLD, GameState.gold < n_cost,
			func(): _run_activity("home_upgrade")
		)
	else:
		var mx: Label = Label.new()
		mx.text = I18n.t("house_max")
		mx.add_theme_color_override("font_color", UITheme.GOLD)
		_tab_content.add_child(mx)

func _build_guild_tab() -> void:
	_add_header(I18n.tf("guild_party_title", [GameState.party.size()]), UITheme.CRIMSON)
	var enter_btn: Button = Button.new()
	enter_btn.text = I18n.tf("guild_enter_dungeon", [GameState.dungeon_floor])
	enter_btn.custom_minimum_size = Vector2(0, 48)
	enter_btn.add_theme_font_size_override("font_size", 17)
	UITheme.style_button(enter_btn, UITheme.CRIMSON, true)
	enter_btn.pressed.connect(func(): GameState.start_dungeon_expedition())
	_tab_content.add_child(enter_btn)

	for i in range(GameState.party.size()):
		var m: Dictionary = GameState.party[i]
		var pi: int = i
		_add_action_card(
			"[%s] %s  Lv.%d" % [str(m["rank"]), str(m.get(I18n.locale, m["en"])), int(m["level"])],
			"HP:%d  ATK:%d" % [int(m["max_hp"]), int(m["atk"])],
			I18n.t("guild_dismiss"), UITheme.WOOD_LIGHT, false,
			func():
				GameState.dismiss_party_member(pi); _full_rebuild("")
		)

	var ref_btn: Button = Button.new()
	ref_btn.text = I18n.tf("guild_refresh", [25])
	UITheme.style_button(ref_btn, UITheme.SAPPHIRE, false)
	ref_btn.pressed.connect(func():
		if GameState.refresh_guild_candidates(false): _full_rebuild("")
	)
	_tab_content.add_child(ref_btn)

	for i in range(GameState.guild_candidates.size()):
		var c: Dictionary = GameState.guild_candidates[i]
		var ci: int = i
		_add_action_card(
			"[%s] %s  Lv.%d" % [str(c["rank"]), str(c.get(I18n.locale, c["en"])), int(c["level"])],
			"HP:%d  ATK:%d  ·  %s" % [int(c["max_hp"]), int(c["atk"]), I18n.t("act_cost_slot")],
			I18n.tf("guild_recruit", [int(c["cost"])]),
			UITheme.GOLD, GameState.party.size() >= 3 or GameState.gold < int(c["cost"]),
			func(): _run_activity("guild_recruit", ci)
		)

func _unhandled_input(event: InputEvent) -> void:
	if _activity_busy:
		return
	if event is InputEventKey and event.pressed and not event.echo:
		match event.keycode:
			KEY_1: show_diary = false; active_tab = "street"; _full_rebuild("")
			KEY_2: show_diary = false; active_tab = "shop"; _full_rebuild("")
			KEY_3: show_diary = false; active_tab = "market"; _full_rebuild("")
			KEY_4: show_diary = false; active_tab = "home"; _full_rebuild("")
			KEY_5: show_diary = false; active_tab = "guild"; _full_rebuild("")
