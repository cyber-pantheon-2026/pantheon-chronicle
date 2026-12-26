extends Node

signal state_changed()
signal log_added(msg: String)
signal battle_requested(mode: String, title: String)
signal cg_unlocked(cg_id: String)

const SAVE_PATH: String = "user://chronicle_save.json"

var active_screen: String = "creation"
var has_started: bool = false
var location: String = "home" # "home" | "town"

# Core Identity
var player_name: String = "星旅人"
var apostle_id: String = "gemini"
var town_id: String = "elven"
var job_id: String = "" # "" = Novice until selected at Adventurer's Guild!

# Princess Maker 4 Time Rhythm & Condition
var day: int = 1
var time_slot: int = 0 # 0 Morning | 1 Noon | 2 Dusk | 3 Night
var mood: int = 82     # 0..100
var fatigue: int = 8   # 0..100

# Progression & Resources
var level: int = 1
var exp: int = 0
var exp_next: int = 100
var gold: int = 340
var total_earned_gold: int = 0
var fame: int = 20
var charm: int = 18
var town_prosperity: int = 35
var dungeon_floor: int = 1
var dungeon_f1_cleared: bool = false
var story_chapter_done: bool = false

# Quest & CG Progression
var claimed_quests: Array[String] = []
var unlocked_cgs: Array[String] = []

# Combat Stats
var base_hp: int = 120
var base_mp: int = 80
var hp: int = 120
var mp: int = 80
var base_atk: int = 16
var base_def: int = 8
var base_mag: int = 18
var base_spd: int = 210

# Inventory & Gear
var potions: int = 3
var weapon_tier: int = 0
var armor_tier: int = 0
var house_tier: int = 0
var ingredients: int = 12
var market_ingredient_price: int = 10

# Shopkeeping & Idle Simulation
var shop_type: String = "" # "" | "cafe" | "bistro" | "bakery"
var shop_recipes: int = 1
var shop_staff: int = 0
var restock_timer: float = 0.0
var restock_pending_qty: int = 0
var idle_accum_sec: float = 0.0
var pending_revenue: int = 0

var guild_candidates: Array = []
var party: Array = []
var recent_logs: Array[String] = []

const RANDOM_NAMES: Dictionary = {
	"zh-TW": ["星詠・艾莉", "微光・緹娜", "蒼風・賽琳", "蜜糖・諾艾", "琥珀・琉璃", "月眠・希雅", "青羽・菲娜", "霜糖・米露", "翠露・莉緹", "朝霧・蕾亞"],
	"en": ["Lyra", "Seraphine", "Noelle", "Talia", "Aurelia", "Elowen", "Mirabel", "Celeste", "Sylvi", "Vesper"],
	"ja": ["リラ", "セラフィナ", "ノエル", "ティナ", "セレーネ", "ルリ", "フィナ", "ミル", "リティ", "レア"]
}

const QUEST_DEFS: Array = [
	{"id": "q1", "title_key": "quest_q1_title", "reward_key": "quest_q1_reward", "cg": "cg_02", "gold": 100, "fame": 10, "charm": 0},
	{"id": "q2", "title_key": "quest_q2_title", "reward_key": "quest_q2_reward", "cg": "cg_01", "gold": 120, "fame": 0, "charm": 8},
	{"id": "q3", "title_key": "quest_q3_title", "reward_key": "quest_q3_reward", "cg": "cg_03", "gold": 150, "fame": 15, "charm": 0},
	{"id": "q4", "title_key": "quest_q4_title", "reward_key": "quest_q4_reward", "cg": "cg_04", "gold": 250, "fame": 25, "charm": 0}
]

const CG_IDS: Array[String] = ["cg_01", "cg_02", "cg_03", "cg_04"]

static func resolve_cg_path(cid: String) -> String:
	var candidates: Dictionary = {
		"cg_01": ["res://assets/cg/cg_01_cafe_opening.webp", "res://assets/cg/cg_01.webp"],
		"cg_02": ["res://assets/cg/cg_02_guild_oath.webp", "res://assets/cg/cg_02.webp"],
		"cg_03": ["res://assets/cg/cg_03_festival_night.webp", "res://assets/cg/cg_03.webp"],
		"cg_04": ["res://assets/cg/cg_04_dungeon_victory.webp", "res://assets/cg/cg_04.webp"]
	}
	var list: Array = candidates.get(cid, ["res://assets/cg/%s.webp" % cid])
	for p in list:
		if ResourceLoader.exists(str(p)):
			return str(p)
	return ""

const WEAPONS: Array = [
	{"zh-TW": "見習木杖／鐵劍", "en": "Novice Blade", "ja": "見習いの武具", "atk": 0, "mag": 0, "cost": 0},
	{"zh-TW": "星紋精鋼武裝", "en": "Starsteel Armament", "ja": "星紋鋼の武具", "atk": 10, "mag": 10, "cost": 180},
	{"zh-TW": "矮人秘銀聖器", "en": "Dwarven Mithril Relic", "ja": "ドワーフミスリル聖具", "atk": 22, "mag": 24, "cost": 420},
	{"zh-TW": "神代星穹神器", "en": "Astral Pantheon Artifact", "ja": "神代星穹アーティファクト", "atk": 40, "mag": 44, "cost": 880}
]

const ARMORS: Array = [
	{"zh-TW": "旅人布衣", "en": "Traveler Tunic", "ja": "旅人の布服", "def": 0, "hp": 0, "cost": 0},
	{"zh-TW": "精靈葉織輕甲", "en": "Elven Leafweave Mail", "ja": "エルフ葉織の軽鎧", "def": 8, "hp": 35, "cost": 160},
	{"zh-TW": "玄鐵騎士重鎧", "en": "Obsidian Knight Plate", "ja": "黒鉄騎士の重鎧", "def": 18, "hp": 80, "cost": 390},
	{"zh-TW": "星界聖女法衣", "en": "Celestial Vestment", "ja": "星界聖女の法衣", "def": 32, "hp": 150, "cost": 820}
]

const HOUSES: Array = [
	{"zh-TW": "城郊旅人小屋", "en": "Outskirt Cottage", "ja": "郊外の旅人小屋", "bonus_hp": 0, "bonus_stat": 0, "cost": 0},
	{"zh-TW": "溫馨原木洋房", "en": "Cozy Timber House", "ja": "温もりの木造邸", "bonus_hp": 30, "bonus_stat": 4, "cost": 260},
	{"zh-TW": "商街石造豪宅", "en": "Guildstone Townhouse", "ja": "商店街の石造館", "bonus_hp": 70, "bonus_stat": 10, "cost": 620},
	{"zh-TW": "星界觀星聖邸", "en": "Astral Starlight Villa", "ja": "星界の観星邸宅", "bonus_hp": 140, "bonus_stat": 20, "cost": 1280}
]

const SHOP_RECIPES_MAP: Dictionary = {
	"cafe": {
		"zh-TW": ["星光手沖拿鐵", "精靈薄荷氣泡飲", "雙子星焦糖布丁", "月光魔導特調", "萬神殿虹吸秘藏"],
		"en": ["Starlight Latte", "Elven Mint Fizz", "Twin-Star Custard", "Moonlit Arcane Brew", "Pantheon Reserve"],
		"ja": ["星光ラテ", "エルフミントソーダ", "双子星プリン", "月光魔導ブレンド", "万神殿サイフォン珈琲"]
	},
	"bistro": {
		"zh-TW": ["炭烤香料肉串", "矮人麥酒燉肉", "海港鮮蝦玉子燒", "龍焰起司牛排", "星海帝王海鮮鍋"],
		"en": ["Spiced Skewers", "Dwarven Ale Stew", "Tidewind Omelet", "Dragonflame Steak", "Starlight Feast Pot"],
		"ja": ["香草炭火串焼き", "ドワーフエール煮込み", "港町エビ玉子焼き", "竜炎チーズステーキ", "星海王の海鮮鍋"]
	},
	"bakery": {
		"zh-TW": ["晨露蜂蜜可頌", "古樹核桃黑麥包", "星塵草莓卡士達塔", "黃金奶油布里歐", "聖樹祝福千層派"],
		"en": ["Honey Croissant", "Walnut Rye Loaf", "Stardust Berry Tart", "Golden Brioche", "Sacred Mille-Feuille"],
		"ja": ["朝露ハニークロワッサン", "古樹クルミパン", "星屑ベリータルト", "黄金ブリオッシュ", "聖樹のミルフィーユ"]
	}
}

func _ready() -> void:
	randomize()

func _process(delta: float) -> void:
	if not has_started:
		return
	var dirty: bool = false
	if restock_timer > 0.0:
		restock_timer = maxf(0.0, restock_timer - delta)
		if restock_timer <= 0.0 and restock_pending_qty > 0:
			ingredients += restock_pending_qty
			add_log(_pick(
				"市場馬車抵達！補充了 +%d 份食材。" % restock_pending_qty,
				"Supply wagon arrived! +%d ingredients." % restock_pending_qty,
				"仕入れ馬車が到着！食材 +%d 個。" % restock_pending_qty
			))
			restock_pending_qty = 0
			AudioSynth.play("coin")
			save_game()
		dirty = true

	if shop_type != "" and ingredients > 0:
		var cycle: float = maxf(3.0, 7.5 - float(shop_staff) * 1.1)
		idle_accum_sec += delta
		while idle_accum_sec >= cycle and ingredients > 0:
			idle_accum_sec -= cycle
			ingredients -= 1
			pending_revenue += int(get_sale_price() * 0.65)
			dirty = true

	if dirty:
		emit_signal("state_changed")

func _pick(zh: String, en: String, ja: String) -> String:
	if I18n.locale == "en": return en
	if I18n.locale == "ja": return ja
	return zh

func roll_random_name() -> String:
	var arr: Array = RANDOM_NAMES.get(I18n.locale, RANDOM_NAMES["en"])
	return str(arr[randi() % arr.size()])

func get_job_display() -> String:
	if job_id == "":
		return I18n.t("job_novice")
	return I18n.t("job_" + job_id)

func get_time_slot_label(slot_idx: int = -1) -> String:
	var idx: int = time_slot if slot_idx < 0 else clampi(slot_idx, 0, 3)
	return I18n.t("slot_%d" % idx)

func get_apostle_greeting() -> String:
	if fatigue >= 75:
		match apostle_id:
			"gemini": return _pick("哈啊……本哈基米耳朵都要垂下來了喵，在自宅喝杯熱茶休息一下嘛～", "Whew... my ears are drooping. Let's rest at home!", "ふあぁ…お耳がぺたんこになっちゃうよ、お家で休もう？")
			"claude": return _pick("稍微有些疲憊了呢，先好好調養精神再繼續安排吧。", "I'm a bit weary. A quiet rest at home will restore our poise.", "少し疲れが出ましたね。お家でゆっくり休みましょう。")
			"chatgpt": return _pick("嘿呀～連龍翼都有點痠了呢，小睡片刻再出發囉～", "Even dragon wings need a nap! Shall we rest at home?", "ふぅ～翼も少し重いかも。お家でひと休みしましょうね。")
			"deepseek": return _pick("效率指數下降 32%。建議立即執行自宅休養流程。", "Efficiency down 32%. Recommend immediate rest cycle.", "効率が低下しています。自宅での休養を推奨します。")
			"grok": return _pick("哼，稍微累了點而已……不過補滿體力再宰怪確實更爽。", "Tch, a little tired... fine, let's recharge at home.", "ふっ、少し疲れただけ…でも回復してからの方が派手にやれるな。")
	if location == "home":
		match apostle_id:
			"gemini": return _pick("%s～今天想在家接打工，還是上街逛公會與店鋪喵？" % player_name, "Hey %s! Shall we work a job or head into town?" % player_name, "%s、今日はバイトにする？それとも街へ出かける？" % player_name)
			"claude": return _pick("窗邊的陽光真舒服呢，%s。出門前先確認今天的目標吧。" % player_name, "Warm sunlight by the window, %s. Let's check today's goals." % player_name, "窓辺の日差しが心地よいですね、%s。目標を確認しましょう。" % player_name)
			"chatgpt": return _pick("嗯哼～自宅整理得好溫馨呀！隨時都可以出發上街囉～", "Our cozy room looks wonderful! Ready to stroll into town?", "素敵なお部屋になったね～いつでも街へ出かけられるよ！")
			"deepseek": return _pick("目前體力與資金狀態良好，建議先赴公會登錄職業以解鎖成長獎勵。", "Status optimal. Visit the Guild first to register a class.", "体調と資金は良好。まずギルドで職業登録すると効率的です。")
			"grok": return _pick("在家喝茶也不錯……但本小姐更想上街踢館或進地下城啊！", "Tea at home is fine, but dungeons call louder!", "お家のお茶も悪くないが…そろそろ街で暴れたいな！")
	if mood >= 80:
		match apostle_id:
			"gemini": return _pick("街上好熱鬧喵！先去冒險公會還是顧店賺金幣？", "Town is bustling! Guild visit or shop shift first?", "街が賑やかだね！ギルドとお店、どっちから行く？")
			"claude": return _pick("街道的氣氛真棒呢，每一個選擇都會寫進我們的編年史喔。", "What a lively square! Every step enriches our chronicle.", "活気あふれる街ですね。一歩ずつ物語を刻みましょう。")
			"chatgpt": return _pick("哈哈～今天人氣一定超旺！交給龍娘姊姊吧～", "We're going to shine bright today! Leave it to me!", "今日も絶好調だよ～街のみんなに会いに行こう！")
			"deepseek": return _pick("中央市場行情浮動中，建議把握低價時機補貨。", "Market rates fluctuate—buy stock when prices dip.", "相場が変動しています。安値で仕入れましょう。")
			"grok": return _pick("感覺可以大幹一場！去公會或地下城試試身手吧！", "Ready for action! Guild or Dungeon—your call!", "いい気分だ！ギルドか迷宮でひと暴れしようぜ！")
	return _pick("今天也請多指教，%s！" % player_name, "Let's make today count, %s!" % player_name, "今日もよろしくね、%s！" % player_name)

func get_apostle_intro_line(aid: String) -> String:
	match aid:
		"gemini": return _pick("本哈基米的雙星魔法與甜點手藝，包準讓整座城鎮都愛上我們喵！", "Star-crown magic and cozy cafe charm—leave it to me!", "双星の魔導とお菓子作りで、街のみんなを虜にするよ！")
		"claude": return _pick("我會溫柔細膩地把店鋪、商會關係與每一頁冒險紀錄都打理完美呢。", "I will tend our shop, reputation, and every page with care.", "お店も街の信頼も、一ページずつ丁寧に紡いでいきましょう。")
		"chatgpt": return _pick("有白龍姊姊在，不管是開店賺金幣還是守護大家，全部安心交給我囉～", "With your Dragon Sister here, fortune and warmth follow!", "白龍姉さんがいれば、お店も冒険も安心してお任せあれ～")
		"deepseek": return _pick("我已算好最優獲利模型，低買高賣搭配穩健升級就交給我吧。", "Profit curves calculated. Smart restocks start with me.", "最適利回りモデルは算出済み。堅実な経営はお任せを。")
		"grok": return _pick("平靜生活不錯，但偶爾挑戰地下城和暗巷才夠刺激對吧？", "Cozy towns are nice, but dungeons make it really fun!", "穏やかな街も悪くないけど、迷宮と決闘こそ醍醐味だろ？")
	return ""

func start_new_game(p_apostle: String, p_town: String, p_name: String = "") -> void:
	apostle_id = p_apostle
	town_id = p_town
	job_id = "" # Unemployed Novice until picking a class at the Adventurer's Guild!
	var trimmed: String = p_name.strip_edges()
	player_name = trimmed if trimmed != "" else roll_random_name()
	has_started = true
	location = "home"
	day = 1
	time_slot = 0
	mood = 84
	fatigue = 6
	level = 1
	exp = 0
	exp_next = 100
	gold = 340
	total_earned_gold = 0
	fame = 20
	charm = 18
	town_prosperity = 35
	dungeon_floor = 1
	dungeon_f1_cleared = false
	story_chapter_done = false
	claimed_quests.clear()
	unlocked_cgs.clear()
	potions = 3
	weapon_tier = 0
	armor_tier = 0
	house_tier = 0
	ingredients = 12
	market_ingredient_price = 10
	shop_type = ""
	shop_recipes = 1
	shop_staff = 0
	restock_timer = 0.0
	restock_pending_qty = 0
	idle_accum_sec = 0.0
	pending_revenue = 0
	party = []
	recent_logs.clear()

	base_hp = 125; base_mp = 85; base_atk = 15; base_def = 9; base_mag = 16; base_spd = 210

	match apostle_id:
		"gemini": base_mag += 5; base_spd += 12; charm += 8; mood = 90
		"claude": fame += 18; base_def += 4; charm += 6
		"chatgpt": gold += 140; base_hp += 20; charm += 10
		"deepseek": market_ingredient_price = 8; base_mag += 4
		"grok": base_atk += 6; potions += 2; charm += 4

	match town_id:
		"elven": base_mp += 20; ingredients += 4; charm += 4
		"dwarven": base_def += 4; base_atk += 3
		"beastkin": gold += 80; town_prosperity += 10

	hp = get_max_hp()
	mp = get_max_mp()
	refresh_guild_candidates(true)
	add_log(_pick(
		"第 1 天晨：%s 與 %s 抵達「%s」的新家！" % [player_name, I18n.t("apostle_" + apostle_id), I18n.t("town_" + town_id)],
		"Day 1 Morning: %s and %s arrive at %s!" % [player_name, I18n.t("apostle_" + apostle_id), I18n.t("town_" + town_id)],
		"1日目朝：%s と %s が「%s」へ到着！" % [player_name, I18n.t("apostle_" + apostle_id), I18n.t("town_" + town_id)]
	))
	save_game()
	emit_signal("state_changed")
	sync_web_debug()

func reset_save_and_restart() -> void:
	has_started = false
	if FileAccess.file_exists(SAVE_PATH):
		DirAccess.remove_absolute(SAVE_PATH)
	emit_signal("state_changed")
	sync_web_debug()

func set_location(loc: String) -> void:
	if loc != "home" and loc != "town":
		return
	location = loc
	save_game()
	emit_signal("state_changed")
	sync_web_debug()

func select_class(new_job: String) -> void:
	if new_job != "mage" and new_job != "swordsman" and new_job != "rogue":
		return
	var first_pick: bool = (job_id == "")
	job_id = new_job
	if first_pick:
		match new_job:
			"mage":
				base_mp += 35; base_mag += 10; base_spd += 8
			"swordsman":
				base_hp += 40; base_atk += 9; base_def += 6
			"rogue":
				base_hp += 15; base_atk += 7; base_spd += 45
		hp = get_max_hp()
		mp = get_max_mp()
	AudioSynth.play("great")
	add_log(I18n.tf("guild_class_switched", [I18n.t("job_" + new_job)]))
	save_game()
	emit_signal("state_changed")
	sync_web_debug()

# Quest Objective Log Helpers
func is_quest_done(qid: String) -> bool:
	match qid:
		"q1": return job_id != ""
		"q2": return total_earned_gold >= 300
		"q3": return shop_type != "" or party.size() >= 1
		"q4": return dungeon_f1_cleared
	return false

func get_quest_progress_text(qid: String) -> String:
	match qid:
		"q1": return "1 / 1" if job_id != "" else "0 / 1"
		"q2": return "%d / 300 G" % mini(300, total_earned_gold)
		"q3": return "1 / 1" if (shop_type != "" or party.size() >= 1) else "0 / 1"
		"q4": return "1 / 1" if dungeon_f1_cleared else "0 / 1"
	return "-"

func get_claimable_quest_count() -> int:
	var n: int = 0
	for q in QUEST_DEFS:
		var qid: String = str(q["id"])
		if is_quest_done(qid) and not claimed_quests.has(qid):
			n += 1
	return n

func claim_quest(qid: String) -> bool:
	if claimed_quests.has(qid) or not is_quest_done(qid):
		return false
	for q in QUEST_DEFS:
		if str(q["id"]) == qid:
			claimed_quests.append(qid)
			gold += int(q["gold"])
			fame += int(q["fame"])
			charm += int(q["charm"])
			var cg_id: String = str(q["cg"])
			AudioSynth.play("unlock")
			add_log(I18n.t("quest_claimed") + ": " + I18n.t(str(q["title_key"])))
			if not unlocked_cgs.has(cg_id):
				unlocked_cgs.append(cg_id)
				emit_signal("cg_unlocked", cg_id)
			save_game()
			emit_signal("state_changed")
			sync_web_debug()
			return true
	return false

func get_max_hp() -> int:
	return base_hp + (level - 1) * 18 + int(ARMORS[armor_tier]["hp"]) + int(HOUSES[house_tier]["bonus_hp"])

func get_max_mp() -> int:
	return base_mp + (level - 1) * 10 + int(HOUSES[house_tier]["bonus_stat"]) * 3

func get_atk() -> int:
	return base_atk + (level - 1) * 4 + int(WEAPONS[weapon_tier]["atk"]) + int(HOUSES[house_tier]["bonus_stat"])

func get_def() -> int:
	return base_def + (level - 1) * 2 + int(ARMORS[armor_tier]["def"]) + int(HOUSES[house_tier]["bonus_stat"]) / 2

func get_mag() -> int:
	return base_mag + (level - 1) * 4 + int(WEAPONS[weapon_tier]["mag"]) + int(HOUSES[house_tier]["bonus_stat"])

func get_spd() -> int:
	return base_spd + (level - 1) * 3

func get_sale_price() -> int:
	var base: int = 18 + shop_recipes * 11 + shop_staff * 5
	if apostle_id == "chatgpt": base += 6
	if town_id == "elven" and (shop_type == "cafe" or shop_type == "bakery"): base += 6
	elif town_id == "beastkin" and shop_type == "bistro": base += 8
	return base + int(fame / 14)

func get_restock_cost() -> int:
	var unit: int = maxi(5, market_ingredient_price - (2 if apostle_id == "deepseek" else 0))
	return unit * 6

func get_current_recipe_name() -> String:
	if shop_type == "" or not SHOP_RECIPES_MAP.has(shop_type):
		return "-"
	var arr: Array = SHOP_RECIPES_MAP[shop_type].get(I18n.locale, SHOP_RECIPES_MAP[shop_type]["en"])
	return str(arr[clampi(shop_recipes - 1, 0, arr.size() - 1)])

func _roll_outcome() -> String:
	var great_chance: float = clampf(0.20 + float(mood - 50) * 0.006 - float(maxi(0, fatigue - 55)) * 0.005, 0.08, 0.56)
	if randf() < great_chance:
		return "great"
	return "ok"

func _record_gold_earned(amt: int) -> void:
	if amt > 0:
		gold += amt
		total_earned_gold += amt

func _advance_time_slot(slots: int = 1) -> String:
	var prev_label: String = "D%d %s" % [day, get_time_slot_label(time_slot)]
	time_slot += slots
	if time_slot >= 4:
		time_slot = time_slot % 4
		day += 1
		hp = mini(get_max_hp(), hp + int(get_max_hp() * 0.28))
		mp = mini(get_max_mp(), mp + int(get_max_mp() * 0.35))
		fatigue = maxi(0, fatigue - 18)
		market_ingredient_price = randi_range(8, 16)
		refresh_guild_candidates(true)
	if restock_timer > 0.0:
		restock_timer = maxf(0.0, restock_timer - float(slots) * 14.0)
		if restock_timer <= 0.0 and restock_pending_qty > 0:
			ingredients += restock_pending_qty
			restock_pending_qty = 0
	return "%s -> D%d %s" % [prev_label, day, get_time_slot_label(time_slot)]

func _grant_exp(amt: int) -> bool:
	exp += amt
	var leveled: bool = false
	while exp >= exp_next:
		exp -= exp_next
		level += 1
		exp_next = int(float(exp_next) * 1.35)
		hp = get_max_hp()
		mp = get_max_mp()
		leveled = true
	return leveled

func plan_activity(kind: String, arg: Variant = null) -> Dictionary:
	match kind:
		"pt_cafe":
			return {
				"kind": kind, "arg": null, "duration": 2.3, "accent": UITheme.AMBER,
				"title": I18n.t("pt_cafe"),
				"phases": [
					_pick("繫上米白圍裙，學習拉出可愛的星光奶泡～", "Tying on the apron and practicing latte art!", "エプロンを付けて星光ラテアートに挑戦！"),
					_pick("微笑招呼來店的旅人與冒險者們！", "Greeting travelers with a warm, charming smile!", "旅人や冒険者さんを笑顔でおもてなし！"),
					_pick("店長滿意地點點頭，還包了甜甜的小費呢！", "The manager smiles brightly and hands over bonus tips!", "店長さんも大満足！チップを弾んでくれました！")
				]
			}
		"pt_library":
			return {
				"kind": kind, "arg": null, "duration": 2.2, "accent": UITheme.SAPPHIRE,
				"title": I18n.t("pt_library"),
				"phases": [
					_pick("將泛黃的魔導典籍依照星象分類歸架……", "Sorting ancient arcane tomes by constellation...", "古い魔導書を星座順に丁寧に整理中……"),
					_pick("順手翻閱了一頁有趣的魔法筆記，頓覺豁然開朗！", "Skimming an intriguing spell note sparks fresh insight!", "面白い魔法メモを見つけてひらめきが！"),
					_pick("書櫃整潔如新，獲得館長的熱心讚賞與薪資！", "Spotless shelves earn praise and steady pay!", "本棚がぴかぴかに！館長さんから感謝とお給料！")
				]
			}
		"pt_smith":
			return {
				"kind": kind, "arg": null, "duration": 2.4, "accent": UITheme.CRIMSON,
				"title": I18n.t("pt_smith"),
				"phases": [
					_pick("戴上厚手套，幫忙搬運剛冷卻的礦石與炭袋……", "Hauling ore crates and charcoal sacks by the forge...", "厚手の手袋で鉱石や炭袋を力いっぱい運搬……"),
					_pick("聽著叮叮噹噹的鍛鐵節奏，體魄也悄悄變結實了！", "Working beside the anvil builds grit and strength!", "鍛冶のリズムに合わせて体もぐっと引き締まった！"),
					_pick("辛苦一天結束，結帳袋沉甸甸的好有成就感！", "Hard shift done—heavy coin pouch earned!", "一日の仕事完了！ずっしり重い報酬袋だ！")
				]
			}
		"pt_harbor":
			return {
				"kind": kind, "arg": null, "duration": 2.3, "accent": UITheme.CYAN,
				"title": I18n.t("pt_harbor"),
				"phases": [
					_pick("海風吹拂碼頭，拿著羽毛筆清點剛靠岸的貨箱……", "Counting crates under crisp sea breezes...", "潮風のもと、羽ペンで届いた木箱を数えます……"),
					_pick("敏捷核對香料與布匹清單，零失誤通關！", "Checking spice & silk manifests with sharp speed!", "香料と反物の目録を素早く照合、ミスゼロ！"),
					_pick("商隊船長哈哈大笑，大方付給我們豐厚報酬！", "The captain laughs warmly and pays generously!", "船長さんも上機嫌で弾んでくれました！")
				]
			}
		"shop_open":
			var s_type: String = str(arg)
			if gold < 120:
				return {"error": I18n.t("msg_no_gold")}
			return {
				"kind": kind, "arg": s_type, "duration": 2.4, "accent": UITheme.EMERALD,
				"title": I18n.t("shop_" + s_type) + " · " + _pick("籌備開業", "Grand Opening", "開店準備"),
				"phases": [
					_pick("正在擦亮木製招牌與整理吧台……", "Polishing the wooden signboard & counter...", "木の看板とカウンターを整えています……"),
					_pick("試做招牌品項，街道上飄起誘人香氣！", "Testing signature dishes—aroma fills the lane!", "看板メニューを試作中！良い香りが広がります！"),
					_pick("剪綵亮燈！第一批客人笑著推開大門！", "Doors open wide to smiling first guests!", "ついに灯りがともり、最初のお客様が来店！")
				]
			}
		"shop_shift":
			if shop_type == "":
				return {"error": I18n.t("shop_choose_title")}
			if ingredients < 2:
				return {"error": I18n.t("msg_no_stock")}
			return {
				"kind": kind, "arg": shop_type, "duration": 2.5, "accent": UITheme.GOLD,
				"title": I18n.t("shop_" + shop_type) + " · " + _pick("顧店營業輪班", "Shop Shift", "お店番シフト"),
				"phases": [
					_pick("掛上營業牌子，熱情迎接街角早到的熟客～", "Hanging the open sign and greeting regulars!", "営業札をかけて常連さんをお出迎え！"),
					_pick("客人絡繹不絕！雙手俐落端出「%s」！" % get_current_recipe_name(), "Serving bustling tables with %s!" % get_current_recipe_name(), "大忙し！「%s」を笑顔でお届け中！" % get_current_recipe_name()),
					_pick("黃昏打烊清點錢櫃，沉甸甸的金幣響個不停！", "Closing up and counting the day's gleaming coins!", "閉店後にレジを精算、コインがきらり！")
				]
			}
		"shop_develop":
			var cost_d: int = 80 + shop_recipes * 65
			if shop_recipes >= 5 or gold < cost_d:
				return {"error": I18n.t("msg_no_gold")}
			return {
				"kind": kind, "arg": cost_d, "duration": 2.2, "accent": UITheme.EMERALD,
				"title": _pick("研發新食譜", "Recipe Research", "新レシピ研究"),
				"phases": [
					_pick("翻閱筆記與精選當地新鮮香草……", "Studying notes & selecting fresh local herbs...", "ノートを開いて新鮮な香草を選んでいます……"),
					_pick("反覆調整火候與比例，閃過絕妙靈感！", "Adjusting heat and flavor—spark of genius!", "火加減と配合を試行錯誤……ひらめいた！"),
					_pick("試吃一口，簡直令人幸福得轉圈圈呢！", "Taste test complete—absolutely delicious!", "ひと口試食……ほっぺたが落ちそうな出来！")
				]
			}
		"shop_restock":
			var cost_r: int = get_restock_cost()
			if gold < cost_r:
				return {"error": I18n.t("msg_no_gold")}
			return {
				"kind": kind, "arg": cost_r, "duration": 2.1, "accent": UITheme.CYAN,
				"title": _pick("中央市場進貨採購", "Market Restock Run", "中央市場の仕入れ"),
				"phases": [
					_pick("拿著採購清單走進熱鬧喧騰的中央市場！", "Heading into the bustling Central Market!", "買い物リストを片手に中央市場へ！"),
					_pick("逐攤比價挑選最新鮮的食材與香料……", "Haggling sharply for the freshest crates...", "相場を見極めて新鮮な食材を厳選中……"),
					_pick("貨箱點算完成，滿載而歸準備開工！", "Crates loaded and ready for the kitchen!", "積み込み完了！これで仕込みは万全です！")
				]
			}
		"shop_hire":
			var cost_h: int = 110 + shop_staff * 95
			if shop_staff >= 4 or gold < cost_h:
				return {"error": I18n.t("msg_no_gold")}
			return {
				"kind": kind, "arg": cost_h, "duration": 2.1, "accent": UITheme.SAPPHIRE,
				"title": _pick("面試招募店員", "Staff Interview", "スタッフ面接"),
				"phases": [
					_pick("閱讀來自城鎮各地的應徵信件……", "Reviewing applications from across town...", "街中から届いた応募書に目を通しています……"),
					_pick("請候補店員試做接待與端盤動作！", "Testing hospitality and serving rhythm!", "実際に接客と配膳を体験してもらいます！"),
					_pick("默契滿分！順利找到可靠的幫手啦！", "Wonderful synergy—hired a reliable helper!", "息もぴったり！頼もしい仲間が加わります！")
				]
			}
		"evt_lost_child":
			return {
				"kind": kind, "arg": null, "duration": 2.3, "accent": UITheme.EMERALD,
				"title": _pick("幫忙尋找走失的孩子", "Find a Lost Child", "迷子探し"),
				"phases": [
					_pick("先安慰焦急的母親，記下孩子的衣著特徵……", "Comforting the worried mother and noting clues...", "心配そうなお母さんから特徴を聞き取り中……"),
					_pick("穿梭市集巷弄，沿路向攤商打聽去向！", "Asking stall keepers down every winding alley!", "市場の露店を一軒ずつ聞き込み捜索！"),
					_pick("在噴泉邊找到抱著布偶的小傢伙，平安送回啦！", "Found the child safe by the fountain!", "噴水の前で無事発見！笑顔で再会しました！")
				]
			}
		"evt_civic_aid":
			return {
				"kind": kind, "arg": null, "duration": 2.3, "accent": UITheme.SAPPHIRE,
				"title": _pick("協助城鎮巡守與修繕", "Town Watch Patrol", "街の見回り協力"),
				"phases": [
					_pick("與守衛隊會合，領取燈籠與結界符紙……", "Meeting the Watch with lanterns and ward charms...", "見回り隊と合流し、結界札を受け取ります……"),
					_pick("沿著石板路巡查街燈、修補老舊木牌！", "Inspecting streetlamps and mending worn signs!", "街灯の点検や看板の修繕を丁寧に進行中！"),
					_pick("鎮民紛紛點頭致意，街區變得更加明亮安心！", "Townsfolk wave warmly as the wards shine bright!", "街のみんなから感謝の声、治安もばっちり！")
				]
			}
		"evt_train":
			return {
				"kind": kind, "arg": null, "duration": 2.3, "accent": UITheme.AMBER,
				"title": _pick("廣場自主修練", "Plaza Training", "広場で自主鍛錬"),
				"phases": [
					_pick("換上輕便練習服，在陽光廣場暖身拉筋！", "Warming up in the sunlit square!", "動きやすい装いで広場にて準備運動！"),
					_pick("專注磨練「%s」的招牌技巧與節奏！" % get_job_display(), "Drilling signature %s techniques!" % get_job_display(), "「%s」の技と間合いを集中特訓中！" % get_job_display()),
					_pick("呼——收勢吐氣，感覺身體變得更加輕盈強大了！", "Steadying breath—stronger and sharper than before!", "ふぅ……動きがキレてきた実感があるよ！")
				]
			}
		"evt_steal":
			return {
				"kind": kind, "arg": null, "duration": 2.2, "accent": UITheme.CRIMSON,
				"title": _pick("暗巷潛行試探", "Dark Alley Heist", "裏路地のスリ"),
				"phases": [
					_pick("壓低帽沿，悄悄貼著石牆潛入昏暗後巷……", "Slipping quietly into the shadowed alley...", "影に紛れて裏路地へそっと忍び込みます……"),
					_pick("瞄準商人鼓鼓的錢袋，屏住呼吸伸出手……", "Reaching carefully toward a heavy coin pouch...", "商人の膨らんだ革袋へ息を潜めて接近……"),
					_pick("腳步聲響起！結果究竟是得手還是被發現……？", "Footsteps echo nearby—will we slip away cleanly?", "足音が近づく！無事逃げ切れるか……？")
				]
			}
		"evt_story":
			if story_chapter_done:
				return {"error": I18n.t("story_done")}
			return {
				"kind": kind, "arg": null, "duration": 2.6, "accent": UITheme.GOLD,
				"title": _pick("使徒專屬奇幻章節", "Apostle Story Chapter", "使徒専用ストーリー"),
				"phases": [
					_pick("城鎮長老遞來一封封印著星紋火漆的委託信……", "An elder presents a star-sealed letter of plea...", "長老から星紋の封蝋がついた依頼状が届いた……"),
					_pick("與「%s」的古老力量產生溫柔共鳴！" % I18n.t("town_" + town_id), "Resonating gently with the ancient spirit of %s!" % I18n.t("town_" + town_id), "「%s」に宿る古の力と静かに共鳴！" % I18n.t("town_" + town_id)),
					_pick("星光灑滿廣場，使徒的傳說正式寫下第一頁！", "Starlight sweeps the square—a legend begins!", "光が広場を満たし、新たな伝説の一頁が刻まれた！")
				]
			}
		"home_rest":
			return {
				"kind": kind, "arg": null, "duration": 2.0, "accent": UITheme.EMERALD,
				"title": _pick("自宅花茶休養", "Peaceful Rest at Home", "自宅での休息"),
				"phases": [
					_pick("點起暖橘壁燈，泡上一壺散發清香的草本花茶……", "Steeping warm herbal tea by amber lantern light...", "温かいランプのもとでハーブティーを淹れます……"),
					_pick("伴著窗外微風安穩入睡，洗去一整天的疲憊。", "Sleeping soundly as a gentle breeze drifts past.", "柔らかな風に包まれて、今日の疲れを癒やします。"),
					_pick("清晨陽光灑落！元氣滿點迎接新的一天！", "Morning sunlight returns—fully refreshed!", "さわやかな朝日が差し込み、元気いっぱい！")
				]
			}
		"home_upgrade":
			if house_tier >= HOUSES.size() - 1:
				return {"error": I18n.t("house_max")}
			var nxt_t: int = house_tier + 1
			var cost_u: int = int(HOUSES[nxt_t]["cost"])
			if gold < cost_u:
				return {"error": I18n.t("msg_no_gold")}
			return {
				"kind": kind, "arg": nxt_t, "duration": 2.3, "accent": UITheme.GOLD,
				"title": _pick("購置升級新家", "Residence Upgrade", "新居へのお引越し"),
				"phases": [
					_pick("與仲介一起確認地契並簽下金色羽筆契約……", "Signing the deed with a golden quill...", "羽ペンで新居の契約書にサイン中……"),
					_pick("工人搬進柔軟絨毯與木質書櫃，仔細布置房間！", "Moving in cozy rugs, shelves, and warm lamps!", "家具やランプを運んでお部屋を整えています！"),
					_pick("屬於我們的新家落成囉！住起來好幸福呀！", "Our lovely new home is officially ready!", "素敵なお家が完成！とても居心地がいいね！")
				]
			}
		"guild_recruit":
			var idx: int = int(arg)
			if idx < 0 or idx >= guild_candidates.size() or party.size() >= 3:
				return {"error": "Cannot recruit"}
			var c: Dictionary = guild_candidates[idx]
			if gold < int(c["cost"]):
				return {"error": I18n.t("msg_no_gold")}
			return {
				"kind": kind, "arg": idx, "duration": 2.0, "accent": UITheme.SAPPHIRE,
				"title": _pick("公會招募面試", "Guild Recruitment", "ギルド勧誘面接"),
				"phases": [
					_pick("邀請「%s」到木桌前聊聊冒險經歷……" % str(c.get(I18n.locale, c["en"])), "Chatting over tavern tea with %s..." % str(c.get(I18n.locale, c["en"])), "「%s」と冒険の話を交わしています……" % str(c.get(I18n.locale, c["en"]))),
					_pick("確認裝備、分工與作戰默契！", "Aligning combat roles & party tactics!", "装備と作戦の相性をしっかり確認中！"),
					_pick("握手簽署冒險契約，歡迎加入我們的隊伍！", "Contract signed—welcome to the party!", "契約成立！頼もしい仲間が加わりました！")
				]
			}
	return {"error": "Unknown activity"}

func commit_activity(plan: Dictionary) -> Dictionary:
	var kind: String = str(plan["kind"])
	var arg: Variant = plan.get("arg", null)
	var outcome: String = _roll_outcome()
	var lines: Array[String] = []
	var trigger_duel: bool = false
	var time_note: String = ""

	match kind:
		"pt_cafe":
			var g1: int = int(randi_range(62, 85) * (1.35 if outcome == "great" else 1.0))
			_record_gold_earned(g1)
			charm += 5 if outcome == "great" else 3
			mood = clampi(mood + 4, 0, 100)
			fatigue = clampi(fatigue + 14, 0, 100)
			time_note = _advance_time_slot(1)
			lines.append("+%d G   |   +%d %s" % [g1, 5 if outcome == "great" else 3, I18n.t("lbl_charm")])
			lines.append("%s +14   |   %s +4" % [I18n.t("lbl_fatigue"), I18n.t("lbl_mood")])
		"pt_library":
			var g2: int = int(randi_range(44, 64) * (1.35 if outcome == "great" else 1.0))
			_record_gold_earned(g2)
			base_mag += 3 if outcome == "great" else 2
			charm += 2
			fatigue = clampi(fatigue + 10, 0, 100)
			time_note = _advance_time_slot(1)
			lines.append("+%d G   |   +%d %s   |   +2 %s" % [g2, 3 if outcome == "great" else 2, I18n.t("lbl_mag"), I18n.t("lbl_charm")])
			lines.append("%s +10" % I18n.t("lbl_fatigue"))
		"pt_smith":
			var g3: int = int(randi_range(68, 98) * (1.35 if outcome == "great" else 1.0))
			_record_gold_earned(g3)
			base_atk += 3 if outcome == "great" else 2
			base_def += 1
			fatigue = clampi(fatigue + 20, 0, 100)
			time_note = _advance_time_slot(1)
			lines.append("+%d G   |   +%d %s   |   +1 %s" % [g3, 3 if outcome == "great" else 2, I18n.t("lbl_atk"), I18n.t("lbl_def")])
			lines.append("%s +20" % I18n.t("lbl_fatigue"))
		"pt_harbor":
			var g4: int = int(randi_range(60, 86) * (1.35 if outcome == "great" else 1.0))
			_record_gold_earned(g4)
			base_spd += 7 if outcome == "great" else 5
			town_prosperity += 3
			fatigue = clampi(fatigue + 15, 0, 100)
			time_note = _advance_time_slot(1)
			lines.append("+%d G   |   +%d %s   |   +3 %s" % [g4, 7 if outcome == "great" else 5, I18n.t("lbl_spd"), I18n.t("lbl_prosperity")])
			lines.append("%s +15" % I18n.t("lbl_fatigue"))
		"shop_open":
			var s_type: String = str(arg)
			gold -= 120
			shop_type = s_type
			shop_recipes = 1
			shop_staff = 1
			town_prosperity += 8
			fame += 6
			mood = clampi(mood + 10, 0, 100)
			fatigue = clampi(fatigue + 12, 0, 100)
			time_note = _advance_time_slot(1)
			lines.append("-120 G   |   " + I18n.t("shop_" + s_type))
			lines.append("+8 %s   |   +6 %s   |   %s +10" % [I18n.t("lbl_prosperity"), I18n.t("lbl_fame"), I18n.t("lbl_mood")])
		"shop_shift":
			var mult: float = 1.45 if outcome == "great" else 1.0
			var used: int = mini(ingredients, 2 + shop_staff)
			ingredients = maxi(0, ingredients - used)
			var earn: int = int(get_sale_price() * maxi(2, used) * mult) + (20 if outcome == "great" else 0)
			_record_gold_earned(earn)
			var f_gain: int = 8 if outcome == "great" else 4
			fame += f_gain
			town_prosperity += 4 if outcome == "great" else 2
			var xp_gain: int = 36 if outcome == "great" else 24
			var lv_up: bool = _grant_exp(xp_gain)
			mood = clampi(mood + (6 if outcome == "great" else 1), 0, 100)
			fatigue = clampi(fatigue + 16, 0, 100)
			time_note = _advance_time_slot(1)
			lines.append("+%d G   |   -%d %s" % [earn, used, I18n.t("lbl_ingredients")])
			lines.append("+%d %s   |   +%d EXP%s" % [f_gain, I18n.t("lbl_fame"), xp_gain, "  [LV UP!]" if lv_up else ""])
			lines.append("%s +16" % I18n.t("lbl_fatigue"))
		"shop_develop":
			var cost_d: int = int(arg)
			gold -= cost_d
			shop_recipes = mini(5, shop_recipes + 1)
			var f_gain2: int = 12 if outcome == "great" else 7
			fame += f_gain2
			charm += 2
			town_prosperity += 5
			mood = clampi(mood + 8, 0, 100)
			fatigue = clampi(fatigue + 12, 0, 100)
			time_note = _advance_time_slot(1)
			lines.append("-%d G   |   %s Lv.%d/5" % [cost_d, get_current_recipe_name(), shop_recipes])
			lines.append("+%d %s   |   +5 %s   |   +2 %s" % [f_gain2, I18n.t("lbl_fame"), I18n.t("lbl_prosperity"), I18n.t("lbl_charm")])
		"shop_restock":
			var cost_r: int = int(arg)
			gold -= cost_r
			var qty: int = 14 if outcome == "great" else 10
			ingredients += qty
			fatigue = clampi(fatigue + 10, 0, 100)
			time_note = _advance_time_slot(1)
			lines.append("-%d G   |   +%d %s" % [cost_r, qty, I18n.t("lbl_ingredients")])
		"shop_hire":
			var cost_h: int = int(arg)
			gold -= cost_h
			shop_staff = mini(4, shop_staff + 1)
			town_prosperity += 6
			mood = clampi(mood + 6, 0, 100)
			fatigue = clampi(fatigue + 10, 0, 100)
			time_note = _advance_time_slot(1)
			lines.append("-%d G   |   %d / 4" % [cost_h, shop_staff])
			lines.append("+6 %s   |   %s +6" % [I18n.t("lbl_prosperity"), I18n.t("lbl_mood")])
		"evt_lost_child":
			var reward_g: int = 75 if outcome == "great" else 48
			var reward_f: int = 18 if outcome == "great" else 12
			_record_gold_earned(reward_g)
			fame += reward_f
			charm += 2
			town_prosperity += 5
			mood = clampi(mood + 10, 0, 100)
			fatigue = clampi(fatigue + 12, 0, 100)
			time_note = _advance_time_slot(1)
			lines.append("+%d G   |   +%d %s   |   +5 %s" % [reward_g, reward_f, I18n.t("lbl_fame"), I18n.t("lbl_prosperity")])
			lines.append("%s +10   |   %s +12" % [I18n.t("lbl_mood"), I18n.t("lbl_fatigue")])
		"evt_civic_aid":
			var g_c: int = 45 if outcome == "great" else 30
			var p_c: int = 12 if outcome == "great" else 8
			_record_gold_earned(g_c)
			fame += 12 if outcome == "great" else 9
			town_prosperity += p_c
			mood = clampi(mood + 4, 0, 100)
			fatigue = clampi(fatigue + 14, 0, 100)
			time_note = _advance_time_slot(1)
			lines.append("+%d G   |   +%d %s   |   +%d %s" % [g_c, 12 if outcome == "great" else 9, I18n.t("lbl_fame"), p_c, I18n.t("lbl_prosperity")])
		"evt_train":
			var gain: int = 4 if outcome == "great" else 2
			if job_id == "mage": base_mag += gain; base_mp += gain * 4
			elif job_id == "swordsman": base_atk += gain; base_hp += gain * 6; base_def += 1
			else: base_atk += gain; base_spd += gain * 5
			var xp_t: int = 48 if outcome == "great" else 32
			var lv_t: bool = _grant_exp(xp_t)
			mood = clampi(mood + 5, 0, 100)
			fatigue = clampi(fatigue + 20, 0, 100)
			time_note = _advance_time_slot(1)
			lines.append("+%d   |   +%d EXP%s" % [gain, xp_t, "  [LV UP!]" if lv_t else ""])
			lines.append("%s +20   |   %s +5" % [I18n.t("lbl_fatigue"), I18n.t("lbl_mood")])
		"evt_steal":
			var loot: int = randi_range(105, 160)
			_record_gold_earned(loot)
			fame = maxi(-100, fame - 18)
			fatigue = clampi(fatigue + 14, 0, 100)
			mood = clampi(mood - 8, 0, 100)
			time_note = _advance_time_slot(1)
			var caught: bool = (fame < 12) or (randf() < 0.50)
			if caught:
				outcome = "trouble"
				trigger_duel = true
				lines.append("+%d G   |   -18 %s" % [loot, I18n.t("lbl_fame")])
				lines.append(_pick("糟了，被守衛隊長逮個正著！準備迎戰！", "Caught by the Guard Captain! Duel starts!", "衛兵隊長に見つかった！決闘に突入します！"))
			else:
				lines.append("+%d G   |   -18 %s" % [loot, I18n.t("lbl_fame")])
				lines.append(_pick("悄無聲息全身而退……但名聲下降了。", "Slipped away unseen... fame dropped.", "逃げ切れたが、名声が下がってしまった。"))
		"evt_story":
			outcome = "great"
			story_chapter_done = true
			_record_gold_earned(140)
			fame += 24
			charm += 6
			town_prosperity += 12
			mood = clampi(mood + 18, 0, 100)
			time_note = _advance_time_slot(1)
			lines.append("+140 G   |   +24 %s   |   +12 %s" % [I18n.t("lbl_fame"), I18n.t("lbl_prosperity")])
		"home_rest":
			outcome = "great" if fatigue >= 35 else "ok"
			day += 1
			time_slot = 0
			hp = get_max_hp()
			mp = get_max_mp()
			fatigue = 0
			mood = clampi(mood + 22, 0, 100)
			market_ingredient_price = randi_range(8, 16)
			refresh_guild_candidates(true)
			time_note = _pick("迎來第 %d 天 晨" % day, "Welcome to Day %d Morning" % day, "%d日目 朝へ" % day)
			lines.append("HP / MP 100%   |   %s -> 0   |   %s +22" % [I18n.t("lbl_fatigue"), I18n.t("lbl_mood")])
		"home_upgrade":
			outcome = "great"
			var nxt_t: int = int(arg)
			var cost_u: int = int(HOUSES[nxt_t]["cost"])
			gold -= cost_u
			house_tier = nxt_t
			fame += 18
			charm += 6
			town_prosperity += 10
			mood = 100
			fatigue = 0
			hp = get_max_hp()
			mp = get_max_mp()
			time_note = _advance_time_slot(1)
			lines.append("-%d G   |   %s" % [cost_u, str(HOUSES[house_tier].get(I18n.locale, HOUSES[house_tier]["en"]))])
			lines.append("+18 %s   |   +6 %s" % [I18n.t("lbl_fame"), I18n.t("lbl_charm")])
		"guild_recruit":
			var idx: int = int(arg)
			var c: Dictionary = guild_candidates[idx]
			var cost_p: int = int(c["cost"])
			gold -= cost_p
			party.append(c)
			guild_candidates.remove_at(idx)
			mood = clampi(mood + 8, 0, 100)
			time_note = _advance_time_slot(1)
			lines.append("-%d G   |   +1 %s (%s)" % [cost_p, str(c.get(I18n.locale, c["en"])), str(c["rank"])])

	var res_log: String = "[D%d %s] %s (%s)" % [day, get_time_slot_label(), str(plan["title"]), I18n.t("res_" + outcome)]
	add_log(res_log)
	if outcome == "great": AudioSynth.play("great")
	elif outcome == "trouble": AudioSynth.play("hit")
	else: AudioSynth.play("coin")

	save_game()
	emit_signal("state_changed")
	sync_web_debug()
	return {"outcome": outcome, "lines": lines, "timeNote": time_note, "triggerDuel": trigger_duel}

func collect_revenue() -> int:
	if pending_revenue <= 0:
		return 0
	var amt: int = pending_revenue
	_record_gold_earned(amt)
	pending_revenue = 0
	AudioSynth.play("coin")
	add_log(_pick("領取店鋪放置收益 +%d G。" % amt, "Collected +%d G idle revenue." % amt, "放置売上 +%d G を回収。" % amt))
	save_game()
	emit_signal("state_changed")
	sync_web_debug()
	return amt

func buy_weapon(tier: int) -> bool:
	if tier <= weapon_tier or tier >= WEAPONS.size(): return false
	var cost: int = int(WEAPONS[tier]["cost"])
	if gold < cost:
		add_log(I18n.t("msg_no_gold")); return false
	gold -= cost; weapon_tier = tier; AudioSynth.play("coin")
	add_log(_pick("裝備了「%s」！" % str(WEAPONS[tier]["zh-TW"]), "Equipped %s!" % str(WEAPONS[tier]["en"]), "「%s」を装備！" % str(WEAPONS[tier]["ja"])))
	save_game(); emit_signal("state_changed"); return true

func buy_armor(tier: int) -> bool:
	if tier <= armor_tier or tier >= ARMORS.size(): return false
	var cost: int = int(ARMORS[tier]["cost"])
	if gold < cost:
		add_log(I18n.t("msg_no_gold")); return false
	gold -= cost; armor_tier = tier; hp = mini(get_max_hp(), hp + int(ARMORS[tier]["hp"])); AudioSynth.play("coin")
	add_log(_pick("穿上了「%s」！" % str(ARMORS[tier]["zh-TW"]), "Equipped %s!" % str(ARMORS[tier]["en"]), "「%s」を装備！" % str(ARMORS[tier]["ja"])))
	save_game(); emit_signal("state_changed"); return true

func buy_potion(qty: int = 1) -> bool:
	var cost: int = 35 * qty
	if gold < cost:
		add_log(I18n.t("msg_no_gold")); return false
	gold -= cost; potions += qty; AudioSynth.play("heal")
	add_log(_pick("購買了 %d 瓶治療藥水。" % qty, "Bought %d potion(s)." % qty, "回復薬を %d 個購入。" % qty))
	save_game(); emit_signal("state_changed"); return true

func buy_direct_ingredients(qty: int = 5) -> bool:
	var unit: int = maxi(5, market_ingredient_price - (2 if apostle_id == "deepseek" else 0))
	var cost: int = unit * qty
	if gold < cost:
		add_log(I18n.t("msg_no_gold")); return false
	gold -= cost; ingredients += qty; AudioSynth.play("coin")
	add_log(_pick("現購 %d 份食材（-%d G）。" % [qty, cost], "Bought %d stock (-%d G)." % [qty, cost], "食材 %d 個を購入（-%d G）。" % [qty, cost]))
	save_game(); emit_signal("state_changed"); return true

func start_rival_duel() -> void:
	AudioSynth.play("slash")
	emit_signal("battle_requested", "duel", I18n.t("battle_duel_title"))

func start_dungeon_expedition() -> void:
	AudioSynth.play("magic")
	emit_signal("battle_requested", "dungeon", I18n.tf("battle_dungeon_title", [dungeon_floor]))

func refresh_guild_candidates(free_refresh: bool = false) -> bool:
	var cost: int = 0 if free_refresh else 25
	if not free_refresh:
		if gold < cost:
			add_log(I18n.t("msg_no_gold")); return false
		gold -= cost
		AudioSynth.play("click")
	guild_candidates.clear()
	var power_tier: int = maxi(1, 1 + int((town_prosperity + maxi(0, fame)) / 30))
	var pool: Array = [
		{"zh-TW": "翠羽遊俠·莉亞", "en": "Lia the Sylvan Ranger", "ja": "翠羽・リア", "role": "ranger", "col": Color(0.28, 0.72, 0.46)},
		{"zh-TW": "鐵壁重盾·巴林", "en": "Balin the Iron Shield", "ja": "鉄壁・バリン", "role": "tank", "col": Color(0.82, 0.60, 0.20)},
		{"zh-TW": "焰尾狂戰·凱爾", "en": "Kael the Flame Fang", "ja": "焔尾・カエル", "role": "fighter", "col": Color(0.80, 0.28, 0.28)},
		{"zh-TW": "星紗術師·米拉", "en": "Mira the Starweaver", "ja": "星紗・ミラ", "role": "mage", "col": Color(0.28, 0.56, 0.88)},
		{"zh-TW": "夜影雙刃·諾克斯", "en": "Nox the Nightblade", "ja": "夜影・ノクス", "role": "assassin", "col": Color(0.58, 0.34, 0.78)},
		{"zh-TW": "聖輝牧師·艾蓮", "en": "Elen the Dawn Cleric", "ja": "聖輝・エレン", "role": "cleric", "col": Color(0.88, 0.72, 0.32)}
	]
	pool.shuffle()
	for i in range(4):
		var tpl: Dictionary = pool[i]
		var lv: int = power_tier + randi_range(0, 2)
		var rank_str: String = "S" if lv >= 6 else ("A" if lv >= 4 else ("B" if lv >= 2 else "C"))
		guild_candidates.append({
			"id": "comp_%d_%d" % [Time.get_ticks_msec(), i],
			"zh-TW": tpl["zh-TW"], "en": tpl["en"], "ja": tpl["ja"],
			"role": tpl["role"], "rank": rank_str, "level": lv,
			"max_hp": 85 + lv * 22, "atk": 11 + lv * 4, "cost": 45 + lv * 20,
			"color_hex": (tpl["col"] as Color).to_html(false)
		})
	emit_signal("state_changed")
	return true

func dismiss_party_member(idx: int) -> void:
	if idx < 0 or idx >= party.size(): return
	party.remove_at(idx)
	AudioSynth.play("click")
	save_game(); emit_signal("state_changed"); sync_web_debug()

func apply_battle_result(won: bool, mode: String, loot_gold: int, gain_exp: int, gain_fame: int, remaining_hp: int, remaining_mp: int) -> void:
	hp = clampi(remaining_hp, 20, get_max_hp())
	mp = clampi(remaining_mp, 15, get_max_mp())
	fatigue = clampi(fatigue + 22, 0, 100)
	_advance_time_slot(1)
	if won:
		_record_gold_earned(loot_gold)
		fame += gain_fame; town_prosperity += 5; mood = clampi(mood + 10, 0, 100)
		if mode == "dungeon":
			if dungeon_floor == 1:
				dungeon_f1_cleared = true
			dungeon_floor += 1
		_grant_exp(gain_exp)
		add_log(I18n.tf("battle_victory", [loot_gold, gain_exp, gain_fame]))
	else:
		hp = maxi(25, int(get_max_hp() * 0.4))
		mood = clampi(mood - 12, 0, 100)
		add_log(I18n.t("battle_defeat"))
	save_game(); emit_signal("state_changed"); sync_web_debug()

func add_log(msg: String) -> void:
	recent_logs.push_front(msg)
	if recent_logs.size() > 14: recent_logs.resize(14)
	emit_signal("log_added", msg)

func has_save_file() -> bool:
	return FileAccess.file_exists(SAVE_PATH)

func save_game() -> void:
	var data: Dictionary = {
		"locale": I18n.locale, "has_started": has_started, "location": location,
		"player_name": player_name, "apostle_id": apostle_id, "town_id": town_id, "job_id": job_id,
		"day": day, "time_slot": time_slot, "mood": mood, "fatigue": fatigue,
		"level": level, "exp": exp, "exp_next": exp_next,
		"gold": gold, "total_earned_gold": total_earned_gold,
		"fame": fame, "charm": charm, "town_prosperity": town_prosperity,
		"dungeon_floor": dungeon_floor, "dungeon_f1_cleared": dungeon_f1_cleared,
		"story_chapter_done": story_chapter_done,
		"claimed_quests": claimed_quests, "unlocked_cgs": unlocked_cgs,
		"base_hp": base_hp, "base_mp": base_mp, "hp": hp, "mp": mp,
		"base_atk": base_atk, "base_def": base_def, "base_mag": base_mag, "base_spd": base_spd,
		"potions": potions, "weapon_tier": weapon_tier, "armor_tier": armor_tier, "house_tier": house_tier,
		"ingredients": ingredients, "market_ingredient_price": market_ingredient_price,
		"shop_type": shop_type, "shop_recipes": shop_recipes, "shop_staff": shop_staff,
		"restock_timer": restock_timer, "restock_pending_qty": restock_pending_qty,
		"pending_revenue": pending_revenue, "party": party, "guild_candidates": guild_candidates,
		"recent_logs": recent_logs
	}
	var f: FileAccess = FileAccess.open(SAVE_PATH, FileAccess.WRITE)
	if f:
		f.store_string(JSON.stringify(data))
		f.close()

func load_game() -> bool:
	if not FileAccess.file_exists(SAVE_PATH): return false
	var f: FileAccess = FileAccess.open(SAVE_PATH, FileAccess.READ)
	if not f: return false
	var parsed: Variant = JSON.parse_string(f.get_as_text())
	f.close()
	if typeof(parsed) != TYPE_DICTIONARY: return false
	var d: Dictionary = parsed
	I18n.set_locale(str(d.get("locale", "zh-TW")))
	has_started = bool(d.get("has_started", false))
	location = str(d.get("location", "home"))
	player_name = str(d.get("player_name", "星旅人"))
	apostle_id = str(d.get("apostle_id", "gemini"))
	town_id = str(d.get("town_id", "elven"))
	job_id = str(d.get("job_id", ""))
	day = int(d.get("day", 1)); time_slot = int(d.get("time_slot", 0))
	mood = int(d.get("mood", 80)); fatigue = int(d.get("fatigue", 8))
	level = int(d.get("level", 1)); exp = int(d.get("exp", 0)); exp_next = int(d.get("exp_next", 100))
	gold = int(d.get("gold", 300)); total_earned_gold = int(d.get("total_earned_gold", 0))
	fame = int(d.get("fame", 20)); charm = int(d.get("charm", 18))
	town_prosperity = int(d.get("town_prosperity", 35))
	dungeon_floor = int(d.get("dungeon_floor", 1))
	dungeon_f1_cleared = bool(d.get("dungeon_f1_cleared", false))
	story_chapter_done = bool(d.get("story_chapter_done", false))
	claimed_quests.clear()
	for qid in (d.get("claimed_quests", []) as Array):
		claimed_quests.append(str(qid))
	unlocked_cgs.clear()
	for cid in (d.get("unlocked_cgs", []) as Array):
		unlocked_cgs.append(str(cid))
	base_hp = int(d.get("base_hp", 125)); base_mp = int(d.get("base_mp", 85))
	hp = int(d.get("hp", base_hp)); mp = int(d.get("mp", base_mp))
	base_atk = int(d.get("base_atk", 15)); base_def = int(d.get("base_def", 9))
	base_mag = int(d.get("base_mag", 16)); base_spd = int(d.get("base_spd", 210))
	potions = int(d.get("potions", 3)); weapon_tier = int(d.get("weapon_tier", 0))
	armor_tier = int(d.get("armor_tier", 0)); house_tier = int(d.get("house_tier", 0))
	ingredients = int(d.get("ingredients", 12)); market_ingredient_price = int(d.get("market_ingredient_price", 10))
	shop_type = str(d.get("shop_type", "")); shop_recipes = int(d.get("shop_recipes", 1))
	shop_staff = int(d.get("shop_staff", 0)); restock_timer = float(d.get("restock_timer", 0.0))
	restock_pending_qty = int(d.get("restock_pending_qty", 0)); pending_revenue = int(d.get("pending_revenue", 0))
	party = d.get("party", []) as Array
	guild_candidates = d.get("guild_candidates", []) as Array
	if guild_candidates.is_empty(): refresh_guild_candidates(true)
	recent_logs.clear()
	for entry in (d.get("recent_logs", []) as Array):
		recent_logs.append(str(entry))
	emit_signal("state_changed"); sync_web_debug()
	return true

func sync_web_debug(extra: Dictionary = {}) -> void:
	if not OS.has_feature("web"): return
	var payload: Dictionary = {
		"screen": active_screen, "location": location, "locale": I18n.locale,
		"playerName": player_name, "apostle": apostle_id, "town": town_id, "job": job_id,
		"day": day, "timeSlot": time_slot, "mood": mood, "fatigue": fatigue,
		"level": level, "gold": gold, "earnedGold": total_earned_gold,
		"fame": fame, "charm": charm, "prosperity": town_prosperity,
		"shopType": shop_type, "ingredients": ingredients, "pendingRevenue": pending_revenue,
		"partySize": party.size(), "dungeonFloor": dungeon_floor,
		"claimedQuests": claimed_quests.size(), "unlockedCGs": unlocked_cgs.size(),
		"bgmTown": AudioSynth.has_bgm("town"), "bgmBattle": AudioSynth.has_bgm("battle"),
		"houseTier": house_tier, "hasSave": has_save_file()
	}
	for k in extra.keys():
		payload[k] = extra[k]
	JavaScriptBridge.eval("window.__CHRONICLE_STATE__ = " + JSON.stringify(payload) + ";")
