class_name UITheme
extends RefCounted

const BG_VOID := Color(0.055, 0.043, 0.086, 1.0)
const BG_PANEL := Color(0.105, 0.082, 0.165, 0.95)
const BG_CARD := Color(0.145, 0.112, 0.220, 0.94)
const GOLD := Color(0.95, 0.78, 0.42, 1.0)
const GOLD_DIM := Color(0.65, 0.51, 0.26, 0.65)
const CYAN := Color(0.32, 0.90, 0.98, 1.0)
const CRIMSON := Color(0.92, 0.28, 0.44, 1.0)
const EMERALD := Color(0.24, 0.84, 0.56, 1.0)
const TEXT_MAIN := Color(0.96, 0.94, 0.89, 1.0)
const TEXT_SUB := Color(0.76, 0.74, 0.84, 1.0)

static func make_panel(bg: Color = BG_PANEL, border: Color = GOLD_DIM, radius: int = 10, pad: int = 12) -> StyleBoxFlat:
	var sb: StyleBoxFlat = StyleBoxFlat.new()
	sb.bg_color = bg
	sb.border_color = border
	sb.set_border_width_all(2)
	sb.set_corner_radius_all(radius)
	sb.content_margin_left = pad
	sb.content_margin_right = pad
	sb.content_margin_top = pad
	sb.content_margin_bottom = pad
	return sb

static func make_button_style(bg: Color, border: Color, radius: int = 8) -> StyleBoxFlat:
	var sb: StyleBoxFlat = StyleBoxFlat.new()
	sb.bg_color = bg
	sb.border_color = border
	sb.set_border_width_all(2)
	sb.set_corner_radius_all(radius)
	sb.content_margin_left = 12
	sb.content_margin_right = 12
	sb.content_margin_top = 8
	sb.content_margin_bottom = 8
	return sb

static func style_button(btn: Button, accent: Color = GOLD, primary: bool = false) -> void:
	var base_bg: Color = accent.darkened(0.62) if primary else Color(0.14, 0.11, 0.22, 0.95)
	var hover_bg: Color = accent.darkened(0.45) if primary else Color(0.20, 0.16, 0.31, 0.98)
	var pressed_bg: Color = accent.darkened(0.72)
	var disabled_bg: Color = Color(0.11, 0.10, 0.15, 0.65)
	btn.add_theme_stylebox_override("normal", make_button_style(base_bg, accent if primary else GOLD_DIM))
	btn.add_theme_stylebox_override("hover", make_button_style(hover_bg, accent))
	btn.add_theme_stylebox_override("pressed", make_button_style(pressed_bg, accent.lightened(0.2)))
	btn.add_theme_stylebox_override("disabled", make_button_style(disabled_bg, Color(0.32, 0.30, 0.38, 0.5)))
	btn.add_theme_color_override("font_color", TEXT_MAIN)
	btn.add_theme_color_override("font_hover_color", Color.WHITE)
	btn.add_theme_color_override("font_disabled_color", Color(0.55, 0.53, 0.60, 0.8))

static func create_theme() -> Theme:
	var theme: Theme = Theme.new()
	var latin_font: FontFile = load("res://assets/fonts/LatinSans.ttf")
	var cjk_font: FontFile = load("res://assets/fonts/DroidSansFallbackFull.ttf")
	if latin_font and cjk_font:
		latin_font.fallbacks = [cjk_font]
		theme.default_font = latin_font
	elif cjk_font:
		theme.default_font = cjk_font
	theme.default_font_size = 15
	theme.set_color("font_color", "Label", TEXT_MAIN)
	theme.set_stylebox("panel", "PanelContainer", make_panel())
	return theme
