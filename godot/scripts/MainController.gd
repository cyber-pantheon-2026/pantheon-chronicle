extends Control

const CreationScript := preload("res://scripts/CharacterCreationView.gd")
const HomeScript := preload("res://scripts/HomeView.gd")
const TownScript := preload("res://scripts/TownHubView.gd")
const BattleScript := preload("res://scripts/DungeonBattle25D.gd")

var _current_view: Node = null

func _ready() -> void:
	theme = UITheme.create_theme()
	GameState.battle_requested.connect(_on_battle_requested)
	GameState.cg_unlocked.connect(_on_cg_unlocked)

	# Auto-continue straight into the game if a valid save file exists!
	if GameState.has_save_file() and GameState.load_game() and GameState.has_started:
		if GameState.location == "town":
			show_town()
		else:
			show_home()
	else:
		show_creation()

func _clear_view() -> void:
	if _current_view and is_instance_valid(_current_view):
		_current_view.queue_free()
		_current_view = null

func _on_cg_unlocked(cg_id: String) -> void:
	ChronicleModals.show_cg_fullscreen(self, cg_id, true)

func show_creation() -> void:
	_clear_view()
	GameState.active_screen = "creation"
	AudioSynth.play_bgm("town")
	var view: Control = CreationScript.new()
	view.set_anchors_preset(Control.PRESET_FULL_RECT)
	view.connect("journey_started", Callable(self, "show_home"))
	add_child(view)
	_current_view = view
	GameState.sync_web_debug()

func show_home() -> void:
	_clear_view()
	GameState.active_screen = "home"
	GameState.set_location("home")
	AudioSynth.play_bgm("town")
	var view: Control = HomeScript.new()
	view.set_anchors_preset(Control.PRESET_FULL_RECT)
	view.connect("go_to_town", Callable(self, "show_town"))
	view.connect("restart_new_game", Callable(self, "_do_restart"))
	add_child(view)
	_current_view = view
	GameState.sync_web_debug()

func show_town() -> void:
	_clear_view()
	GameState.active_screen = "town"
	GameState.set_location("town")
	AudioSynth.play_bgm("town")
	var view: Control = TownScript.new()
	view.set_anchors_preset(Control.PRESET_FULL_RECT)
	view.connect("go_to_home", Callable(self, "show_home"))
	view.connect("restart_new_game", Callable(self, "_do_restart"))
	add_child(view)
	_current_view = view
	GameState.sync_web_debug()

func _do_restart() -> void:
	GameState.reset_save_and_restart()
	show_creation()

func _on_battle_requested(mode: String, title: String) -> void:
	_clear_view()
	GameState.active_screen = "battle"
	AudioSynth.play_bgm("battle")
	var view: Control = BattleScript.new()
	view.set_anchors_preset(Control.PRESET_FULL_RECT)
	view.set("battle_mode", mode)
	view.set("battle_title", title)
	view.connect("battle_finished", Callable(self, "show_town"))
	add_child(view)
	_current_view = view
	GameState.sync_web_debug({"battleMode": mode})
