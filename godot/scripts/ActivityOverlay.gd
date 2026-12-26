extends Control

signal finished(result_data: Dictionary)

var plan: Dictionary = {}
var _layer: CanvasLayer = null
var _elapsed: float = 0.0
var _duration: float = 2.4
var _speed_mult: float = 1.0
var _phase_idx: int = -1
var _done_anim: bool = false
var _result_data: Dictionary = {}

var _standee: TextureRect = null
var _phase_lbl: Label = null
var _bubble_lbl: Label = null
var _prog_fill: ColorRect = null
var _prog_pct_lbl: Label = null
var _skip_btn: Button = null
var _result_box: VBoxContainer = null
var _stamp_lbl: Label = null
var _res_lines_lbl: Label = null
var _time_lbl: Label = null
var _confirm_btn: Button = null
var _sparkles: Control = null
var _spark_t: float = 0.0

func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	_duration = float(plan.get("duration", 2.4))
	_build_ui()
	_update_phase(0)
	AudioSynth.play("click")

func _exit_tree() -> void:
	if _layer and is_instance_valid(_layer):
		_layer.queue_free()

func _build_ui() -> void:
	_layer = CanvasLayer.new()
	_layer.layer = 30
	add_child(_layer)

	var root: Control = Control.new()
	root.theme = UITheme.create_theme()
	root.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_layer.add_child(root)

	# Full-screen warm twilight veil blocking clicks behind modal
	var veil: ColorRect = ColorRect.new()
	veil.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	veil.color = Color(0.14, 0.08, 0.04, 0.68)
	root.add_child(veil)

	# Floating golden sparkle particles across full viewport
	_sparkles = Control.new()
	_sparkles.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_sparkles.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_sparkles.draw.connect(_draw_sparkles)
	root.add_child(_sparkles)

	# CenterContainer guarantees rock-solid centering regardless of initial size!
	var center: CenterContainer = CenterContainer.new()
	center.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	root.add_child(center)

	var card: PanelContainer = PanelContainer.new()
	card.custom_minimum_size = Vector2(880, 500)
	var accent: Color = plan.get("accent", UITheme.GOLD) as Color
	card.add_theme_stylebox_override("panel", UITheme.make_panel(UITheme.PARCHMENT, UITheme.WOOD_FRAME, 16, 24))
	center.add_child(card)

	var main_h: HBoxContainer = HBoxContainer.new()
	main_h.add_theme_constant_override("separation", 24)
	card.add_child(main_h)

	# Left: Animated Large Standee inside ornate wood frame
	var frame: PanelContainer = PanelContainer.new()
	frame.custom_minimum_size = Vector2(270, 440)
	frame.add_theme_stylebox_override("panel", UITheme.make_panel(Color(0.99, 0.96, 0.89, 0.94), accent, 12, 8))
	main_h.add_child(frame)

	var st_wrap: Control = Control.new()
	st_wrap.size_flags_vertical = Control.SIZE_EXPAND_FILL
	frame.add_child(st_wrap)

	_standee = TextureRect.new()
	_standee.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_standee.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	_standee.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	var st_tex: Texture2D = load("res://assets/standees/%s.webp" % GameState.apostle_id)
	if st_tex:
		_standee.texture = st_tex
	st_wrap.add_child(_standee)

	# Right: Activity Title, Speech Bubble, Progress Bar -> Result Stamp Card
	var rv: VBoxContainer = VBoxContainer.new()
	rv.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	rv.add_theme_constant_override("separation", 14)
	main_h.add_child(rv)

	var title_bar: PanelContainer = PanelContainer.new()
	title_bar.add_theme_stylebox_override("panel", UITheme.make_wood_bar(12))
	rv.add_child(title_bar)

	var title_h: HBoxContainer = HBoxContainer.new()
	title_bar.add_child(title_h)

	var t_lbl: Label = Label.new()
	t_lbl.text = str(plan.get("title", "Activity"))
	t_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	t_lbl.add_theme_font_size_override("font_size", 20)
	t_lbl.add_theme_color_override("font_color", UITheme.GOLD_BRIGHT)
	title_h.add_child(t_lbl)

	var cost_tag: Label = Label.new()
	cost_tag.text = I18n.t("act_cost_slot")
	cost_tag.add_theme_font_size_override("font_size", 12)
	cost_tag.add_theme_color_override("font_color", UITheme.PARCHMENT)
	title_h.add_child(cost_tag)

	var bubble: PanelContainer = PanelContainer.new()
	bubble.add_theme_stylebox_override("panel", UITheme.make_bubble())
	rv.add_child(bubble)

	_bubble_lbl = Label.new()
	_bubble_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_bubble_lbl.add_theme_font_size_override("font_size", 16)
	_bubble_lbl.add_theme_color_override("font_color", UITheme.INK)
	bubble.add_child(_bubble_lbl)

	_phase_lbl = Label.new()
	_phase_lbl.add_theme_font_size_override("font_size", 14)
	_phase_lbl.add_theme_color_override("font_color", UITheme.INK_SOFT)
	rv.add_child(_phase_lbl)

	var bar_bg: Panel = Panel.new()
	bar_bg.custom_minimum_size = Vector2(0, 30)
	var b_sb: StyleBoxFlat = StyleBoxFlat.new()
	b_sb.bg_color = UITheme.PARCHMENT_DARK
	b_sb.border_color = UITheme.WOOD_FRAME
	b_sb.set_border_width_all(2)
	b_sb.set_corner_radius_all(12)
	bar_bg.add_theme_stylebox_override("panel", b_sb)
	rv.add_child(bar_bg)

	_prog_fill = ColorRect.new()
	_prog_fill.color = accent
	_prog_fill.set_anchors_preset(Control.PRESET_LEFT_WIDE)
	_prog_fill.offset_left = 3
	_prog_fill.offset_top = 3
	_prog_fill.offset_bottom = -3
	_prog_fill.anchor_right = 0.0
	bar_bg.add_child(_prog_fill)

	_prog_pct_lbl = Label.new()
	_prog_pct_lbl.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_prog_pct_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_prog_pct_lbl.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	_prog_pct_lbl.add_theme_font_size_override("font_size", 13)
	_prog_pct_lbl.add_theme_color_override("font_color", Color(0.16, 0.09, 0.04))
	_prog_pct_lbl.add_theme_color_override("font_outline_color", Color(0.99, 0.96, 0.88, 0.95))
	_prog_pct_lbl.add_theme_constant_override("outline_size", 3)
	bar_bg.add_child(_prog_pct_lbl)

	_result_box = VBoxContainer.new()
	_result_box.visible = false
	_result_box.size_flags_vertical = Control.SIZE_EXPAND_FILL
	_result_box.add_theme_constant_override("separation", 10)
	rv.add_child(_result_box)

	var res_panel: PanelContainer = PanelContainer.new()
	res_panel.size_flags_vertical = Control.SIZE_EXPAND_FILL
	res_panel.add_theme_stylebox_override("panel", UITheme.make_panel(UITheme.PARCHMENT_SOFT, UITheme.GOLD, 12, 14))
	_result_box.add_child(res_panel)

	var res_inner: VBoxContainer = VBoxContainer.new()
	res_inner.alignment = BoxContainer.ALIGNMENT_CENTER
	res_inner.add_theme_constant_override("separation", 8)
	res_panel.add_child(res_inner)

	_stamp_lbl = Label.new()
	_stamp_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_stamp_lbl.add_theme_font_size_override("font_size", 30)
	res_inner.add_child(_stamp_lbl)

	_res_lines_lbl = Label.new()
	_res_lines_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_res_lines_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_res_lines_lbl.add_theme_font_size_override("font_size", 16)
	_res_lines_lbl.add_theme_color_override("font_color", UITheme.INK)
	res_inner.add_child(_res_lines_lbl)

	_time_lbl = Label.new()
	_time_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_time_lbl.add_theme_font_size_override("font_size", 13)
	_time_lbl.add_theme_color_override("font_color", UITheme.INK_SOFT)
	res_inner.add_child(_time_lbl)

	var foot_spacer: Control = Control.new()
	foot_spacer.size_flags_vertical = Control.SIZE_EXPAND_FILL
	rv.add_child(foot_spacer)

	var foot_h: HBoxContainer = HBoxContainer.new()
	foot_h.alignment = BoxContainer.ALIGNMENT_END
	rv.add_child(foot_h)

	_skip_btn = Button.new()
	_skip_btn.text = I18n.t("act_speed_up")
	UITheme.style_button(_skip_btn, UITheme.GOLD, false)
	_skip_btn.pressed.connect(func():
		_speed_mult = 3.2
		_skip_btn.disabled = true
	)
	foot_h.add_child(_skip_btn)

	_confirm_btn = Button.new()
	_confirm_btn.visible = false
	_confirm_btn.text = I18n.t("act_confirm")
	_confirm_btn.custom_minimum_size = Vector2(220, 48)
	_confirm_btn.add_theme_font_size_override("font_size", 17)
	UITheme.style_button(_confirm_btn, UITheme.EMERALD, true)
	_confirm_btn.pressed.connect(func():
		AudioSynth.play("click")
		emit_signal("finished", _result_data)
		queue_free()
	)
	foot_h.add_child(_confirm_btn)

func _update_phase(idx: int) -> void:
	var phases: Array = plan.get("phases", ["..."])
	var ci: int = clampi(idx, 0, phases.size() - 1)
	if ci != _phase_idx:
		_phase_idx = ci
		_bubble_lbl.text = str(phases[ci])
		_phase_lbl.text = "STEP %d / %d" % [ci + 1, phases.size()]
		if ci > 0:
			AudioSynth.play("tick")

func _process(delta: float) -> void:
	_spark_t += delta
	if _sparkles:
		_sparkles.queue_redraw()
	if _standee:
		var bounce: float = absf(sin(_spark_t * (5.2 if not _done_anim else 2.2))) * (8.0 if not _done_anim else 3.0)
		_standee.offset_top = -bounce
		_standee.offset_bottom = -bounce

	if _done_anim:
		return

	_elapsed += delta * _speed_mult
	var u: float = clampf(_elapsed / maxf(0.1, _duration), 0.0, 1.0)
	_prog_fill.anchor_right = u
	_prog_pct_lbl.text = "%d%%" % int(roundf(u * 100.0))

	if u < 0.34:
		_update_phase(0)
	elif u < 0.70:
		_update_phase(1)
	else:
		_update_phase(2)

	if u >= 1.0:
		_complete_activity()

func _complete_activity() -> void:
	_done_anim = true
	_result_data = GameState.commit_activity(plan)
	var outcome: String = str(_result_data.get("outcome", "ok"))
	_stamp_lbl.text = I18n.t("res_" + outcome)
	match outcome:
		"great":
			_stamp_lbl.add_theme_color_override("font_color", UITheme.AMBER)
		"trouble":
			_stamp_lbl.add_theme_color_override("font_color", UITheme.CRIMSON)
		_:
			_stamp_lbl.add_theme_color_override("font_color", UITheme.EMERALD)
	var joined: String = "\n".join(_result_data.get("lines", []))
	_res_lines_lbl.text = joined
	_time_lbl.text = str(_result_data.get("timeNote", ""))
	_skip_btn.visible = false
	_result_box.visible = true
	_confirm_btn.visible = true
	_phase_lbl.text = "COMPLETE"

func _draw_sparkles() -> void:
	var w: float = _sparkles.size.x
	var h: float = _sparkles.size.y
	if w <= 10.0 or h <= 10.0:
		return
	for i in range(16):
		var px: float = fmod(float(i * 197 + 120) + _spark_t * (18.0 + i * 2.0), w)
		var py: float = fmod(float(i * 131 + 80) - _spark_t * (22.0 + i * 1.5) + h * 10.0, h)
		var r: float = 3.2 + sin(_spark_t * 3.0 + i) * 1.6
		_sparkles.draw_circle(Vector2(px, py), maxf(1.5, r), Color(0.98, 0.84, 0.42, 0.48))
