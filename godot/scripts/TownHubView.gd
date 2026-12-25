extends Control

signal back_to_title()

var active_tab: String = "street" # street | shop | market | home | guild
var _status_label: Label = null
var _stats_label: Label = null
var _log_box: VBoxContainer = null
var _tab_content: VBoxContainer = null
var _shop_timer_label: Label = null
var _collect_btn: Button = null

func _ready() -> void:
	I18n.locale_changed.connect(_full_rebuild)
	GameState.state_changed.connect(_on_state_changed)
	_full_rebuild("")

func _exit_tree() -> void:
	if I18n.locale_changed.is_connected(_full_rebuild):
		I18n.locale_changed.disconnect(_full_rebuild)
	if GameState.state_changed.is_connected(_on_state_changed):
		GameState.state_changed.disconnect(_on_state_changed)

func _on_state_changed() -> void:
	# Lightweight live tick refresh without destroying scroll/hover state unless structure changed
	if _status_label:
		_status_label.text = _format_top_status()
	if _stats_label:
		_stats_label.text = _format_stats_text()
	if _shop_timer_label and is_instance_valid(_shop_timer_label):
		if GameState.restock_timer > 0.0:
			_shop_timer_label.text = I18n.tf("shop_restock_wait", [int(ceilf(GameState.restock_timer))])
		else:
			_shop_timer_label.text = I18n.t("shop_restock_ready")
	if _collect_btn and is_instance_valid(_collect_btn):
		_collect_btn.text = I18n.tf("shop_collect", [GameState.pending_revenue])
		_collect_btn.disabled = GameState.pending_revenue <= 0

func _format_top_status() -> String:
	return "%s · %s · Lv.%d  |  %s: %d G  |  %s: %d  |  %s: %d  |  %s" % [
		I18n.t("apostle_" + GameState.apostle_id),
		I18n.t("town_" + GameState.town_id),
		GameState.level,
		I18n.t("lbl_gold"), GameState.gold,
		I18n.t("lbl_fame"), GameState.fame,
		I18n.t("lbl_prosperity"), GameState.town_prosperity,
		I18n.tf("lbl_day", [GameState.day])
	]

func _format_stats_text() -> String:
	var w_name: String = str(GameState.WEAPONS[GameState.weapon_tier].get(I18n.locale, GameState.WEAPONS[GameState.weapon_tier]["en"]))
	var a_name: String = str(GameState.ARMORS[GameState.armor_tier].get(I18n.locale, GameState.ARMORS[GameState.armor_tier]["en"]))
	var h_name: String = str(GameState.HOUSES[GameState.house_tier].get(I18n.locale, GameState.HOUSES[GameState.house_tier]["en"]))
	return "%s: %d/%d   %s: %d/%d\n%s: %d   %s: %d   %s: %d   %s: %d\n%s: %s\n%s: %s\n%s: %s\n%s: %d   %s: %d" % [
		I18n.t("lbl_hp"), GameState.hp, GameState.get_max_hp(),
		I18n.t("lbl_mp"), GameState.mp, GameState.get_max_mp(),
		I18n.t("lbl_atk"), GameState.get_atk(),
		I18n.t("lbl_def"), GameState.get_def(),
		I18n.t("lbl_mag"), GameState.get_mag(),
		I18n.t("lbl_spd"), GameState.get_spd(),
		I18n.t("lbl_weapon"), w_name,
		I18n.t("lbl_armor"), a_name,
		I18n.t("lbl_house"), h_name,
		I18n.t("lbl_potions"), GameState.potions,
		I18n.t("lbl_ingredients"), GameState.ingredients
	]

func _full_rebuild(_loc: String) -> void:
	_shop_timer_label = null
	_collect_btn = null
	for ch in get_children():
		ch.queue_free()

	var bg: ColorRect = ColorRect.new()
	bg.color = UITheme.BG_VOID
	bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(bg)

	var margin: MarginContainer = MarginContainer.new()
	margin.set_anchors_preset(Control.PRESET_FULL_RECT)
	margin.add_theme_constant_override("margin_left", 18)
	margin.add_theme_constant_override("margin_right", 18)
	margin.add_theme_constant_override("margin_top", 14)
	margin.add_theme_constant_override("margin_bottom", 14)
	add_child(margin)

	var root_v: VBoxContainer = VBoxContainer.new()
	root_v.add_theme_constant_override("separation", 10)
	margin.add_child(root_v)

	# === TOP STATUS BAR ===
	var top_panel: PanelContainer = PanelContainer.new()
	top_panel.add_theme_stylebox_override("panel", UITheme.make_panel(UITheme.BG_PANEL, UITheme.GOLD_DIM, 10, 10))
	root_v.add_child(top_panel)

	var top_h: HBoxContainer = HBoxContainer.new()
	top_h.add_theme_constant_override("separation", 10)
	top_panel.add_child(top_h)

	_status_label = Label.new()
	_status_label.text = _format_top_status()
	_status_label.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_status_label.add_theme_color_override("font_color", UITheme.GOLD)
	_status_label.add_theme_font_size_override("font_size", 15)
	top_h.add_child(_status_label)

	for loc_pair in [["zh-TW", "繁中"], ["en", "EN"], ["ja", "日本語"]]:
		var lb: Button = Button.new()
		lb.text = str(loc_pair[1])
		var code: String = str(loc_pair[0])
		UITheme.style_button(lb, UITheme.CYAN, I18n.locale == code)
		lb.pressed.connect(func():
			AudioSynth.play("click")
			I18n.set_locale(code)
		)
		top_h.add_child(lb)

	var save_btn: Button = Button.new()
	save_btn.text = I18n.t("btn_save")
	UITheme.style_button(save_btn, UITheme.EMERALD, false)
	save_btn.pressed.connect(func():
		AudioSynth.play("coin")
		GameState.save_game()
		GameState.add_log(I18n.t("msg_saved"))
		_full_rebuild("")
	)
	top_h.add_child(save_btn)

	var title_btn: Button = Button.new()
	title_btn.text = I18n.t("btn_title")
	UITheme.style_button(title_btn, UITheme.GOLD_DIM, false)
	title_btn.pressed.connect(func():
		AudioSynth.play("click")
		GameState.save_game()
		emit_signal("back_to_title")
	)
	top_h.add_child(title_btn)

	# === BODY: LEFT APOSTLE PANEL + RIGHT TOWN TABS ===
	var body_h: HBoxContainer = HBoxContainer.new()
	body_h.size_flags_vertical = Control.SIZE_EXPAND_FILL
	body_h.add_theme_constant_override("separation", 14)
	root_v.add_child(body_h)

	# LEFT PANEL
	var left_panel: PanelContainer = PanelContainer.new()
	left_panel.custom_minimum_size = Vector2(340, 0)
	left_panel.add_theme_stylebox_override("panel", UITheme.make_panel(UITheme.BG_PANEL, UITheme.GOLD_DIM, 12, 14))
	body_h.add_child(left_panel)

	var lv: VBoxContainer = VBoxContainer.new()
	lv.add_theme_constant_override("separation", 8)
	left_panel.add_child(lv)

	var hero_top: HBoxContainer = HBoxContainer.new()
	hero_top.add_theme_constant_override("separation", 10)
	lv.add_child(hero_top)

	var p_rect: TextureRect = TextureRect.new()
	p_rect.custom_minimum_size = Vector2(100, 112)
	p_rect.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	p_rect.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	var tex: Texture2D = load("res://assets/portraits/%s.webp" % GameState.apostle_id)
	if tex:
		p_rect.texture = tex
	hero_top.add_child(p_rect)

	var h_meta: VBoxContainer = VBoxContainer.new()
	h_meta.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	hero_top.add_child(h_meta)

	var name_l: Label = Label.new()
	name_l.text = I18n.t("apostle_" + GameState.apostle_id)
	name_l.add_theme_font_size_override("font_size", 18)
	name_l.add_theme_color_override("font_color", UITheme.GOLD)
	h_meta.add_child(name_l)

	var job_l: Label = Label.new()
	job_l.text = I18n.t("job_" + GameState.job_id) + " · Lv." + str(GameState.level)
	job_l.add_theme_color_override("font_color", UITheme.CYAN)
	h_meta.add_child(job_l)

	var story_btn: Button = Button.new()
	story_btn.text = I18n.t("story_done") if GameState.story_chapter_done else I18n.t("btn_story_event")
	story_btn.disabled = GameState.story_chapter_done
	UITheme.style_button(story_btn, UITheme.GOLD, not GameState.story_chapter_done)
	story_btn.pressed.connect(func():
		GameState.trigger_apostle_story()
		_full_rebuild("")
	)
	h_meta.add_child(story_btn)

	_stats_label = Label.new()
	_stats_label.text = _format_stats_text()
	_stats_label.add_theme_font_size_override("font_size", 13)
	_stats_label.add_theme_color_override("font_color", UITheme.TEXT_MAIN)
	lv.add_child(_stats_label)

	var sep: HSeparator = HSeparator.new()
	lv.add_child(sep)

	var log_scroll: ScrollContainer = ScrollContainer.new()
	log_scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	lv.add_child(log_scroll)

	_log_box = VBoxContainer.new()
	_log_box.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_log_box.add_theme_constant_override("separation", 6)
	log_scroll.add_child(_log_box)
	for entry in GameState.recent_logs:
		var ll: Label = Label.new()
		ll.text = "• " + entry
		ll.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		ll.add_theme_font_size_override("font_size", 12)
		ll.add_theme_color_override("font_color", UITheme.TEXT_SUB)
		_log_box.add_child(ll)

	# RIGHT PANEL: DISTRICT TABS + CONTENT
	var right_v: VBoxContainer = VBoxContainer.new()
	right_v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	right_v.add_theme_constant_override("separation", 10)
	body_h.add_child(right_v)

	var tabs_row: HBoxContainer = HBoxContainer.new()
	tabs_row.add_theme_constant_override("separation", 8)
	right_v.add_child(tabs_row)

	var tab_defs: Array = [
		["street", "tab_street", UITheme.GOLD],
		["shop", "tab_shop", UITheme.EMERALD],
		["market", "tab_market", UITheme.CYAN],
		["home", "tab_home", UITheme.GOLD],
		["guild", "tab_guild", UITheme.CRIMSON]
	]
	for td in tab_defs:
		var tid: String = str(td[0])
		var tb: Button = Button.new()
		tb.text = I18n.t(str(td[1]))
		tb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		UITheme.style_button(tb, td[2] as Color, active_tab == tid)
		tb.pressed.connect(func():
			AudioSynth.play("click")
			active_tab = tid
			_full_rebuild("")
		)
		tabs_row.add_child(tb)

	var content_panel: PanelContainer = PanelContainer.new()
	content_panel.size_flags_vertical = Control.SIZE_EXPAND_FILL
	content_panel.add_theme_stylebox_override("panel", UITheme.make_panel(UITheme.BG_PANEL, UITheme.GOLD_DIM, 12, 16))
	right_v.add_child(content_panel)

	var c_scroll: ScrollContainer = ScrollContainer.new()
	c_scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	c_scroll.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	content_panel.add_child(c_scroll)

	_tab_content = VBoxContainer.new()
	_tab_content.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_tab_content.add_theme_constant_override("separation", 10)
	c_scroll.add_child(_tab_content)

	match active_tab:
		"street":
			_build_street_tab()
		"shop":
			_build_shop_tab()
		"market":
			_build_market_tab()
		"home":
			_build_home_tab()
		"guild":
			_build_guild_tab()

	GameState.sync_web_debug({"tab": active_tab})

func _add_section_title(text: String, col: Color = UITheme.GOLD) -> void:
	var l: Label = Label.new()
	l.text = text
	l.add_theme_font_size_override("font_size", 19)
	l.add_theme_color_override("font_color", col)
	_tab_content.add_child(l)

func _build_street_tab() -> void:
	_add_section_title(I18n.t("town_" + GameState.town_id) + " — " + I18n.t("tab_street"), UITheme.GOLD)
	var desc: Label = Label.new()
	desc.text = I18n.t("town_desc_" + GameState.town_id)
	desc.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	desc.add_theme_color_override("font_color", UITheme.TEXT_SUB)
	_tab_content.add_child(desc)

	var b1: Button = Button.new()
	b1.text = I18n.t("evt_lost_child")
	UITheme.style_button(b1, UITheme.EMERALD, true)
	b1.pressed.connect(func():
		GameState.do_lost_child_event()
		_full_rebuild("")
	)
	_tab_content.add_child(b1)

	var b2: Button = Button.new()
	b2.text = I18n.t("evt_civic_aid")
	UITheme.style_button(b2, UITheme.CYAN, false)
	b2.pressed.connect(func():
		GameState.do_civic_aid_event()
		_full_rebuild("")
	)
	_tab_content.add_child(b2)

	var b3: Button = Button.new()
	b3.text = I18n.t("evt_steal")
	UITheme.style_button(b3, UITheme.CRIMSON, false)
	b3.pressed.connect(func():
		var duel_triggered: bool = GameState.do_thievery_event()
		if not duel_triggered:
			_full_rebuild("")
	)
	_tab_content.add_child(b3)

	var b4: Button = Button.new()
	b4.text = I18n.t("evt_duel")
	UITheme.style_button(b4, UITheme.CRIMSON, true)
	b4.pressed.connect(func():
		GameState.start_rival_duel()
	)
	_tab_content.add_child(b4)

func _build_shop_tab() -> void:
	if GameState.shop_type == "":
		_add_section_title(I18n.t("shop_choose_title"), UITheme.EMERALD)
		for st in ["cafe", "bistro", "bakery"]:
			var b: Button = Button.new()
			b.text = I18n.t("shop_" + st) + " — " + I18n.tf("shop_open_btn", [120])
			UITheme.style_button(b, UITheme.EMERALD, true)
			b.pressed.connect(func():
				if GameState.open_shop(st):
					_full_rebuild("")
			)
			_tab_content.add_child(b)
		return

	_add_section_title(I18n.t("shop_" + GameState.shop_type) + " — " + GameState.get_current_recipe_name(), UITheme.EMERALD)

	var info: Label = Label.new()
	info.text = "Recipes: Lv.%d/5  |  Staff: %d/4  |  Sale Price: %d G  |  %s: %d" % [
		GameState.shop_recipes, GameState.shop_staff, GameState.get_sale_price(),
		I18n.t("lbl_ingredients"), GameState.ingredients
	]
	info.add_theme_color_override("font_color", UITheme.CYAN)
	_tab_content.add_child(info)

	_shop_timer_label = Label.new()
	_shop_timer_label.text = I18n.tf("shop_restock_wait", [int(ceilf(GameState.restock_timer))]) if GameState.restock_timer > 0.0 else I18n.t("shop_restock_ready")
	_shop_timer_label.add_theme_color_override("font_color", UITheme.GOLD)
	_tab_content.add_child(_shop_timer_label)

	_collect_btn = Button.new()
	_collect_btn.text = I18n.tf("shop_collect", [GameState.pending_revenue])
	_collect_btn.disabled = GameState.pending_revenue <= 0
	UITheme.style_button(_collect_btn, UITheme.GOLD, true)
	_collect_btn.pressed.connect(func():
		GameState.collect_revenue()
		_full_rebuild("")
	)
	_tab_content.add_child(_collect_btn)

	var row1: HBoxContainer = HBoxContainer.new()
	row1.add_theme_constant_override("separation", 10)
	_tab_content.add_child(row1)

	var restock_btn: Button = Button.new()
	restock_btn.text = I18n.tf("shop_restock", [GameState.get_restock_cost()])
	restock_btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	restock_btn.disabled = GameState.restock_timer > 0.0
	UITheme.style_button(restock_btn, UITheme.CYAN, true)
	restock_btn.pressed.connect(func():
		if GameState.order_restock():
			_full_rebuild("")
	)
	row1.add_child(restock_btn)

	var ff_btn: Button = Button.new()
	ff_btn.text = I18n.t("shop_fast_forward")
	ff_btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	UITheme.style_button(ff_btn, UITheme.GOLD, false)
	ff_btn.pressed.connect(func():
		GameState.fast_forward_time(30.0)
		_full_rebuild("")
	)
	row1.add_child(ff_btn)

	var row2: HBoxContainer = HBoxContainer.new()
	row2.add_theme_constant_override("separation", 10)
	_tab_content.add_child(row2)

	var dev_cost: int = 80 + GameState.shop_recipes * 65
	var dev_btn: Button = Button.new()
	dev_btn.text = I18n.tf("shop_develop", [dev_cost])
	dev_btn.disabled = GameState.shop_recipes >= 5
	dev_btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	UITheme.style_button(dev_btn, UITheme.EMERALD, false)
	dev_btn.pressed.connect(func():
		if GameState.develop_recipe():
			_full_rebuild("")
	)
	row2.add_child(dev_btn)

	var staff_cost: int = 110 + GameState.shop_staff * 95
	var staff_btn: Button = Button.new()
	staff_btn.text = I18n.tf("shop_hire", [staff_cost])
	staff_btn.disabled = GameState.shop_staff >= 4
	staff_btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	UITheme.style_button(staff_btn, UITheme.CYAN, false)
	staff_btn.pressed.connect(func():
		if GameState.hire_staff():
			_full_rebuild("")
	)
	row2.add_child(staff_btn)

func _build_market_tab() -> void:
	_add_section_title(I18n.t("market_potions") + " & " + I18n.t("market_central"), UITheme.CYAN)
	var quick_row: HBoxContainer = HBoxContainer.new()
	quick_row.add_theme_constant_override("separation", 10)
	_tab_content.add_child(quick_row)

	var pot_btn: Button = Button.new()
	pot_btn.text = I18n.t("lbl_potions") + " x1 — " + I18n.tf("btn_buy", [35])
	pot_btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	UITheme.style_button(pot_btn, UITheme.EMERALD, true)
	pot_btn.pressed.connect(func():
		GameState.buy_potion(1)
		_full_rebuild("")
	)
	quick_row.add_child(pot_btn)

	var unit: int = maxi(5, GameState.market_ingredient_price - (2 if GameState.apostle_id == "deepseek" else 0))
	var ing_btn: Button = Button.new()
	ing_btn.text = I18n.t("lbl_ingredients") + " x5 — " + I18n.tf("btn_buy", [unit * 5])
	ing_btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	UITheme.style_button(ing_btn, UITheme.CYAN, true)
	ing_btn.pressed.connect(func():
		GameState.buy_direct_ingredients(5)
		_full_rebuild("")
	)
	quick_row.add_child(ing_btn)

	_add_section_title(I18n.t("market_weapons"), UITheme.GOLD)
	for i in range(1, GameState.WEAPONS.size()):
		var w: Dictionary = GameState.WEAPONS[i]
		var wb: Button = Button.new()
		var w_name: String = str(w.get(I18n.locale, w["en"]))
		var owned: bool = GameState.weapon_tier >= i
		wb.text = "%s (+%d ATK / +%d MAG) — %s" % [w_name, int(w["atk"]), int(w["mag"]), I18n.t("btn_owned") if owned else I18n.tf("btn_buy", [int(w["cost"])])]
		wb.disabled = owned
		UITheme.style_button(wb, UITheme.GOLD, not owned)
		wb.pressed.connect(func():
			if GameState.buy_weapon(i):
				_full_rebuild("")
		)
		_tab_content.add_child(wb)

	_add_section_title(I18n.t("market_armors"), UITheme.CYAN)
	for i in range(1, GameState.ARMORS.size()):
		var a: Dictionary = GameState.ARMORS[i]
		var ab: Button = Button.new()
		var a_name: String = str(a.get(I18n.locale, a["en"]))
		var owned: bool = GameState.armor_tier >= i
		ab.text = "%s (+%d DEF / +%d HP) — %s" % [a_name, int(a["def"]), int(a["hp"]), I18n.t("btn_owned") if owned else I18n.tf("btn_buy", [int(a["cost"])])]
		ab.disabled = owned
		UITheme.style_button(ab, UITheme.CYAN, not owned)
		ab.pressed.connect(func():
			if GameState.buy_armor(i):
				_full_rebuild("")
		)
		_tab_content.add_child(ab)

func _build_home_tab() -> void:
	var cur: Dictionary = GameState.HOUSES[GameState.house_tier]
	_add_section_title(I18n.t("lbl_house") + ": " + str(cur.get(I18n.locale, cur["en"])), UITheme.GOLD)
	var bonus_l: Label = Label.new()
	bonus_l.text = "+%d Max HP  |  +%d ATK/MAG/DEF" % [int(cur["bonus_hp"]), int(cur["bonus_stat"])]
	bonus_l.add_theme_color_override("font_color", UITheme.EMERALD)
	_tab_content.add_child(bonus_l)

	var rest_btn: Button = Button.new()
	rest_btn.text = I18n.t("house_rest")
	UITheme.style_button(rest_btn, UITheme.EMERALD, true)
	rest_btn.pressed.connect(func():
		GameState.rest_at_home()
		_full_rebuild("")
	)
	_tab_content.add_child(rest_btn)

	if GameState.house_tier < GameState.HOUSES.size() - 1:
		var nxt: Dictionary = GameState.HOUSES[GameState.house_tier + 1]
		var up_btn: Button = Button.new()
		up_btn.text = str(nxt.get(I18n.locale, nxt["en"])) + " — " + I18n.tf("house_upgrade", [int(nxt["cost"])])
		UITheme.style_button(up_btn, UITheme.GOLD, true)
		up_btn.pressed.connect(func():
			if GameState.upgrade_house():
				_full_rebuild("")
		)
		_tab_content.add_child(up_btn)
	else:
		var mx: Label = Label.new()
		mx.text = I18n.t("house_max")
		mx.add_theme_color_override("font_color", UITheme.GOLD)
		_tab_content.add_child(mx)

func _build_guild_tab() -> void:
	_add_section_title(I18n.tf("guild_party_title", [GameState.party.size()]), UITheme.CRIMSON)

	var enter_btn: Button = Button.new()
	enter_btn.text = I18n.tf("guild_enter_dungeon", [GameState.dungeon_floor])
	enter_btn.custom_minimum_size = Vector2(0, 48)
	enter_btn.add_theme_font_size_override("font_size", 17)
	UITheme.style_button(enter_btn, UITheme.CRIMSON, true)
	enter_btn.pressed.connect(func():
		GameState.start_dungeon_expedition()
	)
	_tab_content.add_child(enter_btn)

	# Active party list
	for i in range(GameState.party.size()):
		var m: Dictionary = GameState.party[i]
		var row: HBoxContainer = HBoxContainer.new()
		row.add_theme_constant_override("separation", 8)
		_tab_content.add_child(row)
		var lbl: Label = Label.new()
		lbl.text = "[%s] %s  Lv.%d  HP:%d  ATK:%d" % [str(m["rank"]), str(m.get(I18n.locale, m["en"])), int(m["level"]), int(m["max_hp"]), int(m["atk"])]
		lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		lbl.add_theme_color_override("font_color", UITheme.EMERALD)
		row.add_child(lbl)
		var dis: Button = Button.new()
		dis.text = I18n.t("guild_dismiss")
		UITheme.style_button(dis, UITheme.GOLD_DIM, false)
		dis.pressed.connect(func():
			GameState.dismiss_party_member(i)
			_full_rebuild("")
		)
		row.add_child(dis)

	var ref_btn: Button = Button.new()
	ref_btn.text = I18n.tf("guild_refresh", [25])
	UITheme.style_button(ref_btn, UITheme.CYAN, false)
	ref_btn.pressed.connect(func():
		if GameState.refresh_guild_candidates(false):
			_full_rebuild("")
	)
	_tab_content.add_child(ref_btn)

	# Recruitable candidates
	for i in range(GameState.guild_candidates.size()):
		var c: Dictionary = GameState.guild_candidates[i]
		var row: HBoxContainer = HBoxContainer.new()
		row.add_theme_constant_override("separation", 8)
		_tab_content.add_child(row)
		var cl: Label = Label.new()
		cl.text = "[%s] %s  Lv.%d  HP:%d  ATK:%d" % [str(c["rank"]), str(c.get(I18n.locale, c["en"])), int(c["level"]), int(c["max_hp"]), int(c["atk"])]
		cl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		row.add_child(cl)
		var rec: Button = Button.new()
		rec.text = I18n.tf("guild_recruit", [int(c["cost"])])
		rec.disabled = GameState.party.size() >= 3
		UITheme.style_button(rec, UITheme.GOLD, GameState.party.size() < 3)
		rec.pressed.connect(func():
			if GameState.recruit_candidate(i):
				_full_rebuild("")
		)
		row.add_child(rec)

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and not event.echo:
		match event.keycode:
			KEY_1:
				active_tab = "street"; _full_rebuild("")
			KEY_2:
				active_tab = "shop"; _full_rebuild("")
			KEY_3:
				active_tab = "market"; _full_rebuild("")
			KEY_4:
				active_tab = "home"; _full_rebuild("")
			KEY_5:
				active_tab = "guild"; _full_rebuild("")
