extends Control

signal journey_started()

const APOSTLES: Array[String] = ["gemini", "claude", "chatgpt", "deepseek", "grok"]
const TOWNS: Array[String] = ["elven", "dwarven", "beastkin"]

var selected_apostle: String = "gemini"
var selected_town: String = "elven"
var player_name: String = ""
var _standee_rect: TextureRect = null
var _name_edit: LineEdit = null
var _t: float = 0.0

func _ready() -> void:
	player_name = GameState.roll_random_name()
	I18n.locale_changed.connect(_on_locale_changed)
	_rebuild("")

func _exit_tree() -> void:
	if I18n.locale_changed.is_connected(_on_locale_changed):
		I18n.locale_changed.disconnect(_on_locale_changed)

func _on_locale_changed(_loc: String) -> void:
	player_name = GameState.roll_random_name()
	_rebuild("")

func _process(delta: float) -> void:
	_t += delta
	if _standee_rect and is_instance_valid(_standee_rect):
		_standee_rect.offset_top = sin(_t * 1.9) * 5.0
		_standee_rect.offset_bottom = sin(_t * 1.9) * 5.0

func _rebuild(_loc: String) -> void:
	for ch in get_children():
		ch.queue_free()

	# Full-screen illustrated fantasy town backdrop — open, airy Aura Kingdom showcase!
	var bg_tex: TextureRect = TextureRect.new()
	bg_tex.set_anchors_preset(Control.PRESET_FULL_RECT)
	bg_tex.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	bg_tex.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	var t_bg: Texture2D = load("res://assets/backgrounds/%s.webp" % selected_town)
	if t_bg:
		bg_tex.texture = t_bg
	add_child(bg_tex)

	# Very soft warm edge gradient veil so center heroine & scenery shine brightly
	var veil: ColorRect = ColorRect.new()
	veil.set_anchors_preset(Control.PRESET_FULL_RECT)
	veil.color = Color(0.08, 0.05, 0.03, 0.22)
	veil.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(veil)

	# Soft radiant halo circle painted behind the center heroine standee
	var halo: Control = Control.new()
	halo.set_anchors_preset(Control.PRESET_FULL_RECT)
	halo.mouse_filter = Control.MOUSE_FILTER_IGNORE
	halo.draw.connect(func():
		var c: Vector2 = Vector2(halo.size.x * 0.5, halo.size.y * 0.54)
		for i in range(6):
			var r: float = 120.0 + float(i) * 34.0
			var a: float = 0.06 - float(i) * 0.008
			halo.draw_circle(c, r, Color(1.0, 0.92, 0.68, maxf(0.01, a)))
	)
	add_child(halo)

	# GRAND CENTER STANDEE (Aura Kingdom hero presentation!)
	var center_stage: Control = Control.new()
	center_stage.set_anchors_preset(Control.PRESET_FULL_RECT)
	center_stage.offset_left = 300
	center_stage.offset_right = -300
	center_stage.offset_top = 82
	center_stage.offset_bottom = -20
	center_stage.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(center_stage)

	_standee_rect = TextureRect.new()
	_standee_rect.set_anchors_preset(Control.PRESET_FULL_RECT)
	_standee_rect.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	_standee_rect.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	var s_tex: Texture2D = load("res://assets/standees/%s.webp" % selected_apostle)
	if s_tex:
		_standee_rect.texture = s_tex
	center_stage.add_child(_standee_rect)

	# Floating Top Title & Language Pills (borderless elegant header)
	var top_h: HBoxContainer = HBoxContainer.new()
	top_h.set_anchors_preset(Control.PRESET_TOP_WIDE)
	top_h.offset_left = 28; top_h.offset_right = -28; top_h.offset_top = 18; top_h.offset_bottom = 78
	top_h.add_theme_constant_override("separation", 10)
	add_child(top_h)

	var title_v: VBoxContainer = VBoxContainer.new()
	title_v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	title_v.add_theme_constant_override("separation", 1)
	top_h.add_child(title_v)

	var title_l: Label = Label.new()
	title_l.text = I18n.t("game_title")
	title_l.add_theme_font_size_override("font_size", 32)
	title_l.add_theme_color_override("font_color", Color(1.0, 0.96, 0.86))
	UITheme.apply_crisp_outline(title_l, 4, Color(0.14, 0.08, 0.03, 0.94))
	title_v.add_child(title_l)

	var sub_l: Label = Label.new()
	sub_l.text = I18n.t("game_subtitle")
	sub_l.add_theme_font_size_override("font_size", 13)
	sub_l.add_theme_color_override("font_color", Color(0.98, 0.86, 0.56))
	UITheme.apply_crisp_outline(sub_l, 3, Color(0.12, 0.06, 0.02, 0.92))
	title_v.add_child(sub_l)

	for loc_pair in [["zh-TW", "繁體中文"], ["en", "EN"], ["ja", "日本語"]]:
		var lb: Button = Button.new()
		lb.text = str(loc_pair[1])
		var code: String = str(loc_pair[0])
		UITheme.style_glass_button(lb, UITheme.GOLD_BRIGHT, I18n.locale == code)
		lb.pressed.connect(func():
			AudioSynth.play("click")
			I18n.set_locale(code)
		)
		top_h.add_child(lb)

	# LEFT FLOATING GLASS PANEL: Apostle Picker + Custom Player Name + Random Name
	var left_panel: PanelContainer = PanelContainer.new()
	left_panel.set_anchors_preset(Control.PRESET_LEFT_WIDE)
	left_panel.offset_left = 26; left_panel.offset_right = 336
	left_panel.offset_top = 104; left_panel.offset_bottom = -34
	left_panel.add_theme_stylebox_override("panel", UITheme.make_glass_panel(Color(0.11, 0.08, 0.06, 0.68), Color(0.96, 0.82, 0.48, 0.72), 16, 16))
	add_child(left_panel)

	var lv: VBoxContainer = VBoxContainer.new()
	lv.add_theme_constant_override("separation", 10)
	left_panel.add_child(lv)

	var ap_hdr: Label = Label.new()
	ap_hdr.text = I18n.t("step_apostle")
	ap_hdr.add_theme_font_size_override("font_size", 15)
	ap_hdr.add_theme_color_override("font_color", UITheme.GOLD_BRIGHT)
	lv.add_child(ap_hdr)

	var ap_grid: GridContainer = GridContainer.new()
	ap_grid.columns = 2
	ap_grid.add_theme_constant_override("h_separation", 6)
	ap_grid.add_theme_constant_override("v_separation", 6)
	lv.add_child(ap_grid)

	for ap in APOSTLES:
		var ab: Button = Button.new()
		ab.text = I18n.t("apostle_" + ap)
		ab.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		UITheme.style_glass_button(ab, UITheme.GOLD_BRIGHT, selected_apostle == ap)
		ab.pressed.connect(func():
			AudioSynth.play("click")
			selected_apostle = ap
			_rebuild("")
		)
		ap_grid.add_child(ab)

	var bio_lbl: Label = Label.new()
	bio_lbl.text = I18n.t("apostle_bio_" + selected_apostle)
	bio_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	bio_lbl.add_theme_font_size_override("font_size", 12)
	bio_lbl.add_theme_color_override("font_color", Color(0.96, 0.92, 0.84))
	lv.add_child(bio_lbl)

	var sep: HSeparator = HSeparator.new()
	lv.add_child(sep)

	var nm_hdr: Label = Label.new()
	nm_hdr.text = I18n.t("step_name")
	nm_hdr.add_theme_font_size_override("font_size", 15)
	nm_hdr.add_theme_color_override("font_color", UITheme.GOLD_BRIGHT)
	lv.add_child(nm_hdr)

	var nm_h: HBoxContainer = HBoxContainer.new()
	nm_h.add_theme_constant_override("separation", 6)
	lv.add_child(nm_h)

	_name_edit = LineEdit.new()
	_name_edit.text = player_name
	_name_edit.placeholder_text = I18n.t("name_placeholder")
	_name_edit.max_length = 16
	_name_edit.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var le_sb: StyleBoxFlat = StyleBoxFlat.new()
	le_sb.bg_color = Color(0.97, 0.93, 0.84, 0.94)
	le_sb.border_color = UITheme.GOLD
	le_sb.set_border_width_all(2)
	le_sb.set_corner_radius_all(8)
	le_sb.content_margin_left = 10; le_sb.content_margin_right = 10; le_sb.content_margin_top = 6; le_sb.content_margin_bottom = 6
	_name_edit.add_theme_stylebox_override("normal", le_sb)
	_name_edit.add_theme_stylebox_override("focus", le_sb)
	_name_edit.add_theme_color_override("font_color", UITheme.INK)
	_name_edit.text_changed.connect(func(txt): player_name = txt)
	nm_h.add_child(_name_edit)

	var rnd_b: Button = Button.new()
	rnd_b.text = I18n.t("btn_random_name")
	UITheme.style_glass_button(rnd_b, Color(0.46, 0.82, 0.96), false)
	rnd_b.pressed.connect(func():
		AudioSynth.play("click")
		player_name = GameState.roll_random_name()
		if _name_edit:
			_name_edit.text = player_name
	)
	nm_h.add_child(rnd_b)

	var intro_box: PanelContainer = PanelContainer.new()
	intro_box.size_flags_vertical = Control.SIZE_EXPAND_FILL
	intro_box.add_theme_stylebox_override("panel", UITheme.make_glass_panel(Color(0.99, 0.96, 0.88, 0.14), Color(0.96, 0.84, 0.56, 0.35), 10, 10))
	lv.add_child(intro_box)

	var quote_l: Label = Label.new()
	quote_l.text = "「" + GameState.get_apostle_intro_line(selected_apostle) + "」"
	quote_l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	quote_l.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	quote_l.add_theme_font_size_override("font_size", 13)
	quote_l.add_theme_color_override("font_color", Color(1.0, 0.96, 0.86))
	intro_box.add_child(quote_l)

	# RIGHT FLOATING GLASS PANEL: Starting Town + Guild Class Note + Big Launch CTA (NO job picker!)
	var right_panel: PanelContainer = PanelContainer.new()
	right_panel.set_anchors_preset(Control.PRESET_RIGHT_WIDE)
	right_panel.offset_left = -336; right_panel.offset_right = -26
	right_panel.offset_top = 104; right_panel.offset_bottom = -34
	right_panel.add_theme_stylebox_override("panel", UITheme.make_glass_panel(Color(0.11, 0.08, 0.06, 0.68), Color(0.96, 0.82, 0.48, 0.72), 16, 16))
	add_child(right_panel)

	var rv: VBoxContainer = VBoxContainer.new()
	rv.add_theme_constant_override("separation", 10)
	right_panel.add_child(rv)

	var tw_hdr: Label = Label.new()
	tw_hdr.text = I18n.t("step_town")
	tw_hdr.add_theme_font_size_override("font_size", 15)
	tw_hdr.add_theme_color_override("font_color", UITheme.GOLD_BRIGHT)
	rv.add_child(tw_hdr)

	for tw in TOWNS:
		var tb: Button = Button.new()
		tb.text = I18n.t("town_" + tw) + "\n" + I18n.t("town_desc_" + tw)
		tb.alignment = HORIZONTAL_ALIGNMENT_LEFT
		tb.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		tb.custom_minimum_size = Vector2(0, 68)
		tb.add_theme_font_size_override("font_size", 13)
		UITheme.style_glass_button(tb, Color(0.46, 0.78, 0.98), selected_town == tw)
		tb.pressed.connect(func():
			AudioSynth.play("click")
			selected_town = tw
			_rebuild("")
		)
		rv.add_child(tb)

	var guild_note: PanelContainer = PanelContainer.new()
	guild_note.add_theme_stylebox_override("panel", UITheme.make_glass_panel(Color(0.24, 0.16, 0.08, 0.56), Color(0.96, 0.80, 0.42, 0.45), 10, 10))
	rv.add_child(guild_note)

	var gn_l: Label = Label.new()
	gn_l.text = "* " + I18n.t("hint_guild_job")
	gn_l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	gn_l.add_theme_font_size_override("font_size", 12)
	gn_l.add_theme_color_override("font_color", Color(0.99, 0.92, 0.72))
	guild_note.add_child(gn_l)

	var spacer: Control = Control.new()
	spacer.size_flags_vertical = Control.SIZE_EXPAND_FILL
	rv.add_child(spacer)

	var start_btn: Button = Button.new()
	start_btn.text = I18n.t("btn_begin_journey")
	start_btn.custom_minimum_size = Vector2(0, 56)
	start_btn.add_theme_font_size_override("font_size", 19)
	UITheme.style_glass_button(start_btn, UITheme.GOLD_BRIGHT, true)
	start_btn.pressed.connect(_on_begin_pressed)
	rv.add_child(start_btn)

func _on_begin_pressed() -> void:
	AudioSynth.play("victory")
	GameState.start_new_game(selected_apostle, selected_town, player_name)
	emit_signal("journey_started")

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and not event.echo:
		if _name_edit and _name_edit.has_focus():
			return
		if event.keycode == KEY_ENTER or event.keycode == KEY_KP_ENTER:
			_on_begin_pressed()
