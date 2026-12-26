class_name UITheme
extends RefCounted

# Princess Maker 4 Warm Fantasy Parchment & Gold-Trimmed Walnut Wood Palette
const BG_WOOD_DEEP := Color(0.15, 0.095, 0.062, 1.0)
const WOOD_FRAME := Color(0.35, 0.22, 0.14, 0.98)
const WOOD_LIGHT := Color(0.50, 0.33, 0.20, 0.96)
const PARCHMENT := Color(0.965, 0.925, 0.825, 0.95)
const PARCHMENT_CARD := Color(0.935, 0.875, 0.745, 0.96)
const PARCHMENT_SOFT := Color(0.975, 0.945, 0.875, 0.92)
const PARCHMENT_DARK := Color(0.84, 0.745, 0.565, 0.96)
const GOLD := Color(0.82, 0.60, 0.20, 1.0)
const GOLD_BRIGHT := Color(0.96, 0.79, 0.36, 1.0)
const GOLD_DIM := Color(0.64, 0.47, 0.20, 0.85)
const INK := Color(0.22, 0.13, 0.08, 1.0)
const INK_SOFT := Color(0.42, 0.28, 0.18, 1.0)
const EMERALD := Color(0.18, 0.56, 0.36, 1.0)
const EMERALD_LIGHT := Color(0.28, 0.72, 0.46, 1.0)
const SAPPHIRE := Color(0.20, 0.46, 0.72, 1.0)
const CYAN := Color(0.18, 0.56, 0.68, 1.0)
const CRIMSON := Color(0.74, 0.18, 0.24, 1.0)
const AMBER := Color(0.80, 0.48, 0.14, 1.0)

# Back-compat aliases used across views
const BG_VOID := BG_WOOD_DEEP
const BG_PANEL := PARCHMENT
const BG_CARD := PARCHMENT_CARD
const TEXT_MAIN := INK
const TEXT_SUB := INK_SOFT

static var _shared_theme: Theme = null

static func make_panel(bg: Color = PARCHMENT, border: Color = WOOD_FRAME, radius: int = 10, pad: int = 12) -> StyleBoxFlat:
	var sb: StyleBoxFlat = StyleBoxFlat.new()
	sb.bg_color = bg
	sb.border_color = border
	sb.set_border_width_all(3)
	sb.border_width_top = 3
	sb.border_width_bottom = 4
	sb.set_corner_radius_all(radius)
	sb.shadow_color = Color(0.08, 0.04, 0.02, 0.36)
	sb.shadow_size = 8
	sb.shadow_offset = Vector2(0, 4)
	sb.content_margin_left = pad
	sb.content_margin_right = pad
	sb.content_margin_top = pad
	sb.content_margin_bottom = pad
	return sb

static func make_wood_bar(pad: int = 10) -> StyleBoxFlat:
	var sb: StyleBoxFlat = StyleBoxFlat.new()
	sb.bg_color = Color(0.24, 0.15, 0.095, 0.94)
	sb.border_color = GOLD_BRIGHT
	sb.set_border_width_all(2)
	sb.border_width_bottom = 3
	sb.set_corner_radius_all(8)
	sb.shadow_color = Color(0.05, 0.02, 0.01, 0.45)
	sb.shadow_size = 6
	sb.shadow_offset = Vector2(0, 3)
	sb.content_margin_left = pad
	sb.content_margin_right = pad
	sb.content_margin_top = 7
	sb.content_margin_bottom = 7
	return sb

static func make_bubble() -> StyleBoxFlat:
	var sb: StyleBoxFlat = StyleBoxFlat.new()
	sb.bg_color = Color(1.0, 0.985, 0.94, 0.96)
	sb.border_color = GOLD
	sb.set_border_width_all(2)
	sb.set_corner_radius_all(14)
	sb.shadow_color = Color(0.12, 0.06, 0.02, 0.28)
	sb.shadow_size = 6
	sb.shadow_offset = Vector2(0, 3)
	sb.content_margin_left = 14
	sb.content_margin_right = 14
	sb.content_margin_top = 9
	sb.content_margin_bottom = 9
	return sb

static func make_btn_box(bg: Color, border: Color, radius: int = 8) -> StyleBoxFlat:
	var sb: StyleBoxFlat = StyleBoxFlat.new()
	sb.bg_color = bg
	sb.border_color = border
	sb.set_border_width_all(2)
	sb.border_width_bottom = 3
	sb.set_corner_radius_all(radius)
	sb.shadow_color = Color(0.10, 0.05, 0.02, 0.22)
	sb.shadow_size = 3
	sb.shadow_offset = Vector2(0, 2)
	sb.content_margin_left = 12
	sb.content_margin_right = 12
	sb.content_margin_top = 7
	sb.content_margin_bottom = 7
	return sb

static func style_button(btn: Button, accent: Color = GOLD, primary: bool = false) -> void:
	if primary:
		var n_bg: Color = accent.darkened(0.08)
		var h_bg: Color = accent.lightened(0.10)
		var p_bg: Color = accent.darkened(0.24)
		var d_bg: Color = Color(0.76, 0.70, 0.60, 0.65)
		btn.add_theme_stylebox_override("normal", make_btn_box(n_bg, Color(0.98, 0.88, 0.62, 0.95)))
		btn.add_theme_stylebox_override("hover", make_btn_box(h_bg, Color(1.0, 0.94, 0.72)))
		btn.add_theme_stylebox_override("pressed", make_btn_box(p_bg, WOOD_FRAME))
		btn.add_theme_stylebox_override("disabled", make_btn_box(d_bg, Color(0.56, 0.48, 0.38, 0.5)))
		btn.add_theme_color_override("font_color", Color(1.0, 0.98, 0.94))
		btn.add_theme_color_override("font_hover_color", Color.WHITE)
		btn.add_theme_color_override("font_pressed_color", GOLD_BRIGHT)
		btn.add_theme_color_override("font_disabled_color", Color(0.42, 0.34, 0.26, 0.78))
		btn.add_theme_color_override("font_outline_color", Color(0.16, 0.08, 0.03, 0.65))
		btn.add_theme_constant_override("outline_size", 2)
	else:
		var n_bg2: Color = Color(0.955, 0.905, 0.79, 0.96)
		var h_bg2: Color = Color(0.99, 0.955, 0.865, 1.0)
		var p_bg2: Color = Color(0.86, 0.77, 0.60, 0.98)
		var d_bg2: Color = Color(0.84, 0.79, 0.70, 0.62)
		btn.add_theme_stylebox_override("normal", make_btn_box(n_bg2, accent.darkened(0.18)))
		btn.add_theme_stylebox_override("hover", make_btn_box(h_bg2, accent))
		btn.add_theme_stylebox_override("pressed", make_btn_box(p_bg2, WOOD_FRAME))
		btn.add_theme_stylebox_override("disabled", make_btn_box(d_bg2, Color(0.60, 0.52, 0.42, 0.45)))
		btn.add_theme_color_override("font_color", INK)
		btn.add_theme_color_override("font_hover_color", Color(0.12, 0.06, 0.02))
		btn.add_theme_color_override("font_pressed_color", WOOD_FRAME)
		btn.add_theme_color_override("font_disabled_color", Color(0.50, 0.42, 0.34, 0.78))

static func make_glass_panel(bg: Color = Color(0.11, 0.08, 0.06, 0.62), border: Color = Color(0.95, 0.82, 0.48, 0.72), radius: int = 14, pad: int = 14) -> StyleBoxFlat:
	var sb: StyleBoxFlat = StyleBoxFlat.new()
	sb.bg_color = bg
	sb.border_color = border
	sb.set_border_width_all(2)
	sb.set_corner_radius_all(radius)
	sb.shadow_color = Color(0.03, 0.02, 0.01, 0.36)
	sb.shadow_size = 10
	sb.shadow_offset = Vector2(0, 4)
	sb.content_margin_left = pad
	sb.content_margin_right = pad
	sb.content_margin_top = pad
	sb.content_margin_bottom = pad
	return sb

static func style_glass_button(btn: Button, accent: Color = GOLD_BRIGHT, active: bool = false) -> void:
	var n_bg: Color = Color(0.14, 0.10, 0.07, 0.72) if not active else Color(accent.r * 0.48, accent.g * 0.38, accent.b * 0.22, 0.90)
	var h_bg: Color = Color(0.24, 0.17, 0.11, 0.86) if not active else Color(accent.r * 0.60, accent.g * 0.48, accent.b * 0.26, 0.96)
	var p_bg: Color = Color(0.10, 0.07, 0.05, 0.94)
	btn.add_theme_stylebox_override("normal", make_glass_panel(n_bg, accent if active else Color(0.92, 0.84, 0.66, 0.55), 10, 8))
	btn.add_theme_stylebox_override("hover", make_glass_panel(h_bg, accent.lightened(0.2), 10, 8))
	btn.add_theme_stylebox_override("pressed", make_glass_panel(p_bg, accent, 10, 8))
	btn.add_theme_stylebox_override("disabled", make_glass_panel(Color(0.16, 0.13, 0.11, 0.42), Color(0.55, 0.48, 0.38, 0.3), 10, 8))
	btn.add_theme_color_override("font_color", Color(0.99, 0.96, 0.90))
	btn.add_theme_color_override("font_hover_color", Color(1.0, 0.94, 0.70))
	btn.add_theme_color_override("font_pressed_color", GOLD_BRIGHT)
	btn.add_theme_color_override("font_disabled_color", Color(0.68, 0.62, 0.54, 0.65))
	btn.add_theme_color_override("font_outline_color", Color(0.08, 0.04, 0.02, 0.88))
	btn.add_theme_constant_override("outline_size", 2)

static func apply_crisp_outline(lbl: Label, size: int = 3, col: Color = Color(0.09, 0.05, 0.02, 0.92)) -> void:
	lbl.add_theme_color_override("font_outline_color", col)
	lbl.add_theme_constant_override("outline_size", size)

static func create_theme() -> Theme:
	if _shared_theme:
		return _shared_theme
	var theme: Theme = Theme.new()
	var latin_font: FontFile = load("res://assets/fonts/LatinSans.ttf")
	var cjk_font: FontFile = load("res://assets/fonts/DroidSansFallbackFull.ttf")
	if latin_font and cjk_font:
		latin_font.fallbacks = [cjk_font]
		theme.default_font = latin_font
	elif cjk_font:
		theme.default_font = cjk_font
	theme.default_font_size = 15
	theme.set_color("font_color", "Label", INK)
	theme.set_stylebox("panel", "PanelContainer", make_panel())
	_shared_theme = theme
	return _shared_theme
