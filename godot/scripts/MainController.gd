extends Control

const CreationScript := preload("res://scripts/CharacterCreationView.gd")
const TownScript := preload("res://scripts/TownHubView.gd")
const BattleScript := preload("res://scripts/DungeonBattle25D.gd")

var _current_view: Node = null

func _ready() -> void:
	theme = UITheme.create_theme()
	GameState.battle_requested.connect(_on_battle_requested)
	show_creation()

func _clear_view() -> void:
	if _current_view and is_instance_valid(_current_view):
		_current_view.queue_free()
		_current_view = null

func show_creation() -> void:
	_clear_view()
	GameState.active_screen = "creation"
	var view: Control = CreationScript.new()
	view.set_anchors_preset(Control.PRESET_FULL_RECT)
	view.connect("journey_started", Callable(self, "show_town"))
	add_child(view)
	_current_view = view
	GameState.sync_web_debug()

func show_town() -> void:
	_clear_view()
	GameState.active_screen = "town"
	var view: Control = TownScript.new()
	view.set_anchors_preset(Control.PRESET_FULL_RECT)
	view.connect("back_to_title", Callable(self, "show_creation"))
	add_child(view)
	_current_view = view
	GameState.sync_web_debug()

func _on_battle_requested(mode: String, title: String) -> void:
	_clear_view()
	GameState.active_screen = "battle"
	var view: Control = BattleScript.new()
	view.set_anchors_preset(Control.PRESET_FULL_RECT)
	view.set("battle_mode", mode)
	view.set("battle_title", title)
	view.connect("battle_finished", Callable(self, "show_town"))
	add_child(view)
	_current_view = view
	GameState.sync_web_debug({"battleMode": mode})
