extends Node

signal state_changed()
signal log_added(msg: String)
signal battle_requested(mode: String, title: String)

const SAVE_PATH: String = "user://chronicle_save.json"

var active_screen: String = "creation"
var has_started: bool = false

# Core Identity
var apostle_id: String = "gemini"
var town_id: String = "elven"
var job_id: String = "mage"

# Princess Maker 4 Time Rhythm & Condition
var day: int = 1
var time_slot: int = 0 # 0 Morning | 1 Noon | 2 Dusk | 3 Night
var mood: int = 78     # 0..100
var fatigue: int = 12  # 0..100

# Progression & Resources
var level: int = 1
var exp: int = 0
var exp_next: int = 100
var gold: int = 320
var fame: int = 20
var town_prosperity: int = 35
var dungeon_floor: int = 1
var story_chapter_done: bool = false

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
	{"zh-TW": "城郊旅人帳篷", "en": "Outskirt Tent", "ja": "郊外の旅人テント", "bonus_hp": 0, "bonus_stat": 0, "cost": 0},
	{"zh-TW": "溫馨原木小屋", "en": "Cozy Timber Cottage", "ja": "温もりの木造コテージ", "bonus_hp": 30, "bonus_stat": 4, "cost": 260},
	{"zh-TW": "商街石造洋房", "en": "Guildstone Townhouse", "ja": "商店街の石造タウンハウス", "bonus_hp": 70, "bonus_stat": 10, "cost": 620},
	{"zh-TW": "星界觀星豪宅", "en": "Astral Starlight Villa", "ja": "星界の観星邸宅", "bonus_hp": 140, "bonus_stat": 20, "cost": 1280}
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
	if I18n.locale == "en":
		return en
	if I18n.locale == "ja":
		return ja
	return zh

func get_time_slot_label(slot_idx: int = -1) -> String:
	var idx: int = time_slot if slot_idx < 0 else clampi(slot_idx, 0, 3)
	return I18n.t("slot_%d" % idx)

func get_apostle_greeting() -> String:
	if fatigue >= 75:
		match apostle_id:
			"gemini": return _pick("哈啊……本哈基米耳朵都要垂下來了喵，回自宅喝杯熱茶休息一下嘛～", "Whew... my ears are drooping. Let's rest at home!", "ふあぁ…お耳がぺたんこになっちゃうよ、お家で休もう？")
			"claude": return _pick("稍微有些疲憊了呢，先回自宅好好調養精神再繼續工作吧。", "I'm a bit weary. A quiet rest at home will restore our poise.", "少し疲れが出ましたね。お家でゆっくり休みましょう。")
			"chatgpt": return _pick("嘿呀～連龍翼都有點痠了呢，回自宅小睡片刻再出發囉～", "Even dragon wings need a nap! Shall we rest at home?", "ふぅ～翼も少し重いかも。お家でひと休みしましょうね。")
			"deepseek": return _pick("效率指數下降 32%。建議立即執行自宅休養流程。", "Efficiency down 32%. Recommend immediate rest cycle.", "効率が低下しています。自宅での休養を推奨します。")
			"grok": return _pick("哼，稍微累了點而已……不過回家補滿體力再宰怪確實更爽。", "Tch, a little tired... fine, let's recharge at home.", "ふっ、少し疲れただけ…でも回復してからの方が派手にやれるな。")
	if mood >= 80:
		match apostle_id:
			"gemini": return _pick("喵嗚～今天星光超耀眼的！主人想先顧店還是出門逛街喵？", "Starlight feels lucky today! Shop shift or town adventure?", "星の光がきらきらだよ！お店番とお出かけ、どっちにする？")
			"claude": return _pick("天氣真舒適呢～搭檔，我們來把今天的行程好好安排吧。", "What a lovely day! Shall we plan our schedule carefully?", "穏やかな良い日和ですね。今日の予定を丁寧に決めましょう。")
			"chatgpt": return _pick("嗯哼～今天狀態滿點喔！不管開店還是冒險都交給姊姊吧～", "I'm feeling radiant today! Leave shops and quests to me!", "今日は絶好調だよ～お店も冒険も姉さんに任せてね！")
			"deepseek": return _pick("各項指標處於最佳區間，今日很適合推進營業與投資。", "All metrics look optimal. Prime time for shop growth!", "全指標が最適です。今日は経営と成長の好機ですよ。")
			"grok": return _pick("心情超棒！不管賺金幣還是踢館，今天都放馬過來吧！", "Feeling sharp today! Gold or duels—bring it all on!", "気分最高！金稼ぎでも決闘でも、全部かかってこい！")
	match time_slot:
		0:
			return _pick("早安！今天的第一段行程要從哪裡開始呢？", "Good morning! Where shall we start today's schedule?", "おはよう！朝の予定はどこから始めようか？")
		1:
			return _pick("正午時分最熱鬧了，市集與店鋪都很適合營業喔。", "Midday buzz! Perfect for shop shifts or market errands.", "お昼どきは市場もお店も一番賑わう時間帯だよ。")
		2:
			return _pick("夕陽照在石板路上好漂亮呀，傍晚要再安排一項委託嗎？", "Golden dusk settles over town. Ready for one more errand?", "夕焼けが綺麗だね。夕方にもう一仕事こなしてみる？")
		_:
			return _pick("夜色深了呢，完成晚間行程或回自宅好好睡一覺吧。", "Night has fallen. Wrap up or rest peacefully at home.", "夜が更けてきたよ。そろそろ自宅でゆっくり休もうか。")

func get_apostle_intro_line(aid: String) -> String:
	match aid:
		"gemini": return _pick("本哈基米的雙星魔法與甜點手藝，包準讓整座城鎮都愛上我們喵！", "Star-crown magic and cozy cafe charm—leave it to me!", "双星の魔導とお菓子作りで、街のみんなを虜にするよ！")
		"claude": return _pick("我會溫柔細膩地把店鋪、商會關係與每一頁冒險紀錄都打理完美呢。", "I will tend our shop, reputation, and every page with care.", "お店も街の信頼も、一ページずつ丁寧に紡いでいきましょう。")
		"chatgpt": return _pick("有白龍姊姊在，不管是開店賺金幣還是守護大家，全部安心交給我囉～", "With your Dragon Sister here, fortune and warmth follow!", "白龍姉さんがいれば、お店も冒険も安心してお任せあれ～")
		"deepseek": return _pick("我已算好最優獲利模型，低買高賣搭配穩健升級就交給我吧。", "Profit curves calculated. Smart restocks start with me.", "最適利回りモデルは算出済み。堅実な経営はお任せを。")
		"grok": return _pick("平靜生活不錯，但偶爾挑戰地下城和暗巷才夠刺激對吧？", "Cozy towns are nice, but dungeons make it really fun!", "穏やかな街も悪くないけど、迷宮と決闘こそ醍醐味だろ？")
	return ""

func start_new_game(p_apostle: String, p_town: String, p_job: String) -> void:
	apostle_id = p_apostle
	town_id = p_town
	job_id = p_job
	has_started = true
	day = 1
	time_slot = 0
	mood = 82
	fatigue = 8
	level = 1
	exp = 0
	exp_next = 100
	gold = 340
	fame = 20
	town_prosperity = 35
	dungeon_floor = 1
	story_chapter_done = false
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

	match job_id:
		"mage":
			base_hp = 115; base_mp = 120; base_atk = 13; base_def = 7; base_mag = 24; base_spd = 215
		"swordsman":
			base_hp = 165; base_mp = 70; base_atk = 22; base_def = 14; base_mag = 10; base_spd = 205
		"rogue":
			base_hp = 130; base_mp = 85; base_atk = 20; base_def = 9; base_mag = 14; base_spd = 260

	match apostle_id:
		"gemini": base_mag += 5; base_spd += 12; mood = 88
		"claude": fame += 18; base_def += 4
		"chatgpt": gold += 140; base_hp += 20
		"deepseek": market_ingredient_price = 8; base_mag += 4
		"grok": base_atk += 6; potions += 2

	match town_id:
		"elven": base_mp += 20; ingredients += 4
		"dwarven": base_def += 4; base_atk += 3
		"beastkin": gold += 80; town_prosperity += 10

	hp = get_max_hp()
	mp = get_max_mp()
	refresh_guild_candidates(true)
	add_log(_pick(
		"第 1 天晨：%s 降臨「%s」，開啟養成與冒險編年史！" % [I18n.t("apostle_" + apostle_id), I18n.t("town_" + town_id)],
		"Day 1 Morning: %s arrives at %s!" % [I18n.t("apostle_" + apostle_id), I18n.t("town_" + town_id)],
		"1日目朝：%s が「%s」へ降臨し物語が開幕！" % [I18n.t("apostle_" + apostle_id), I18n.t("town_" + town_id)]
	))
	save_game()
	emit_signal("state_changed")
	sync_web_debug()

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
	# High mood boosts Great Success; high fatigue introduces hiccups!
	var great_chance: float = clampf(0.18 + float(mood - 50) * 0.006 - float(maxi(0, fatigue - 55)) * 0.005, 0.08, 0.55)
	if randf() < great_chance:
		return "great"
	return "ok"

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

# Build a Princess Maker 4 staged schedule plan WITHOUT instantly mutating state!
func plan_activity(kind: String, arg: Variant = null) -> Dictionary:
	match kind:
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
				"kind": kind, "arg": shop_type, "duration": 2.6, "accent": UITheme.GOLD,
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
				"kind": kind, "arg": cost_d, "duration": 2.3, "accent": UITheme.EMERALD,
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
				"kind": kind, "arg": cost_r, "duration": 2.2, "accent": UITheme.CYAN,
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
				"kind": kind, "arg": cost_h, "duration": 2.2, "accent": UITheme.SAPPHIRE,
				"title": _pick("面試招募店員", "Staff Interview", "スタッフ面接"),
				"phases": [
					_pick("閱讀來自城鎮各地的應徵信件……", "Reviewing applications from across town...", "街中から届いた応募書に目を通しています……"),
					_pick("請候補店員試做接待與端盤動作！", "Testing hospitality and serving rhythm!", "実際に接客と配膳を体験してもらいます！"),
					_pick("默契滿分！順利找到可靠的幫手啦！", "Wonderful synergy—hired a reliable helper!", "息もぴったり！頼もしい仲間が加わります！")
				]
			}
		"evt_lost_child":
			return {
				"kind": kind, "arg": null, "duration": 2.5, "accent": UITheme.EMERALD,
				"title": _pick("幫忙尋找走失的孩子", "Find a Lost Child", "迷子探し"),
				"phases": [
					_pick("先安慰焦急的母親，記下孩子的衣著特徵……", "Comforting the worried mother and noting clues...", "心配そうなお母さんから特徴を聞き取り中……"),
					_pick("穿梭市集巷弄，沿路向攤商打聽去向！", "Asking stall keepers down every winding alley!", "市場の露店を一軒ずつ聞き込み捜索！"),
					_pick("在噴泉邊找到抱著布偶的小傢伙，平安送回啦！", "Found the child safe by the fountain!", "噴水の前で無事発見！笑顔で再会しました！")
				]
			}
		"evt_civic_aid":
			return {
				"kind": kind, "arg": null, "duration": 2.4, "accent": UITheme.SAPPHIRE,
				"title": _pick("協助城鎮巡守與修繕", "Town Watch Patrol", "街の見回り協力"),
				"phases": [
					_pick("與守衛隊會合，領取燈籠與結界符紙……", "Meeting the Watch with lanterns and ward charms...", "見回り隊と合流し、結界札を受け取ります……"),
					_pick("沿著石板路巡查街燈、修補老舊木牌！", "Inspecting streetlamps and mending worn signs!", "街灯の点検や看板の修繕を丁寧に進行中！"),
					_pick("鎮民紛紛點頭致意，街區變得更加明亮安心！", "Townsfolk wave warmly as the wards shine bright!", "街のみんなから感謝の声、治安もばっちり！")
				]
			}
		"evt_train":
			return {
				"kind": kind, "arg": null, "duration": 2.5, "accent": UITheme.AMBER,
				"title": _pick("廣場自主修練", "Plaza Training", "広場で自主鍛錬"),
				"phases": [
					_pick("換上輕便練習服，在陽光廣場暖身拉筋！", "Warming up in the sunlit square!", "動きやすい装いで広場にて準備運動！"),
					_pick("專注磨練「%s」的招牌技巧與節奏！" % I18n.t("job_" + job_id), "Drilling signature %s techniques!" % I18n.t("job_" + job_id), "「%s」の技と間合いを集中特訓中！" % I18n.t("job_" + job_id)),
					_pick("呼——收勢吐氣，感覺身體變得更加輕盈強大了！", "Steadying breath—stronger and sharper than before!", "ふぅ……動きがキレてきた実感があるよ！")
				]
			}
		"evt_steal":
			return {
				"kind": kind, "arg": null, "duration": 2.3, "accent": UITheme.CRIMSON,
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
				"kind": kind, "arg": null, "duration": 2.8, "accent": UITheme.GOLD,
				"title": _pick("使徒專屬奇幻章節", "Apostle Story Chapter", "使徒専用ストーリー"),
				"phases": [
					_pick("城鎮長老遞來一封封印著星紋火漆的委託信……", "An elder presents a star-sealed letter of plea...", "長老から星紋の封蝋がついた依頼状が届いた……"),
					_pick("與「%s」的古老力量產生溫柔共鳴！" % I18n.t("town_" + town_id), "Resonating gently with the ancient spirit of %s!" % I18n.t("town_" + town_id), "「%s」に宿る古の力と静かに共鳴！" % I18n.t("town_" + town_id)),
					_pick("星光灑滿廣場，使徒的傳說正式寫下第一頁！", "Starlight sweeps the square—a legend begins!", "光が広場を満たし、新たな伝説の一頁が刻まれた！")
				]
			}
		"home_rest":
			return {
				"kind": kind, "arg": null, "duration": 2.1, "accent": UITheme.EMERALD,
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
				"kind": kind, "arg": nxt_t, "duration": 2.4, "accent": UITheme.GOLD,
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
				"kind": kind, "arg": idx, "duration": 2.1, "accent": UITheme.SAPPHIRE,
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
			lines.append("-120 G   |   " + I18n.t("shop_" + s_type) + " OPEN!")
			lines.append("+8 %s   |   +6 %s   |   %s +10" % [I18n.t("lbl_prosperity"), I18n.t("lbl_fame"), I18n.t("lbl_mood")])
		"shop_shift":
			var mult: float = 1.45 if outcome == "great" else 1.0
			var used: int = mini(ingredients, 2 + shop_staff)
			ingredients = maxi(0, ingredients - used)
			var earn: int = int(get_sale_price() * maxi(2, used) * mult) + (20 if outcome == "great" else 0)
			gold += earn
			var f_gain: int = 8 if outcome == "great" else 4
			fame += f_gain
			town_prosperity += 4 if outcome == "great" else 2
			var xp_gain: int = 36 if outcome == "great" else 24
			var lv_up: bool = _grant_exp(xp_gain)
			mood = clampi(mood + (6 if outcome == "great" else 1), 0, 100)
			fatigue = clampi(fatigue + 16, 0, 100)
			time_note = _advance_time_slot(1)
			lines.append("+%d G   |   -%d %s" % [earn, used, I18n.t("lbl_ingredients")])
			lines.append("+%d %s   |   +%d EXP%s" % [f_gain, I18n.t("lbl_fame"), xp_gain, "  [LEVEL UP!]" if lv_up else ""])
			lines.append("%s +16" % I18n.t("lbl_fatigue"))
		"shop_develop":
			var cost_d: int = int(arg)
			gold -= cost_d
			shop_recipes = mini(5, shop_recipes + 1)
			var f_gain2: int = 12 if outcome == "great" else 7
			fame += f_gain2
			town_prosperity += 5
			mood = clampi(mood + 8, 0, 100)
			fatigue = clampi(fatigue + 12, 0, 100)
			time_note = _advance_time_slot(1)
			lines.append("-%d G   |   %s Lv.%d/5" % [cost_d, get_current_recipe_name(), shop_recipes])
			lines.append("+%d %s   |   +5 %s   |   %s +8" % [f_gain2, I18n.t("lbl_fame"), I18n.t("lbl_prosperity"), I18n.t("lbl_mood")])
		"shop_restock":
			var cost_r: int = int(arg)
			gold -= cost_r
			var qty: int = 14 if outcome == "great" else 10
			ingredients += qty
			fatigue = clampi(fatigue + 10, 0, 100)
			time_note = _advance_time_slot(1)
			lines.append("-%d G   |   +%d %s" % [cost_r, qty, I18n.t("lbl_ingredients")])
			if outcome == "great":
				lines.append(_pick("攤商老闆多送了 4 份新鮮贈品！", "Bonus +4 fresh ingredients from vendor!", "おまけで新鮮食材を+4個もらえた！"))
		"shop_hire":
			var cost_h: int = int(arg)
			gold -= cost_h
			shop_staff = mini(4, shop_staff + 1)
			town_prosperity += 6
			mood = clampi(mood + 6, 0, 100)
			fatigue = clampi(fatigue + 10, 0, 100)
			time_note = _advance_time_slot(1)
			lines.append("-%d G   |   Staff %d / 4" % [cost_h, shop_staff])
			lines.append("+6 %s   |   %s +6" % [I18n.t("lbl_prosperity"), I18n.t("lbl_mood")])
		"evt_lost_child":
			var reward_g: int = 75 if outcome == "great" else 48
			var reward_f: int = 18 if outcome == "great" else 12
			gold += reward_g
			fame += reward_f
			town_prosperity += 5
			mood = clampi(mood + 10, 0, 100)
			fatigue = clampi(fatigue + 12, 0, 100)
			time_note = _advance_time_slot(1)
			lines.append("+%d G   |   +%d %s   |   +5 %s" % [reward_g, reward_f, I18n.t("lbl_fame"), I18n.t("lbl_prosperity")])
			lines.append("%s +10   |   %s +12" % [I18n.t("lbl_mood"), I18n.t("lbl_fatigue")])
		"evt_civic_aid":
			var g_c: int = 45 if outcome == "great" else 30
			var p_c: int = 12 if outcome == "great" else 8
			gold += g_c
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
			lines.append("+%d Core Stat   |   +%d EXP%s" % [gain, xp_t, "  [LEVEL UP!]" if lv_t else ""])
			lines.append("%s +20   |   %s +5" % [I18n.t("lbl_fatigue"), I18n.t("lbl_mood")])
		"evt_steal":
			var loot: int = randi_range(105, 160)
			gold += loot
			fame = maxi(-100, fame - 18)
			fatigue = clampi(fatigue + 14, 0, 100)
			mood = clampi(mood - 8, 0, 100)
			time_note = _advance_time_slot(1)
			var caught: bool = (fame < 12) or (randf() < 0.50)
			if caught:
				outcome = "trouble"
				trigger_duel = true
				lines.append("+%d G   |   -18 %s" % [loot, I18n.t("lbl_fame")])
				lines.append(_pick("糟了，被城鎮守衛隊長逮個正著！準備迎戰！", "Caught by the Guard Captain! Duel starts!", "衛兵隊長に見つかった！決闘に突入します！"))
			else:
				lines.append("+%d G   |   -18 %s" % [loot, I18n.t("lbl_fame")])
				lines.append(_pick("悄無聲息全身而退……但良心有點不安呢。", "Slipped away unseen... reputation took a hit.", "何とか逃げ切れたけれど、評判が落ちてしまった。"))
		"evt_story":
			outcome = "great"
			story_chapter_done = true
			gold += 140
			fame += 24
			town_prosperity += 12
			mood = clampi(mood + 18, 0, 100)
			time_note = _advance_time_slot(1)
			lines.append("+140 G   |   +24 %s   |   +12 %s" % [I18n.t("lbl_fame"), I18n.t("lbl_prosperity")])
			lines.append(_pick("完成「%s」使徒專屬奇幻章節！" % I18n.t("town_" + town_id), "Completed %s Apostle Chapter!" % I18n.t("town_" + town_id), "「%s」の使徒専用ストーリーを達成！" % I18n.t("town_" + town_id)))
		"home_rest":
			outcome = "great" if fatigue >= 40 else "ok"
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
			lines.append(_pick("中央市場行情更新：%d G / 份" % market_ingredient_price, "Market rate refreshed: %d G" % market_ingredient_price, "中央市場の相場更新：%d G" % market_ingredient_price))
		"home_upgrade":
			outcome = "great"
			var nxt_t: int = int(arg)
			var cost_u: int = int(HOUSES[nxt_t]["cost"])
			gold -= cost_u
			house_tier = nxt_t
			fame += 18
			town_prosperity += 10
			mood = 100
			fatigue = 0
			hp = get_max_hp()
			mp = get_max_mp()
			time_note = _advance_time_slot(1)
			lines.append("-%d G   |   %s" % [cost_u, str(HOUSES[house_tier].get(I18n.locale, HOUSES[house_tier]["en"]))])
			lines.append("+18 %s   |   HP/MP FULL   |   %s MAX" % [I18n.t("lbl_fame"), I18n.t("lbl_mood")])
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
	if outcome == "great":
		AudioSynth.play("great")
	elif outcome == "trouble":
		AudioSynth.play("hit")
	else:
		AudioSynth.play("coin")

	save_game()
	emit_signal("state_changed")
	sync_web_debug()
	return {
		"outcome": outcome,
		"lines": lines,
		"timeNote": time_note,
		"triggerDuel": trigger_duel
	}

func collect_revenue() -> int:
	if pending_revenue <= 0:
		return 0
	var amt: int = pending_revenue
	gold += amt
	pending_revenue = 0
	AudioSynth.play("coin")
	add_log(_pick("領取了店鋪累積收益 +%d G。" % amt, "Collected +%d G idle revenue." % amt, "店舗の放置売上 +%d G を回収。" % amt))
	save_game()
	emit_signal("state_changed")
	sync_web_debug()
	return amt

func buy_weapon(tier: int) -> bool:
	if tier <= weapon_tier or tier >= WEAPONS.size(): return false
	var cost: int = int(WEAPONS[tier]["cost"])
	if gold < cost:
		add_log(I18n.t("msg_no_gold"))
		return false
	gold -= cost; weapon_tier = tier; AudioSynth.play("coin")
	add_log(_pick("裝備了「%s」！" % str(WEAPONS[tier]["zh-TW"]), "Equipped %s!" % str(WEAPONS[tier]["en"]), "「%s」を装備！" % str(WEAPONS[tier]["ja"])))
	save_game(); emit_signal("state_changed")
	return true

func buy_armor(tier: int) -> bool:
	if tier <= armor_tier or tier >= ARMORS.size(): return false
	var cost: int = int(ARMORS[tier]["cost"])
	if gold < cost:
		add_log(I18n.t("msg_no_gold"))
		return false
	gold -= cost; armor_tier = tier; hp = mini(get_max_hp(), hp + int(ARMORS[tier]["hp"])); AudioSynth.play("coin")
	add_log(_pick("穿上了「%s」！" % str(ARMORS[tier]["zh-TW"]), "Equipped %s!" % str(ARMORS[tier]["en"]), "「%s」を装備！" % str(ARMORS[tier]["ja"])))
	save_game(); emit_signal("state_changed")
	return true

func buy_potion(qty: int = 1) -> bool:
	var cost: int = 35 * qty
	if gold < cost:
		add_log(I18n.t("msg_no_gold"))
		return false
	gold -= cost; potions += qty; AudioSynth.play("heal")
	add_log(_pick("購買了 %d 瓶治療藥水。" % qty, "Bought %d potion(s)." % qty, "回復薬を %d 個購入。" % qty))
	save_game(); emit_signal("state_changed")
	return true

func buy_direct_ingredients(qty: int = 5) -> bool:
	var unit: int = maxi(5, market_ingredient_price - (2 if apostle_id == "deepseek" else 0))
	var cost: int = unit * qty
	if gold < cost:
		add_log(I18n.t("msg_no_gold"))
		return false
	gold -= cost; ingredients += qty; AudioSynth.play("coin")
	add_log(_pick("現購 %d 份食材（-%d G）。" % [qty, cost], "Bought %d stock (-%d G)." % [qty, cost], "食材 %d 個を購入（-%d G）。" % [qty, cost]))
	save_game(); emit_signal("state_changed")
	return true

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
			add_log(I18n.t("msg_no_gold"))
			return false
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
		gold += loot_gold; fame += gain_fame; town_prosperity += 5; mood = clampi(mood + 10, 0, 100)
		if mode == "dungeon": dungeon_floor += 1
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
		"locale": I18n.locale, "has_started": has_started,
		"apostle_id": apostle_id, "town_id": town_id, "job_id": job_id,
		"day": day, "time_slot": time_slot, "mood": mood, "fatigue": fatigue,
		"level": level, "exp": exp, "exp_next": exp_next,
		"gold": gold, "fame": fame, "town_prosperity": town_prosperity,
		"dungeon_floor": dungeon_floor, "story_chapter_done": story_chapter_done,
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
	apostle_id = str(d.get("apostle_id", "gemini"))
	town_id = str(d.get("town_id", "elven"))
	job_id = str(d.get("job_id", "mage"))
	day = int(d.get("day", 1)); time_slot = int(d.get("time_slot", 0))
	mood = int(d.get("mood", 78)); fatigue = int(d.get("fatigue", 10))
	level = int(d.get("level", 1)); exp = int(d.get("exp", 0)); exp_next = int(d.get("exp_next", 100))
	gold = int(d.get("gold", 300)); fame = int(d.get("fame", 20)); town_prosperity = int(d.get("town_prosperity", 30))
	dungeon_floor = int(d.get("dungeon_floor", 1)); story_chapter_done = bool(d.get("story_chapter_done", false))
	base_hp = int(d.get("base_hp", 120)); base_mp = int(d.get("base_mp", 80))
	hp = int(d.get("hp", base_hp)); mp = int(d.get("mp", base_mp))
	base_atk = int(d.get("base_atk", 16)); base_def = int(d.get("base_def", 8))
	base_mag = int(d.get("base_mag", 18)); base_spd = int(d.get("base_spd", 210))
	potions = int(d.get("potions", 3)); weapon_tier = int(d.get("weapon_tier", 0))
	armor_tier = int(d.get("armor_tier", 0)); house_tier = int(d.get("house_tier", 0))
	ingredients = int(d.get("ingredients", 12)); market_ingredient_price = int(d.get("market_ingredient_price", 12))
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
		"screen": active_screen, "locale": I18n.locale,
		"apostle": apostle_id, "town": town_id, "job": job_id,
		"day": day, "timeSlot": time_slot, "mood": mood, "fatigue": fatigue,
		"level": level, "gold": gold, "fame": fame, "prosperity": town_prosperity,
		"shopType": shop_type, "ingredients": ingredients, "pendingRevenue": pending_revenue,
		"partySize": party.size(), "dungeonFloor": dungeon_floor, "houseTier": house_tier
	}
	for k in extra.keys():
		payload[k] = extra[k]
	JavaScriptBridge.eval("window.__CHRONICLE_STATE__ = " + JSON.stringify(payload) + ";")
