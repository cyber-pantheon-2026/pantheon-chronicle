class_name ChronicleModals
extends RefCounted

static func show_quest_modal(parent: Node, on_closed: Callable = Callable()) -> CanvasLayer:
	var layer: CanvasLayer = CanvasLayer.new()
	layer.layer = 40
	parent.add_child(layer)

	var root: Control = Control.new()
	root.theme = UITheme.create_theme()
	root.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	layer.add_child(root)

	var veil: ColorRect = ColorRect.new()
	veil.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	veil.color = Color(0.08, 0.05, 0.03, 0.65)
	root.add_child(veil)

	var center: CenterContainer = CenterContainer.new()
	center.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	root.add_child(center)

	var card: PanelContainer = PanelContainer.new()
	card.custom_minimum_size = Vector2(740, 470)
	card.add_theme_stylebox_override("panel", UITheme.make_panel(UITheme.PARCHMENT, UITheme.WOOD_FRAME, 14, 18))
	center.add_child(card)

	var v: VBoxContainer = VBoxContainer.new()
	v.add_theme_constant_override("separation", 10)
	card.add_child(v)

	var hdr_h: HBoxContainer = HBoxContainer.new()
	v.add_child(hdr_h)
	var tl: Label = Label.new()
	tl.text = I18n.t("quest_title")
	tl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	tl.add_theme_font_size_override("font_size", 21)
	tl.add_theme_color_override("font_color", UITheme.WOOD_FRAME)
	hdr_h.add_child(tl)

	var close_b: Button = Button.new()
	close_b.text = I18n.t("btn_close")
	UITheme.style_button(close_b, UITheme.WOOD_LIGHT, false)
	close_b.pressed.connect(func():
		AudioSynth.play("click")
		layer.queue_free()
		if on_closed.is_valid(): on_closed.call()
	)
	hdr_h.add_child(close_b)

	var scroll: ScrollContainer = ScrollContainer.new()
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	v.add_child(scroll)

	var list_v: VBoxContainer = VBoxContainer.new()
	list_v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	list_v.add_theme_constant_override("separation", 8)
	scroll.add_child(list_v)

	for q in GameState.QUEST_DEFS:
		var qid: String = str(q["id"])
		var done: bool = GameState.is_quest_done(qid)
		var claimed: bool = GameState.claimed_quests.has(qid)
		var row_c: PanelContainer = PanelContainer.new()
		var border_col: Color = UITheme.EMERALD if claimed else (UITheme.GOLD if done else UITheme.GOLD_DIM)
		row_c.add_theme_stylebox_override("panel", UITheme.make_panel(UITheme.PARCHMENT_CARD, border_col, 10, 12))
		list_v.add_child(row_c)

		var rh: HBoxContainer = HBoxContainer.new()
		rh.add_theme_constant_override("separation", 12)
		row_c.add_child(rh)

		var rv: VBoxContainer = VBoxContainer.new()
		rv.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		rv.add_theme_constant_override("separation", 3)
		rh.add_child(rv)

		var mark: String = "[OK] " if claimed else ("[*] " if done else "[ ] ")
		var ql: Label = Label.new()
		ql.text = mark + I18n.t(str(q["title_key"]))
		ql.add_theme_font_size_override("font_size", 15)
		ql.add_theme_color_override("font_color", UITheme.EMERALD if claimed else UITheme.INK)
		rv.add_child(ql)

		var rl: Label = Label.new()
		rl.text = I18n.tf("quest_progress", [GameState.get_quest_progress_text(qid)]) + "   |   " + I18n.t(str(q["reward_key"]))
		rl.add_theme_font_size_override("font_size", 12)
		rl.add_theme_color_override("font_color", UITheme.INK_SOFT)
		rv.add_child(rl)

		var btn: Button = Button.new()
		if claimed:
			btn.text = I18n.t("quest_claimed")
			btn.disabled = true
			UITheme.style_button(btn, UITheme.EMERALD, false)
		elif done:
			btn.text = I18n.t("quest_claim")
			UITheme.style_button(btn, UITheme.GOLD, true)
			btn.pressed.connect(func():
				GameState.claim_quest(qid)
				layer.queue_free()
				show_quest_modal(parent, on_closed)
			)
		else:
			btn.text = I18n.t("quest_in_progress")
			btn.disabled = true
			UITheme.style_button(btn, UITheme.GOLD_DIM, false)
		btn.custom_minimum_size = Vector2(126, 40)
		rh.add_child(btn)

	return layer

static func show_cg_gallery_modal(parent: Node, on_closed: Callable = Callable()) -> CanvasLayer:
	var layer: CanvasLayer = CanvasLayer.new()
	layer.layer = 40
	parent.add_child(layer)

	var root: Control = Control.new()
	root.theme = UITheme.create_theme()
	root.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	layer.add_child(root)

	var veil: ColorRect = ColorRect.new()
	veil.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	veil.color = Color(0.06, 0.04, 0.03, 0.72)
	root.add_child(veil)

	var center: CenterContainer = CenterContainer.new()
	center.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	root.add_child(center)

	var card: PanelContainer = PanelContainer.new()
	card.custom_minimum_size = Vector2(820, 520)
	card.add_theme_stylebox_override("panel", UITheme.make_panel(UITheme.PARCHMENT, UITheme.WOOD_FRAME, 14, 18))
	center.add_child(card)

	var v: VBoxContainer = VBoxContainer.new()
	v.add_theme_constant_override("separation", 12)
	card.add_child(v)

	var hdr_h: HBoxContainer = HBoxContainer.new()
	v.add_child(hdr_h)
	var tl: Label = Label.new()
	tl.text = "%s (%d / %d)" % [I18n.t("cg_gallery_title"), GameState.unlocked_cgs.size(), GameState.CG_IDS.size()]
	tl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	tl.add_theme_font_size_override("font_size", 21)
	tl.add_theme_color_override("font_color", UITheme.WOOD_FRAME)
	hdr_h.add_child(tl)

	var close_b: Button = Button.new()
	close_b.text = I18n.t("btn_close")
	UITheme.style_button(close_b, UITheme.WOOD_LIGHT, false)
	close_b.pressed.connect(func():
		AudioSynth.play("click")
		layer.queue_free()
		if on_closed.is_valid(): on_closed.call()
	)
	hdr_h.add_child(close_b)

	var grid: GridContainer = GridContainer.new()
	grid.columns = 2
	grid.size_flags_vertical = Control.SIZE_EXPAND_FILL
	grid.add_theme_constant_override("h_separation", 14)
	grid.add_theme_constant_override("v_separation", 14)
	v.add_child(grid)

	for i in range(GameState.CG_IDS.size()):
		var cid: String = GameState.CG_IDS[i]
		var unlocked: bool = GameState.unlocked_cgs.has(cid)
		var slot: PanelContainer = PanelContainer.new()
		slot.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		slot.size_flags_vertical = Control.SIZE_EXPAND_FILL
		slot.add_theme_stylebox_override("panel", UITheme.make_panel(UITheme.PARCHMENT_CARD if unlocked else Color(0.24, 0.19, 0.16, 0.90), UITheme.GOLD if unlocked else UITheme.GOLD_DIM, 10, 10))
		grid.add_child(slot)

		var sv: VBoxContainer = VBoxContainer.new()
		sv.add_theme_constant_override("separation", 6)
		slot.add_child(sv)

		var art_path: String = GameState.resolve_cg_path(cid)
		if unlocked and art_path != "":
			var tr: TextureRect = TextureRect.new()
			tr.size_flags_vertical = Control.SIZE_EXPAND_FILL
			tr.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
			tr.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
			tr.texture = load(art_path)
			sv.add_child(tr)
		else:
			var placeholder: Panel = Panel.new()
			placeholder.size_flags_vertical = Control.SIZE_EXPAND_FILL
			var psb: StyleBoxFlat = StyleBoxFlat.new()
			psb.bg_color = Color(0.20, 0.15, 0.24, 0.92) if unlocked else Color(0.14, 0.11, 0.09, 0.92)
			psb.set_corner_radius_all(8)
			placeholder.add_theme_stylebox_override("panel", psb)
			sv.add_child(placeholder)
			var pl: Label = Label.new()
			pl.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
			pl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
			pl.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
			pl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
			pl.text = ("* " + I18n.t("cg_art_pending")) if unlocked else I18n.t("cg_locked")
			pl.add_theme_font_size_override("font_size", 13)
			pl.add_theme_color_override("font_color", UITheme.GOLD_BRIGHT if unlocked else Color(0.68, 0.62, 0.56))
			placeholder.add_child(pl)

		var cap_h: HBoxContainer = HBoxContainer.new()
		sv.add_child(cap_h)
		var q_hint_key: String = "quest_q%d_title" % (i + 1)
		for q in GameState.QUEST_DEFS:
			if str(q["cg"]) == cid:
				q_hint_key = str(q["title_key"])
				break
		var cl: Label = Label.new()
		cl.text = I18n.t(cid + "_title") if unlocked else ("CG 0%d · " % (i + 1)) + I18n.t(q_hint_key)
		cl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		cl.add_theme_font_size_override("font_size", 13)
		cl.add_theme_color_override("font_color", UITheme.INK if unlocked else Color(0.84, 0.78, 0.70))
		cap_h.add_child(cl)

		if unlocked:
			var view_b: Button = Button.new()
			view_b.text = "檢視" if I18n.locale == "zh-TW" else ("View" if I18n.locale == "en" else "表示")
			UITheme.style_button(view_b, UITheme.GOLD, true)
			view_b.pressed.connect(func():
				show_cg_fullscreen(parent, cid)
			)
			cap_h.add_child(view_b)

	return layer

static func show_cg_fullscreen(parent: Node, cid: String, is_new_unlock: bool = false) -> CanvasLayer:
	var layer: CanvasLayer = CanvasLayer.new()
	layer.layer = 60
	parent.add_child(layer)

	var root: Control = Control.new()
	root.theme = UITheme.create_theme()
	root.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	layer.add_child(root)

	var bg: ColorRect = ColorRect.new()
	bg.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	bg.color = Color(0.05, 0.03, 0.06, 0.94)
	root.add_child(bg)

	var art_path: String = GameState.resolve_cg_path(cid)
	if art_path != "":
		var tr: TextureRect = TextureRect.new()
		tr.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
		tr.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		tr.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		tr.texture = load(art_path)
		root.add_child(tr)
	else:
		var center: CenterContainer = CenterContainer.new()
		center.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
		root.add_child(center)
		var card: PanelContainer = PanelContainer.new()
		card.custom_minimum_size = Vector2(680, 340)
		card.add_theme_stylebox_override("panel", UITheme.make_panel(UITheme.PARCHMENT, UITheme.GOLD_BRIGHT, 16, 26))
		center.add_child(card)
		var cv: VBoxContainer = VBoxContainer.new()
		cv.alignment = BoxContainer.ALIGNMENT_CENTER
		cv.add_theme_constant_override("separation", 12)
		card.add_child(cv)
		var big_t: Label = Label.new()
		big_t.text = I18n.t(cid + "_title")
		big_t.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		big_t.add_theme_font_size_override("font_size", 32)
		big_t.add_theme_color_override("font_color", UITheme.WOOD_FRAME)
		cv.add_child(big_t)
		var sub: Label = Label.new()
		sub.text = I18n.t("cg_art_pending")
		sub.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		sub.add_theme_font_size_override("font_size", 15)
		sub.add_theme_color_override("font_color", UITheme.INK_SOFT)
		cv.add_child(sub)

	var bot_center: CenterContainer = CenterContainer.new()
	bot_center.set_anchors_preset(Control.PRESET_BOTTOM_WIDE)
	bot_center.offset_top = -94; bot_center.offset_bottom = -16
	root.add_child(bot_center)

	var bot_pill: PanelContainer = PanelContainer.new()
	bot_pill.add_theme_stylebox_override("panel", UITheme.make_glass_panel(Color(0.08, 0.05, 0.04, 0.78), UITheme.GOLD_BRIGHT, 20, 10))
	bot_center.add_child(bot_pill)

	var bot: HBoxContainer = HBoxContainer.new()
	bot.alignment = BoxContainer.ALIGNMENT_CENTER
	bot.add_theme_constant_override("separation", 18)
	bot_pill.add_child(bot)

	var cap: Label = Label.new()
	cap.text = (I18n.t("cg_unlocked_banner") + "  ·  " if is_new_unlock else "") + I18n.t(cid + "_title")
	cap.add_theme_font_size_override("font_size", 18)
	cap.add_theme_color_override("font_color", UITheme.GOLD_BRIGHT)
	bot.add_child(cap)

	var ok_b: Button = Button.new()
	ok_b.text = I18n.t("btn_close")
	UITheme.style_button(ok_b, UITheme.GOLD, true)
	ok_b.pressed.connect(func():
		AudioSynth.play("click")
		layer.queue_free()
	)
	bot.add_child(ok_b)
	return layer

static func show_reset_confirm_modal(parent: Node, on_confirm: Callable) -> CanvasLayer:
	var layer: CanvasLayer = CanvasLayer.new()
	layer.layer = 55
	parent.add_child(layer)

	var root: Control = Control.new()
	root.theme = UITheme.create_theme()
	root.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	layer.add_child(root)

	var veil: ColorRect = ColorRect.new()
	veil.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	veil.color = Color(0.06, 0.04, 0.03, 0.68)
	root.add_child(veil)

	var center: CenterContainer = CenterContainer.new()
	center.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	root.add_child(center)

	var card: PanelContainer = PanelContainer.new()
	card.custom_minimum_size = Vector2(460, 190)
	card.add_theme_stylebox_override("panel", UITheme.make_panel(UITheme.PARCHMENT, UITheme.CRIMSON, 14, 22))
	center.add_child(card)

	var v: VBoxContainer = VBoxContainer.new()
	v.alignment = BoxContainer.ALIGNMENT_CENTER
	v.add_theme_constant_override("separation", 16)
	card.add_child(v)

	var msg: Label = Label.new()
	msg.text = I18n.t("new_game_confirm")
	msg.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	msg.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	msg.add_theme_font_size_override("font_size", 16)
	msg.add_theme_color_override("font_color", UITheme.INK)
	v.add_child(msg)

	var h: HBoxContainer = HBoxContainer.new()
	h.alignment = BoxContainer.ALIGNMENT_CENTER
	h.add_theme_constant_override("separation", 14)
	v.add_child(h)

	var cb: Button = Button.new()
	cb.text = I18n.t("btn_cancel")
	UITheme.style_button(cb, UITheme.WOOD_LIGHT, false)
	cb.pressed.connect(func():
		AudioSynth.play("click")
		layer.queue_free()
	)
	h.add_child(cb)

	var ok_b: Button = Button.new()
	ok_b.text = I18n.t("btn_confirm_reset")
	UITheme.style_button(ok_b, UITheme.CRIMSON, true)
	ok_b.pressed.connect(func():
		AudioSynth.play("click")
		layer.queue_free()
		on_confirm.call()
	)
	h.add_child(ok_b)
	return layer
