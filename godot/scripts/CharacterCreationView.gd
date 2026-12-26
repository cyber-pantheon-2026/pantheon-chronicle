extends Control

signal journey_started()

const APOSTLES: Array[String] = ["gemini", "claude", "chatgpt", "deepseek", "grok"]
const TOWNS: Array[String] = ["elven", "dwarven", "beastkin"]
const JOBS: Array[String] = ["mage", "swordsman", "rogue"]

var selected_apostle: String = "gemini"
var selected_town: String = "elven"
var selected_job: String = "mage"

func _ready() -> void:
	I18n.locale_changed.connect(_rebuild)
	_rebuild("")

func _exit_tree() -> void:
	if I18n.locale_changed.is_connected(_rebuild):
		I18n.locale_changed.disconnect(_rebuild)

func _rebuild(_loc: String) -> void:
	for ch in get_children():
		ch.queue_free()

	# Full-screen illustrated fantasy town background that changes live as you pick towns!
	var bg_tex: TextureRect = TextureRect.new()
	bg_tex.set_anchors_preset(Control.PRESET_FULL_RECT)
	bg_tex.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	bg_tex.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	var t_bg: Texture2D = load("res://assets/backgrounds/%s.webp" % selected_town)
	if t_bg:
		bg_tex.texture = t_bg
	add_child(bg_tex)

	var warm_veil: ColorRect = ColorRect.new()
	warm_veil.set_anchors_preset(Control.PRESET_FULL_RECT)
	warm_veil.color = Color(0.18, 0.11, 0.06, 0.36)
	add_child(warm_veil)

	var margin: MarginContainer = MarginContainer.new()
	margin.set_anchors_preset(Control.PRESET_FULL_RECT)
	margin.add_theme_constant_override("margin_left", 24)
	margin.add_theme_constant_override("margin_right", 24)
	margin.add_theme_constant_override("margin_top", 16)
	margin.add_theme_constant_override("margin_bottom", 18)
	add_child(margin)

	var root_v: VBoxContainer = VBoxContainer.new()
	root_v.add_theme_constant_override("separation", 12)
	margin.add_child(root_v)

	# Walnut Wood & Gold Top Header
	var top_bar: PanelContainer = PanelContainer.new()
	top_bar.add_theme_stylebox_override("panel", UITheme.make_wood_bar(16))
	root_v.add_child(top_bar)

	var header: HBoxContainer = HBoxContainer.new()
	header.add_theme_constant_override("separation", 10)
	top_bar.add_child(header)

	var title_box: VBoxContainer = VBoxContainer.new()
	title_box.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	header.add_child(title_box)

	var title_lbl: Label = Label.new()
	title_lbl.text = I18n.t("game_title")
	title_lbl.add_theme_font_size_override("font_size", 28)
	title_lbl.add_theme_color_override("font_color", UITheme.GOLD_BRIGHT)
	title_box.add_child(title_lbl)

	var sub_lbl: Label = Label.new()
	sub_lbl.text = I18n.t("game_subtitle")
	sub_lbl.add_theme_font_size_override("font_size", 13)
	sub_lbl.add_theme_color_override("font_color", UITheme.PARCHMENT)
	title_box.add_child(sub_lbl)

	if GameState.has_save_file():
		var cont_btn: Button = Button.new()
		cont_btn.text = I18n.t("btn_continue")
		UITheme.style_button(cont_btn, UITheme.EMERALD, true)
		cont_btn.pressed.connect(func():
			AudioSynth.play("coin")
			if GameState.load_game():
				emit_signal("journey_started")
		)
		header.add_child(cont_btn)

	for loc_pair in [["zh-TW", "繁體中文"], ["en", "English"], ["ja", "日本語"]]:
		var lb: Button = Button.new()
		lb.text = str(loc_pair[1])
		var code: String = str(loc_pair[0])
		UITheme.style_button(lb, UITheme.GOLD_BRIGHT, I18n.locale == code)
		lb.pressed.connect(func():
			AudioSynth.play("click")
			I18n.set_locale(code)
		)
		header.add_child(lb)

	# Body: Left Large AI Girl Standee Showcase | Right Parchment Selectors
	var body_h: HBoxContainer = HBoxContainer.new()
	body_h.size_flags_vertical = Control.SIZE_EXPAND_FILL
	body_h.add_theme_constant_override("separation", 18)
	root_v.add_child(body_h)

	# Left: Full-height Character Standee Stage
	var left_v: VBoxContainer = VBoxContainer.new()
	left_v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	left_v.size_flags_stretch_ratio = 1.0
	left_v.add_theme_constant_override("separation", 8)
	body_h.add_child(left_v)

	# Dialogue speech bubble over standee
	var bubble: PanelContainer = PanelContainer.new()
	bubble.add_theme_stylebox_override("panel", UITheme.make_bubble())
	left_v.add_child(bubble)

	var intro_lbl: Label = Label.new()
	intro_lbl.text = I18n.t("apostle_" + selected_apostle) + "：「" + GameState.get_apostle_intro_line(selected_apostle) + "」"
	intro_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	intro_lbl.add_theme_font_size_override("font_size", 14)
	intro_lbl.add_theme_color_override("font_color", UITheme.INK)
	bubble.add_child(intro_lbl)

	# Large high-res RGBA standee directly standing over illustrated fantasy town!
	var standee_rect: TextureRect = TextureRect.new()
	standee_rect.size_flags_vertical = Control.SIZE_EXPAND_FILL
	standee_rect.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	standee_rect.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	var s_tex: Texture2D = load("res://assets/standees/%s.webp" % selected_apostle)
	if s_tex:
		standee_rect.texture = s_tex
	left_v.add_child(standee_rect)

	# Apostle Picker Row at bottom-left
	var ap_row: HBoxContainer = HBoxContainer.new()
	ap_row.add_theme_constant_override("separation", 6)
	left_v.add_child(ap_row)
	for ap in APOSTLES:
		var b: Button = Button.new()
		b.text = I18n.t("apostle_" + ap).split(" · ")[0]
		b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		UITheme.style_button(b, UITheme.GOLD, selected_apostle == ap)
		b.pressed.connect(func():
			AudioSynth.play("click")
			selected_apostle = ap
			_rebuild("")
		)
		ap_row.add_child(b)

	# Right: Parchment Creation Book
	var book: PanelContainer = PanelContainer.new()
	book.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	book.size_flags_stretch_ratio = 1.05
	book.add_theme_stylebox_override("panel", UITheme.make_panel(UITheme.PARCHMENT, UITheme.WOOD_FRAME, 14, 18))
	body_h.add_child(book)

	var rv: VBoxContainer = VBoxContainer.new()
	rv.add_theme_constant_override("separation", 10)
	book.add_child(rv)

	var ap_bio_card: PanelContainer = PanelContainer.new()
	ap_bio_card.add_theme_stylebox_override("panel", UITheme.make_panel(UITheme.PARCHMENT_CARD, UITheme.GOLD, 10, 10))
	rv.add_child(ap_bio_card)
	var bv: VBoxContainer = VBoxContainer.new()
	bv.add_theme_constant_override("separation", 3)
	ap_bio_card.add_child(bv)
	var ap_t: Label = Label.new()
	ap_t.text = I18n.t("step_apostle") + " — " + I18n.t("apostle_" + selected_apostle)
	ap_t.add_theme_font_size_override("font_size", 16)
	ap_t.add_theme_color_override("font_color", UITheme.WOOD_FRAME)
	bv.add_child(ap_t)
	var ap_b: Label = Label.new()
	ap_b.text = I18n.t("apostle_bio_" + selected_apostle)
	ap_b.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	ap_b.add_theme_font_size_override("font_size", 13)
	ap_b.add_theme_color_override("font_color", UITheme.INK_SOFT)
	bv.add_child(ap_b)

	var s2: Label = Label.new()
	s2.text = I18n.t("step_town")
	s2.add_theme_font_size_override("font_size", 16)
	s2.add_theme_color_override("font_color", UITheme.SAPPHIRE)
	rv.add_child(s2)

	for tw in TOWNS:
		var tb: Button = Button.new()
		tb.text = I18n.t("town_" + tw) + " — " + I18n.t("town_desc_" + tw)
		tb.alignment = HORIZONTAL_ALIGNMENT_LEFT
		tb.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		UITheme.style_button(tb, UITheme.SAPPHIRE, selected_town == tw)
		tb.pressed.connect(func():
			AudioSynth.play("click")
			selected_town = tw
			_rebuild("")
		)
		rv.add_child(tb)

	var s3: Label = Label.new()
	s3.text = I18n.t("step_job")
	s3.add_theme_font_size_override("font_size", 16)
	s3.add_theme_color_override("font_color", UITheme.CRIMSON)
	rv.add_child(s3)

	var j_row: VBoxContainer = VBoxContainer.new()
	j_row.add_theme_constant_override("separation", 6)
	rv.add_child(j_row)
	for jb in JOBS:
		var jbtn: Button = Button.new()
		jbtn.text = I18n.t("job_" + jb) + " — " + I18n.t("job_desc_" + jb)
		jbtn.alignment = HORIZONTAL_ALIGNMENT_LEFT
		UITheme.style_button(jbtn, UITheme.CRIMSON, selected_job == jb)
		jbtn.pressed.connect(func():
			AudioSynth.play("click")
			selected_job = jb
			_rebuild("")
		)
		j_row.add_child(jbtn)

	var spacer: Control = Control.new()
	spacer.size_flags_vertical = Control.SIZE_EXPAND_FILL
	rv.add_child(spacer)

	var start_btn: Button = Button.new()
	start_btn.text = I18n.t("btn_begin_journey")
	start_btn.custom_minimum_size = Vector2(0, 52)
	start_btn.add_theme_font_size_override("font_size", 20)
	UITheme.style_button(start_btn, UITheme.GOLD, true)
	start_btn.pressed.connect(_on_begin_pressed)
	rv.add_child(start_btn)

func _on_begin_pressed() -> void:
	AudioSynth.play("victory")
	GameState.start_new_game(selected_apostle, selected_town, selected_job)
	emit_signal("journey_started")

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and not event.echo:
		if event.keycode == KEY_ENTER or event.keycode == KEY_KP_ENTER:
			_on_begin_pressed()
