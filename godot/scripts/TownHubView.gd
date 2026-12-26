extends Control

signal go_to_home()
signal restart_new_game()

const ActivityOverlayScript := preload("res://scripts/ActivityOverlay.gd")

var active_spot: String = "hub" # hub | guild | shop | market | gear | street
var _activity_busy: bool = false
var _standee_rect: TextureRect = null
var _speech_lbl: Label = null
var _shop_timer_lbl: Label = null
var _collect_btn: Button = null
var _res_lbl: Label = null
var _idle_t: float = 0.0
var _tap_bounce: float = 0.0

func _ready() -> void:
	AudioSynth.play_bgm("town")
	I18n.locale_changed.connect(_rebuild)
	GameState.state_changed.connect(_on_state_changed)
	_rebuild("")

func _exit_tree() -> void:
	if I18n.locale_changed.is_connected(_rebuild):
		I18n.locale_changed.disconnect(_rebuild)
	if GameState.state_changed.is_connected(_on_state_changed):
		GameState.state_changed.disconnect(_on_state_changed)

func _process(delta: float) -> void:
	_idle_t += delta
	_tap_bounce = maxf(0.0, _tap_bounce - delta * 3.5)
	if _standee_rect and is_instance_valid(_standee_rect):
		var breathe: float = sin(_idle_t * 2.1) * 4.0
		var pop: float = sin(_tap_bounce * PI) * 14.0
		_standee_rect.offset_top = breathe - pop
		_standee_rect.offset_bottom = breathe - pop

func _on_state_changed() -> void:
	if _res_lbl and is_instance_valid(_res_lbl):
		_res_lbl.text = "%s: %d G   |   %s: %d   |   %s: %d   |   %s: %d" % [
			I18n.t("lbl_gold"), GameState.gold,
			I18n.t("lbl_fame"), GameState.fame,
			I18n.t("lbl_prosperity"), GameState.town_prosperity,
			I18n.t("lbl_ingredients"), GameState.ingredients
		]
	if _shop_timer_lbl and is_instance_valid(_shop_timer_lbl):
		if GameState.restock_timer > 0.0:
			_shop_timer_lbl.text = I18n.tf("shop_restock_wait", [int(ceilf(GameState.restock_timer))])
		else:
			_shop_timer_lbl.text = I18n.t("shop_restock_ready")
	if _collect_btn and is_instance_valid(_collect_btn):
		_collect_btn.text = I18n.tf("shop_collect", [GameState.pending_revenue])
		_collect_btn.disabled = GameState.pending_revenue <= 0

func _get_time_tint() -> Color:
	match GameState.time_slot:
		0: return Color(1.0, 0.96, 0.86, 0.06)
		1: return Color(1.0, 1.0, 1.0, 0.0)
		2: return Color(0.96, 0.56, 0.24, 0.24)
		_: return Color(0.10, 0.12, 0.32, 0.42)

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
	overlay.connect("finished", func(res: Dictionary):
		_activity_busy = false
		if bool(res.get("triggerDuel", false)):
			GameState.start_rival_duel()
		else:
			_rebuild("")
	)
	add_child(overlay)
	GameState.sync_web_debug({"activityRunning": kind})

func _rebuild(_loc: String) -> void:
	_shop_timer_lbl = null
	_collect_btn = null
	for ch in get_children():
		if _activity_busy and ch.has_signal("finished"):
			continue
		ch.queue_free()

	# Full-screen illustrated fantasy town background!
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

	# Resident heroine standee visible over town square (shifts gently when drawer opens)
	var st_wrap: Control = Control.new()
	st_wrap.set_anchors_preset(Control.PRESET_FULL_RECT)
	if active_spot == "hub":
		st_wrap.offset_left = 400; st_wrap.offset_right = -200
	else:
		st_wrap.offset_left = 240; st_wrap.offset_right = -630
	st_wrap.offset_top = 92; st_wrap.offset_bottom = -8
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

	# Slim Floating Top Bar
	var top_bar: PanelContainer = PanelContainer.new()
	top_bar.set_anchors_preset(Control.PRESET_TOP_WIDE)
	top_bar.offset_left = 18; top_bar.offset_right = -18; top_bar.offset_top = 12; top_bar.offset_bottom = 60
	top_bar.add_theme_stylebox_override("panel", UITheme.make_glass_panel(Color(0.11, 0.08, 0.05, 0.74), Color(0.96, 0.82, 0.48, 0.74), 12, 8))
	add_child(top_bar)

	var top_h: HBoxContainer = HBoxContainer.new()
	top_h.add_theme_constant_override("separation", 8)
	top_bar.add_child(top_h)

	var loc_l: Label = Label.new()
	loc_l.text = I18n.t("town_" + GameState.town_id) + "  ·  " + I18n.tf("lbl_day", [GameState.day]) + " " + GameState.get_time_slot_label()
	loc_l.add_theme_font_size_override("font_size", 14)
	loc_l.add_theme_color_override("font_color", UITheme.GOLD_BRIGHT)
	top_h.add_child(loc_l)

	_res_lbl = Label.new()
	_res_lbl.text = "%s: %d G   |   %s: %d   |   %s: %d   |   %s: %d" % [
		I18n.t("lbl_gold"), GameState.gold,
		I18n.t("lbl_fame"), GameState.fame,
		I18n.t("lbl_prosperity"), GameState.town_prosperity,
		I18n.t("lbl_ingredients"), GameState.ingredients
	]
	_res_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_res_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_res_lbl.add_theme_font_size_override("font_size", 13)
	_res_lbl.add_theme_color_override("font_color", Color(0.99, 0.96, 0.88))
	top_h.add_child(_res_lbl)

	var mute_b: Button = Button.new()
	mute_b.text = I18n.t("btn_audio_off") if AudioSynth.muted else I18n.t("btn_audio_on")
	UITheme.style_glass_button(mute_b, Color(0.55, 0.86, 1.0), not AudioSynth.muted)
	mute_b.pressed.connect(func():
		AudioSynth.set_muted(not AudioSynth.muted)
		_rebuild("")
	)
	top_h.add_child(mute_b)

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

	var home_top: Button = Button.new()
	home_top.text = I18n.t("btn_go_home")
	UITheme.style_glass_button(home_top, UITheme.EMERALD_LIGHT, true)
	home_top.pressed.connect(func():
		AudioSynth.play("click")
		emit_signal("go_to_home")
	)
	top_h.add_child(home_top)

	# LEFT SLIM TOWN LOCATION HUB (Clean Spatial Map Menu!)
	var nav_panel: PanelContainer = PanelContainer.new()
	nav_panel.set_anchors_preset(Control.PRESET_LEFT_WIDE)
	nav_panel.offset_left = 18; nav_panel.offset_right = 248
	nav_panel.offset_top = 74; nav_panel.offset_bottom = -20
	nav_panel.add_theme_stylebox_override("panel", UITheme.make_glass_panel(Color(0.11, 0.08, 0.05, 0.72), Color(0.96, 0.82, 0.48, 0.70), 14, 12))
	add_child(nav_panel)

	var nv: VBoxContainer = VBoxContainer.new()
	nv.add_theme_constant_override("separation", 8)
	nav_panel.add_child(nv)

	var nav_hdr: Label = Label.new()
	nav_hdr.text = I18n.t("loc_town")
	nav_hdr.add_theme_font_size_override("font_size", 16)
	nav_hdr.add_theme_color_override("font_color", UITheme.GOLD_BRIGHT)
	nv.add_child(nav_hdr)

	var cls_tag: Label = Label.new()
	cls_tag.text = GameState.player_name + " · " + GameState.get_job_display()
	cls_tag.add_theme_font_size_override("font_size", 12)
	cls_tag.add_theme_color_override("font_color", Color(0.92, 0.88, 0.78))
	nv.add_child(cls_tag)

	nv.add_child(HSeparator.new())

	var spots: Array = [
		["guild", I18n.t("tab_guild"), Color(0.45, 0.82, 1.0)],
		["shop", I18n.t("tab_shop"), UITheme.GOLD_BRIGHT],
		["market", I18n.t("tab_market"), Color(0.42, 0.88, 0.68)],
		["gear", I18n.t("tab_gear"), Color(0.96, 0.68, 0.42)],
		["street", I18n.t("tab_street"), Color(0.84, 0.72, 0.98)]
	]
	for sp in spots:
		var sid: String = str(sp[0])
		var sb: Button = Button.new()
		sb.text = str(sp[1]) + ("  *" if sid == "guild" and GameState.job_id == "" else "")
		sb.custom_minimum_size = Vector2(0, 42)
		sb.add_theme_font_size_override("font_size", 14)
		UITheme.style_glass_button(sb, sp[2] as Color, active_spot == sid)
		sb.pressed.connect(func():
			AudioSynth.play("click")
			active_spot = sid
			_rebuild("")
		)
		nv.add_child(sb)

	var dng_b: Button = Button.new()
	dng_b.text = I18n.tf("guild_enter_dungeon", [GameState.dungeon_floor])
	dng_b.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	dng_b.custom_minimum_size = Vector2(0, 50)
	UITheme.style_glass_button(dng_b, UITheme.CRIMSON, true)
	dng_b.pressed.connect(func():
		GameState.start_dungeon_expedition()
	)
	nv.add_child(dng_b)

	var sp_flex: Control = Control.new()
	sp_flex.size_flags_vertical = Control.SIZE_EXPAND_FILL
	nv.add_child(sp_flex)

	var claim_n: int = GameState.get_claimable_quest_count()
	var qb: Button = Button.new()
	qb.text = I18n.t("btn_quests") + ((" (%d!)" % claim_n) if claim_n > 0 else "")
	UITheme.style_glass_button(qb, UITheme.GOLD_BRIGHT if claim_n > 0 else Color(0.55, 0.84, 0.98), claim_n > 0)
	qb.pressed.connect(func():
		AudioSynth.play("click")
		ChronicleModals.show_quest_modal(self, func(): _rebuild(""))
	)
	nv.add_child(qb)

	var home_b: Button = Button.new()
	home_b.text = "<< " + I18n.t("btn_go_home")
	home_b.custom_minimum_size = Vector2(0, 44)
	UITheme.style_glass_button(home_b, UITheme.EMERALD_LIGHT, true)
	home_b.pressed.connect(func():
		AudioSynth.play("click")
		emit_signal("go_to_home")
	)
	nv.add_child(home_b)

	# Speech Bubble (compact on hub or above standee)
	var bubble: PanelContainer = PanelContainer.new()
	bubble.set_anchors_preset(Control.PRESET_TOP_LEFT)
	bubble.offset_left = 266; bubble.offset_right = 630 if active_spot != "hub" else 900
	bubble.offset_top = 74; bubble.offset_bottom = 132
	bubble.add_theme_stylebox_override("panel", UITheme.make_bubble())
	add_child(bubble)

	_speech_lbl = Label.new()
	_speech_lbl.text = GameState.get_apostle_greeting()
	_speech_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_speech_lbl.add_theme_font_size_override("font_size", 13)
	_speech_lbl.add_theme_color_override("font_color", UITheme.INK)
	bubble.add_child(_speech_lbl)

	# RIGHT PARCHMENT DRAWER — Opens cleanly for the selected town location!
	if active_spot != "hub":
		var drawer: PanelContainer = PanelContainer.new()
		drawer.set_anchors_preset(Control.PRESET_RIGHT_WIDE)
		drawer.offset_left = -618; drawer.offset_right = -18
		drawer.offset_top = 74; drawer.offset_bottom = -20
		drawer.add_theme_stylebox_override("panel", UITheme.make_panel(UITheme.PARCHMENT, UITheme.WOOD_FRAME, 14, 16))
		add_child(drawer)

		var outer_v: VBoxContainer = VBoxContainer.new()
		outer_v.add_theme_constant_override("separation", 10)
		drawer.add_child(outer_v)

		var dh: HBoxContainer = HBoxContainer.new()
		outer_v.add_child(dh)
		var dt: Label = Label.new()
		dt.text = I18n.t("tab_" + active_spot)
		dt.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		dt.add_theme_font_size_override("font_size", 20)
		dt.add_theme_color_override("font_color", UITheme.WOOD_FRAME)
		dh.add_child(dt)

		var close_b: Button = Button.new()
		close_b.text = I18n.t("btn_close")
		UITheme.style_button(close_b, UITheme.WOOD_LIGHT, false)
		close_b.pressed.connect(func():
			AudioSynth.play("click")
			active_spot = "hub"
			_rebuild("")
		)
		dh.add_child(close_b)

		var scroll: ScrollContainer = ScrollContainer.new()
		scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
		outer_v.add_child(scroll)

		var body_v: VBoxContainer = VBoxContainer.new()
		body_v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		body_v.add_theme_constant_override("separation", 8)
		scroll.add_child(body_v)

		match active_spot:
			"guild": _build_guild_panel(body_v)
			"shop": _build_shop_panel(body_v)
			"market": _build_market_panel(body_v)
			"gear": _build_gear_panel(body_v)
			"street": _build_street_panel(body_v)

func _add_card_row(parent: VBoxContainer, title: String, sub: String, btn_text: String, accent: Color, disabled: bool, on_click: Callable) -> void:
	var c: PanelContainer = PanelContainer.new()
	c.add_theme_stylebox_override("panel", UITheme.make_panel(UITheme.PARCHMENT_CARD, accent.darkened(0.18), 10, 10))
	parent.add_child(c)
	var h: HBoxContainer = HBoxContainer.new()
	h.add_theme_constant_override("separation", 10)
	c.add_child(h)
	var v: VBoxContainer = VBoxContainer.new()
	v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	v.add_theme_constant_override("separation", 2)
	h.add_child(v)
	var tl: Label = Label.new()
	tl.text = title
	tl.add_theme_font_size_override("font_size", 14)
	tl.add_theme_color_override("font_color", UITheme.INK)
	v.add_child(tl)
	if sub != "":
		var sl: Label = Label.new()
		sl.text = sub
		sl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		sl.add_theme_font_size_override("font_size", 12)
		sl.add_theme_color_override("font_color", UITheme.INK_SOFT)
		v.add_child(sl)
	var b: Button = Button.new()
	b.text = btn_text
	b.disabled = disabled
	b.custom_minimum_size = Vector2(128, 38)
	UITheme.style_button(b, accent, true)
	b.pressed.connect(on_click)
	h.add_child(b)

func _build_guild_panel(parent: VBoxContainer) -> void:
	# 1. Class Selection & Free Switching (MOVED OUT OF CREATION!)
	var cls_hdr: Label = Label.new()
	cls_hdr.text = I18n.t("guild_class_title") + "  ·  " + I18n.t("guild_class_current") + ": " + GameState.get_job_display()
	cls_hdr.add_theme_font_size_override("font_size", 15)
	cls_hdr.add_theme_color_override("font_color", UITheme.SAPPHIRE)
	parent.add_child(cls_hdr)

	for jb in ["mage", "swordsman", "rogue"]:
		var is_active: bool = (GameState.job_id == jb)
		_add_card_row(
			parent,
			I18n.t("job_" + jb),
			I18n.t("job_desc_" + jb),
			I18n.t("guild_class_active") if is_active else I18n.t("guild_choose_btn"),
			UITheme.SAPPHIRE if is_active else UITheme.GOLD,
			is_active,
			func():
				GameState.select_class(jb)
				_rebuild("")
		)

	parent.add_child(HSeparator.new())

	# 2. Party Roster & Recruitable Companions
	var p_hdr: HBoxContainer = HBoxContainer.new()
	parent.add_child(p_hdr)
	var pt_l: Label = Label.new()
	pt_l.text = I18n.tf("guild_party_title", [GameState.party.size()])
	pt_l.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	pt_l.add_theme_font_size_override("font_size", 15)
	pt_l.add_theme_color_override("font_color", UITheme.WOOD_FRAME)
	p_hdr.add_child(pt_l)

	var ref_b: Button = Button.new()
	ref_b.text = I18n.tf("guild_refresh", [25])
	UITheme.style_button(ref_b, UITheme.GOLD, false)
	ref_b.pressed.connect(func():
		GameState.refresh_guild_candidates(false)
		_rebuild("")
	)
	p_hdr.add_child(ref_b)

	for i in range(GameState.party.size()):
		var m: Dictionary = GameState.party[i]
		var idx_d: int = i
		_add_card_row(
			parent,
			"%s [%s Lv.%d]" % [str(m.get(I18n.locale, m["en"])), str(m["rank"]), int(m["level"])],
			"%s %d  ·  %s %d" % [I18n.t("lbl_hp"), int(m["max_hp"]), I18n.t("lbl_atk"), int(m["atk"])],
			I18n.t("guild_dismiss"),
			UITheme.CRIMSON,
			false,
			func():
				GameState.dismiss_party_member(idx_d)
				_rebuild("")
		)

	for i in range(GameState.guild_candidates.size()):
		var c: Dictionary = GameState.guild_candidates[i]
		var idx_c: int = i
		_add_card_row(
			parent,
			"%s [%s Lv.%d]" % [str(c.get(I18n.locale, c["en"])), str(c["rank"]), int(c["level"])],
			"%s %d  ·  %s %d" % [I18n.t("lbl_hp"), int(c["max_hp"]), I18n.t("lbl_atk"), int(c["atk"])],
			I18n.tf("guild_recruit", [int(c["cost"])]),
			UITheme.EMERALD,
			GameState.party.size() >= 3 or GameState.gold < int(c["cost"]),
			func(): _run_activity("guild_recruit", idx_c)
		)

func _build_shop_panel(parent: VBoxContainer) -> void:
	if GameState.shop_type == "":
		var hdr: Label = Label.new()
		hdr.text = I18n.t("shop_choose_title")
		hdr.add_theme_font_size_override("font_size", 15)
		hdr.add_theme_color_override("font_color", UITheme.WOOD_FRAME)
		parent.add_child(hdr)
		for st in ["cafe", "bistro", "bakery"]:
			var st_id: String = st
			_add_card_row(
				parent,
				I18n.t("shop_" + st),
				I18n.tf("shop_open_btn", [120]),
				I18n.t("act_go"),
				UITheme.EMERALD,
				GameState.gold < 120,
				func(): _run_activity("shop_open", st_id)
			)
		return

	var info_l: Label = Label.new()
	var unit_txt: String = "份" if I18n.locale == "zh-TW" else ("unit" if I18n.locale == "en" else "個")
	info_l.text = "%s  ·  %s (Lv.%d/5)  ·  %d G / %s" % [
		I18n.t("shop_" + GameState.shop_type),
		GameState.get_current_recipe_name(),
		GameState.shop_recipes,
		GameState.get_sale_price(),
		unit_txt
	]
	info_l.add_theme_font_size_override("font_size", 14)
	info_l.add_theme_color_override("font_color", UITheme.WOOD_FRAME)
	parent.add_child(info_l)

	_shop_timer_lbl = Label.new()
	_shop_timer_lbl.text = I18n.t("shop_restock_ready")
	_shop_timer_lbl.add_theme_font_size_override("font_size", 12)
	_shop_timer_lbl.add_theme_color_override("font_color", UITheme.INK_SOFT)
	parent.add_child(_shop_timer_lbl)

	_collect_btn = Button.new()
	_collect_btn.text = I18n.tf("shop_collect", [GameState.pending_revenue])
	_collect_btn.disabled = GameState.pending_revenue <= 0
	UITheme.style_button(_collect_btn, UITheme.GOLD, true)
	_collect_btn.pressed.connect(func():
		GameState.collect_revenue()
		_on_state_changed()
	)
	parent.add_child(_collect_btn)

	_add_card_row(parent, I18n.t("shop_shift"), "", I18n.t("act_shift"), UITheme.GOLD, GameState.ingredients < 2, func(): _run_activity("shop_shift"))
	var dev_cost: int = 80 + GameState.shop_recipes * 65
	_add_card_row(parent, I18n.tf("shop_develop", [dev_cost]), "", I18n.t("act_develop"), UITheme.EMERALD, GameState.shop_recipes >= 5 or GameState.gold < dev_cost, func(): _run_activity("shop_develop"))
	var rs_cost: int = GameState.get_restock_cost()
	_add_card_row(parent, I18n.tf("shop_restock", [rs_cost]), "", I18n.t("act_restock"), UITheme.CYAN, GameState.gold < rs_cost, func(): _run_activity("shop_restock"))
	var hr_cost: int = 110 + GameState.shop_staff * 95
	var st_lbl: String = ("店員 %d / 4" if I18n.locale == "zh-TW" else ("Staff %d / 4" if I18n.locale == "en" else "スタッフ %d / 4")) % GameState.shop_staff
	_add_card_row(parent, I18n.tf("shop_hire", [hr_cost]), st_lbl, I18n.t("act_hire"), UITheme.SAPPHIRE, GameState.shop_staff >= 4 or GameState.gold < hr_cost, func(): _run_activity("shop_hire"))

func _build_market_panel(parent: VBoxContainer) -> void:
	var rate_l: Label = Label.new()
	rate_l.text = I18n.tf("market_desc", [GameState.market_ingredient_price])
	rate_l.add_theme_font_size_override("font_size", 15)
	rate_l.add_theme_color_override("font_color", UITheme.WOOD_FRAME)
	parent.add_child(rate_l)

	var unit: int = maxi(5, GameState.market_ingredient_price - (2 if GameState.apostle_id == "deepseek" else 0))
	_add_card_row(parent, I18n.t("lbl_ingredients") + " x5", "", I18n.tf("btn_buy", [unit * 5]), UITheme.CYAN, GameState.gold < unit * 5, func():
		GameState.buy_direct_ingredients(5)
		_rebuild("")
	)
	_add_card_row(parent, I18n.t("lbl_ingredients") + " x10", "", I18n.tf("btn_buy", [unit * 10]), UITheme.CYAN, GameState.gold < unit * 10, func():
		GameState.buy_direct_ingredients(10)
		_rebuild("")
	)
	var rs_cost: int = GameState.get_restock_cost()
	_add_card_row(parent, I18n.tf("shop_restock", [rs_cost]), "", I18n.t("act_restock"), UITheme.GOLD, GameState.gold < rs_cost, func(): _run_activity("shop_restock"))

func _build_gear_panel(parent: VBoxContainer) -> void:
	var pot_hdr: Label = Label.new()
	pot_hdr.text = I18n.t("market_potions")
	pot_hdr.add_theme_font_size_override("font_size", 15)
	pot_hdr.add_theme_color_override("font_color", UITheme.EMERALD)
	parent.add_child(pot_hdr)

	var ow_lbl: String = ("持有 %d" if I18n.locale == "zh-TW" else ("Owned: %d" if I18n.locale == "en" else "所持 %d")) % GameState.potions
	_add_card_row(parent, I18n.t("lbl_potions") + " x1", ow_lbl, I18n.tf("btn_buy", [35]), UITheme.EMERALD, GameState.gold < 35, func():
		GameState.buy_potion(1); _rebuild("")
	)

	var w_hdr: Label = Label.new()
	w_hdr.text = I18n.t("market_weapons")
	w_hdr.add_theme_font_size_override("font_size", 15)
	w_hdr.add_theme_color_override("font_color", UITheme.CRIMSON)
	parent.add_child(w_hdr)
	for i in range(1, GameState.WEAPONS.size()):
		var w: Dictionary = GameState.WEAPONS[i]
		var owned: bool = (GameState.weapon_tier >= i)
		var tier_i: int = i
		_add_card_row(parent, str(w.get(I18n.locale, w["en"])), "ATK +%d  MAG +%d" % [int(w["atk"]), int(w["mag"])], I18n.t("btn_owned") if owned else I18n.tf("btn_buy", [int(w["cost"])]), UITheme.CRIMSON, owned or GameState.gold < int(w["cost"]), func():
			GameState.buy_weapon(tier_i); _rebuild("")
		)

	var a_hdr: Label = Label.new()
	a_hdr.text = I18n.t("market_armors")
	a_hdr.add_theme_font_size_override("font_size", 15)
	a_hdr.add_theme_color_override("font_color", UITheme.SAPPHIRE)
	parent.add_child(a_hdr)
	for i in range(1, GameState.ARMORS.size()):
		var a: Dictionary = GameState.ARMORS[i]
		var owned_a: bool = (GameState.armor_tier >= i)
		var tier_a: int = i
		_add_card_row(parent, str(a.get(I18n.locale, a["en"])), "DEF +%d  HP +%d" % [int(a["def"]), int(a["hp"])], I18n.t("btn_owned") if owned_a else I18n.tf("btn_buy", [int(a["cost"])]), UITheme.SAPPHIRE, owned_a or GameState.gold < int(a["cost"]), func():
			GameState.buy_armor(tier_a); _rebuild("")
		)

func _build_street_panel(parent: VBoxContainer) -> void:
	_add_card_row(parent, I18n.t("evt_lost_child"), I18n.t("act_cost_slot"), I18n.t("act_go"), UITheme.EMERALD, false, func(): _run_activity("evt_lost_child"))
	_add_card_row(parent, I18n.t("evt_civic_aid"), I18n.t("act_cost_slot"), I18n.t("act_go"), UITheme.SAPPHIRE, false, func(): _run_activity("evt_civic_aid"))
	_add_card_row(parent, I18n.t("evt_train"), I18n.t("act_cost_slot"), I18n.t("act_train"), UITheme.AMBER, false, func(): _run_activity("evt_train"))
	_add_card_row(parent, I18n.t("evt_steal"), I18n.t("act_cost_slot"), I18n.t("act_sneak"), UITheme.CRIMSON, false, func(): _run_activity("evt_steal"))
	_add_card_row(parent, I18n.t("evt_duel"), "", I18n.t("act_duel"), UITheme.CRIMSON, false, func(): GameState.start_rival_duel())
	_add_card_row(parent, I18n.t("btn_story_event"), I18n.t("story_done") if GameState.story_chapter_done else I18n.t("act_cost_slot"), I18n.t("act_go"), UITheme.GOLD, GameState.story_chapter_done, func(): _run_activity("evt_story"))
