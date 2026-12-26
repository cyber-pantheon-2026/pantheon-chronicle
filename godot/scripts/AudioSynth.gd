extends Node

signal audio_state_changed()

var muted: bool = false
var bgm_volume: float = 0.65 # 0.0 .. 1.0
var _current_bgm_key: String = ""
var _bgm_player: AudioStreamPlayer = null
var _bgm_tween: Tween = null
var _bgm_streams: Dictionary = {}

var _streams: Dictionary = {}
var _players: Array[AudioStreamPlayer] = []
var _next_player: int = 0

func _ready() -> void:
	for i in range(6):
		var p: AudioStreamPlayer = AudioStreamPlayer.new()
		p.volume_db = -8.0
		add_child(p)
		_players.append(p)

	_bgm_player = AudioStreamPlayer.new()
	_bgm_player.volume_db = _vol_to_db(bgm_volume)
	add_child(_bgm_player)

	_register_bgm("town", "res://assets/audio/bgm_town_cozy.ogg")
	_register_bgm("battle", "res://assets/audio/bgm_battle_epic.ogg")

	_streams["click"] = _make_tone(640.0, 880.0, 0.055, 0.22)
	_streams["coin"] = _make_tone(920.0, 1480.0, 0.14, 0.26)
	_streams["tick"] = _make_tone(520.0, 620.0, 0.04, 0.12)
	_streams["great"] = _make_tone(659.25, 1318.5, 0.36, 0.30)
	_streams["slash"] = _make_tone(420.0, 140.0, 0.09, 0.30)
	_streams["magic"] = _make_tone(520.0, 1180.0, 0.20, 0.28)
	_streams["heal"] = _make_tone(440.0, 880.0, 0.22, 0.26)
	_streams["hit"] = _make_tone(180.0, 75.0, 0.10, 0.32)
	_streams["victory"] = _make_tone(523.25, 1046.5, 0.32, 0.30)
	_streams["unlock"] = _make_tone(587.33, 1174.66, 0.42, 0.30)

func _register_bgm(key: String, path: String) -> void:
	if ResourceLoader.exists(path):
		var s: AudioStream = load(path)
		if s:
			if s is AudioStreamOggVorbis:
				(s as AudioStreamOggVorbis).loop = true
			elif s is AudioStreamMP3:
				(s as AudioStreamMP3).loop = true
			_bgm_streams[key] = s

func has_bgm(key: String) -> bool:
	return _bgm_streams.has(key)

func _vol_to_db(v: float) -> float:
	if muted or v <= 0.01:
		return -80.0
	return lerpf(-28.0, -3.5, clampf(v, 0.0, 1.0))

func set_muted(m: bool) -> void:
	muted = m
	if _bgm_player:
		_bgm_player.volume_db = _vol_to_db(bgm_volume)
	emit_signal("audio_state_changed")

func set_bgm_volume(v: float) -> void:
	bgm_volume = clampf(v, 0.0, 1.0)
	if _bgm_player and not muted:
		_bgm_player.volume_db = _vol_to_db(bgm_volume)
	emit_signal("audio_state_changed")

func play_bgm(key: String, fade_sec: float = 0.85) -> void:
	if _current_bgm_key == key:
		return
	_current_bgm_key = key
	if not _bgm_player:
		return
	if _bgm_tween and _bgm_tween.is_valid():
		_bgm_tween.kill()
	if not _bgm_streams.has(key):
		# Gracefully stop any playing track if requested track isn't bundled yet
		if _bgm_player.playing:
			_bgm_player.stop()
		return
	var next_stream: AudioStream = _bgm_streams[key]
	if _bgm_player.playing and fade_sec > 0.05:
		_bgm_tween = create_tween()
		_bgm_tween.tween_property(_bgm_player, "volume_db", -42.0, fade_sec * 0.45)
		_bgm_tween.tween_callback(func():
			_bgm_player.stream = next_stream
			_bgm_player.play()
		)
		_bgm_tween.tween_property(_bgm_player, "volume_db", _vol_to_db(bgm_volume), fade_sec * 0.55)
	else:
		_bgm_player.stream = next_stream
		_bgm_player.volume_db = -42.0 if fade_sec > 0.05 else _vol_to_db(bgm_volume)
		_bgm_player.play()
		if fade_sec > 0.05:
			_bgm_tween = create_tween()
			_bgm_tween.tween_property(_bgm_player, "volume_db", _vol_to_db(bgm_volume), fade_sec)

func play(sfx_name: String) -> void:
	if muted or not _streams.has(sfx_name):
		return
	var p: AudioStreamPlayer = _players[_next_player]
	_next_player = (_next_player + 1) % _players.size()
	p.stream = _streams[sfx_name]
	p.play()

func _make_tone(f0: float, f1: float, duration: float, amp: float) -> AudioStreamWAV:
	var sample_rate: int = 22050
	var count: int = int(sample_rate * duration)
	var data: PackedByteArray = PackedByteArray()
	data.resize(count * 2)
	var phase: float = 0.0
	for i in range(count):
		var u: float = float(i) / maxf(1.0, float(count))
		var freq: float = lerpf(f0, f1, u)
		phase += TAU * freq / float(sample_rate)
		var env: float = (1.0 - u) * minf(1.0, u * 20.0)
		var sample_val: float = (sin(phase) * 0.8 + sin(phase * 2.0) * 0.2) * amp * env
		var s16: int = clampi(int(sample_val * 32767.0), -32768, 32767)
		data[i * 2] = s16 & 0xFF
		data[i * 2 + 1] = (s16 >> 8) & 0xFF
	var wav: AudioStreamWAV = AudioStreamWAV.new()
	wav.format = AudioStreamWAV.FORMAT_16_BITS
	wav.mix_rate = sample_rate
	wav.stereo = false
	wav.data = data
	return wav
