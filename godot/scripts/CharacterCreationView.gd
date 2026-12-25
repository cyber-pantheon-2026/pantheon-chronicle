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

func _rebuild(_loc: String) -> void:
	for ch in get_children():
		ch.queue_free()

	var bg: ColorRect = ColorRect.new()
	bg.color = UITheme.BG_VOID
	bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(bg)

	var margin: MarginContainer = MarginContainer.new()
	margin.set_anchors_preset(Control.PRESET_FULL_RECT)
	margin.add_theme_constant_override("margin_left", 28)
	margin.add_theme_constant_override("margin_right", 28)
	margin.add_theme_constant_override("margin_top", 20)
	margin.add_theme_constant_override("margin_bottom", 20)
	add_child(margin)

	var root_v: VBoxContainer = VBoxContainer.new()
	root_v.add_theme_constant_override("separation", 14)
	margin.add_child(root_v)

	# Header Row
	var header: HBoxContainer = HBoxContainer.new()
	header.add_theme_constant_override("separation", 12)
	root_v.add_child(header)

	var title_box: VBoxContainer = VBoxContainer.new()
	title_box.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	header.add_child(title_box)

	var title_lbl: Label = Label.new()
	title_lbl.text = I18n.t("game_title")
	title_lbl.add_theme_font_size_override("font_size", 28)
	title_lbl.add_theme_color_override("font_color", UITheme.GOLD)
	title_box.add_child(title_lbl)

	var sub_lbl: Label = Label.new()
	sub_lbl.text = I18n.t("game_subtitle")
	sub_lbl.add_theme_font_size_override("font_size", 14)
	sub_lbl.add_theme_color_override("font_color", UITheme.TEXT_SUB)
	title_box.add_child(sub_lbl)

	# Continue Save button if available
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

	# Language Switcher (pure monolingual labels)
	for loc_pair in [["zh-TW", "繁體中文"], ["en", "English"], ["ja", "日本語"]]:
		var lb: Button = Button.new()
		lb.text = str(loc_pair[1])
		var code: String = str(loc_pair[0])
		UITheme.style_button(lb, UITheme.CYAN, I18n.locale == code)
		lb.pressed.connect(func():
			AudioSynth.play("click")
			I18n.set_locale(code)
		)
		header.add_child(lb)

	# Main 2-column selector layout
	var body_h: HBoxContainer = HBoxContainer.new()
	body_h.size_flags_vertical = Control.SIZE_EXPAND_FILL
	body_h.add_theme_constant_override("separation", 18)
	root_v.add_child(body_h)

	# Left Column: Apostle Portrait & Bio + 5 Apostle Picker
	var left_panel: PanelContainer = PanelContainer.new()
	left_panel.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	left_panel.size_flags_stretch_ratio = 1.15
	left_panel.add_theme_stylebox_override("panel", UITheme.make_panel(UITheme.BG_PANEL, UITheme.GOLD_DIM, 12, 16))
	body_h.add_child(left_panel)

	var left_v: VBoxContainer = VBoxContainer.new()
	left_v.add_theme_constant_override("separation", 10)
	left_panel.add_child(left_v)

	var s1: Label = Label.new()
	s1.text = I18n.t("step_apostle")
	s1.add_theme_font_size_override("font_size", 17)
	s1.add_theme_color_override("font_color", UITheme.GOLD)
	left_v.add_child(s1)

	var ap_row: HBoxContainer = HBoxContainer.new()
	ap_row.add_theme_constant_override("separation", 8)
	left_v.add_child(ap_row)
	for ap in APOSTLES:
		var b: Button = Button.new()
		b.text = I18n.t("apostle_" + ap)
		b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		UITheme.style_button(b, UITheme.GOLD, selected_apostle == ap)
		b.pressed.connect(func():
			AudioSynth.play("click")
			selected_apostle = ap
			_rebuild("")
		)
		ap_row.add_child(b)

	# Selected Apostle Showcase
	var showcase: HBoxContainer = HBoxContainer.new()
	showcase.size_flags_vertical = Control.SIZE_EXPAND_FILL
	showcase.add_theme_constant_override("separation", 16)
	left_v.add_child(showcase)

	var portrait_rect: TextureRect = TextureRect.new()
	portrait_rect.custom_minimum_size = Vector2(210, 230)
	portrait_rect.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	portrait_rect.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	var tex: Texture2D = load("res://assets/portraits/%s.webp" % selected_apostle)
	if tex:
		portrait_rect.texture = tex
	showcase.add_child(portrait_rect)

	var bio_v: VBoxContainer = VBoxContainer.new()
	bio_v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	bio_v.add_theme_constant_override("separation", 10)
	showcase.add_child(bio_v)

	var ap_name: Label = Label.new()
	ap_name.text = I18n.t("apostle_" + selected_apostle)
	ap_name.add_theme_font_size_override("font_size", 22)
	ap_name.add_theme_color_override("font_color", UITheme.GOLD)
	bio_v.add_child(ap_name)

	var bio_lbl: Label = Label.new()
	bio_lbl.text = I18n.t("apostle_bio_" + selected_apostle)
	bio_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	bio_lbl.add_theme_color_override("font_color", UITheme.TEXT_MAIN)
	bio_v.add_child(bio_lbl)

	var combo_preview: Label = Label.new()
	combo_preview.text = "✦ " + I18n.t("town_" + selected_town) + " × " + I18n.t("job_" + selected_job)
	combo_preview.add_theme_color_override("font_color", UITheme.CYAN)
	combo_preview.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	bio_v.add_child(combo_preview)

	# Right Column: Starting Town + Starting Class
	var right_v: VBoxContainer = VBoxContainer.new()
	right_v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	right_v.add_theme_constant_override("separation", 14)
	body_h.add_child(right_v)

	# Town Selection Panel
	var town_panel: PanelContainer = PanelContainer.new()
	town_panel.size_flags_vertical = Control.SIZE_EXPAND_FILL
	town_panel.add_theme_stylebox_override("panel", UITheme.make_panel(UITheme.BG_PANEL, UITheme.CYAN, 12, 14))
	right_v.add_child(town_panel)

	var tv: VBoxContainer = VBoxContainer.new()
	tv.add_theme_constant_override("separation", 8)
	town_panel.add_child(tv)

	var s2: Label = Label.new()
	s2.text = I18n.t("step_town")
	s2.add_theme_font_size_override("font_size", 17)
	s2.add_theme_color_override("font_color", UITheme.CYAN)
	tv.add_child(s2)

	for tw in TOWNS:
		var tb: Button = Button.new()
		tb.text = I18n.t("town_" + tw) + " — " + I18n.t("town_desc_" + tw)
		tb.alignment = HORIZONTAL_ALIGNMENT_LEFT
		tb.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		UITheme.style_button(tb, UITheme.CYAN, selected_town == tw)
		tb.pressed.connect(func():
			AudioSynth.play("click")
			selected_town = tw
			_rebuild("")
		)
		tv.add_child(tb)

	# Class Selection Panel
	var job_panel: PanelContainer = PanelContainer.new()
	job_panel.size_flags_vertical = Control.SIZE_EXPAND_FILL
	job_panel.add_theme_stylebox_override("panel", UITheme.make_panel(UITheme.BG_PANEL, UITheme.CRIMSON, 12, 14))
	right_v.add_child(job_panel)

	var jv: VBoxContainer = VBoxContainer.new()
	jv.add_theme_constant_override("separation", 8)
	job_panel.add_child(jv)

	var s3: Label = Label.new()
	s3.text = I18n.t("step_job")
	s3.add_theme_font_size_override("font_size", 17)
	s3.add_theme_color_override("font_color", UITheme.CRIMSON)
	jv.add_child(s3)

	for jb in JOBS:
		var jbtn: Button = Button.new()
		jbtn.text = I18n.t("job_" + jb) + " — " + I18n.t("job_desc_" + jb)
		jbtn.alignment = HORIZONTAL_ALIGNMENT_LEFT
		jbtn.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		UITheme.style_button(jbtn, UITheme.CRIMSON, selected_job == jb)
		jbtn.pressed.connect(func():
			AudioSynth.play("click")
			selected_job = jb
			_rebuild("")
		)
		jv.add_child(jbtn)

	# Bottom CTA Button
	var start_btn: Button = Button.new()
	start_btn.text = I18n.t("btn_begin_journey")
	start_btn.custom_minimum_size = Vector2(0, 52)
	start_btn.add_theme_font_size_override("font_size", 20)
	UITheme.style_button(start_btn, UITheme.GOLD, true)
	start_btn.pressed.connect(_on_begin_pressed)
	root_v.add_child(start_btn)

func _on_begin_pressed() -> void:
	AudioSynth.play("victory")
	GameState.start_new_game(selected_apostle, selected_town, selected_job)
	emit_signal("journey_started")

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventKey and event.pressed and not event.echo:
		if event.keycode == KEY_ENTER or event.keycode == KEY_KP_ENTER:
			_on_begin_pressed()
