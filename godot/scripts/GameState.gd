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

# Progression & Resources
var day: int = 1
var level: int = 1
var exp: int = 0
var exp_next: int = 100
var gold: int = 300
var fame: int = 20
var town_prosperity: int = 30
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
var market_ingredient_price: int = 12

# Shopkeeping & Idle Simulation
var shop_type: String = "" # "" | "cafe" | "bistro" | "bakery"
var shop_recipes: int = 1
var shop_staff: int = 0
var restock_timer: float = 0.0
var restock_pending_qty: int = 0
var idle_accum_sec: float = 0.0
var pending_revenue: int = 0

# Adventurer's Guild
var guild_candidates: Array = []
var party: Array = [] # up to 3 companions

# Chronicle Activity Log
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
		"zh-TW": ["星光手沖拿鐵", "精靈薄荷氣泡飲", "雙子星焦糖布丁", "月光魔導特調", "萬神殿秘藏虹吸咖啡"],
		"en": ["Starlight Latte", "Elven Mint Fizz", "Twin-Star Custard", "Moonlit Arcane Brew", "Pantheon Siphon Reserve"],
		"ja": ["星光ラテ", "エルフミントソーダ", "双子星プリン", "月光魔導ブレンド", "万神殿サイフォン珈琲"]
	},
	"bistro": {
		"zh-TW": ["炭烤獸人香料串", "矮人麥酒燉肉", "海港鮮蝦玉子燒", "龍焰起司鐵板排", "星海帝王海鮮鍋"],
		"en": ["Spiced Harbor Skewers", "Dwarven Ale Stew", "Tidewind Shrimp Omelet", "Dragonflame Steak", "Starlight Feast Pot"],
		"ja": ["香草炭火串焼き", "ドワーフエール煮込み", "港町エビ玉子焼き", "竜炎チーズステーキ", "星海王の海鮮鍋"]
	},
	"bakery": {
		"zh-TW": ["晨露蜂蜜可頌", "古樹核桃黑麥包", "星塵草莓卡士達塔", "黃金奶油布里歐", "聖樹祝福千層派"],
		"en": ["Morning Honey Croissant", "Ancient Walnut Rye", "Stardust Berry Tart", "Golden Brioche", "Sacred Tree Mille-Feuille"],
		"ja": ["朝露ハニークロワッサン", "古樹クルミのライ麦パン", "星屑ベリータルト", "黄金ブリオッシュ", "聖樹のミルフィーユ"]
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
				"中央市場貨車已抵達！補充了 %d 份食材。" % restock_pending_qty,
				"Market wagon arrived! Restocked +%d ingredients." % restock_pending_qty,
				"中央市場の馬車が到着！食材を %d 個補充しました。" % restock_pending_qty
			))
			restock_pending_qty = 0
			AudioSynth.play("coin")
			save_game()
		dirty = true

	if shop_type != "" and ingredients > 0:
		var cycle: float = maxf(2.0, 5.5 - float(shop_staff) * 0.9)
		idle_accum_sec += delta
		while idle_accum_sec >= cycle and ingredients > 0:
			idle_accum_sec -= cycle
			ingredients -= 1
			var earned: int = get_sale_price()
			pending_revenue += earned
			dirty = true

	if dirty:
		emit_signal("state_changed")

func _pick(zh: String, en: String, ja: String) -> String:
	if I18n.locale == "en":
		return en
	if I18n.locale == "ja":
		return ja
	return zh

func start_new_game(p_apostle: String, p_town: String, p_job: String) -> void:
	apostle_id = p_apostle
	town_id = p_town
	job_id = p_job
	has_started = true
	day = 1
	level = 1
	exp = 0
	exp_next = 100
	gold = 320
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

	# Class base stats
	match job_id:
		"mage":
			base_hp = 115; base_mp = 120; base_atk = 13; base_def = 7; base_mag = 24; base_spd = 215
		"swordsman":
			base_hp = 165; base_mp = 70; base_atk = 22; base_def = 14; base_mag = 10; base_spd = 205
		"rogue":
			base_hp = 130; base_mp = 85; base_atk = 20; base_def = 9; base_mag = 14; base_spd = 260

	# Apostle unique starting gifts
	match apostle_id:
		"gemini":
			base_mag += 5; base_spd += 12
		"claude":
			fame += 18; base_def += 4
		"chatgpt":
			gold += 140; base_hp += 20
		"deepseek":
			market_ingredient_price = 8; base_mag += 4
		"grok":
			base_atk += 6; potions += 2

	# Town starting flavor bonuses
	match town_id:
		"elven":
			base_mp += 20; ingredients += 4
		"dwarven":
			base_def += 4; base_atk += 3
		"beastkin":
			gold += 80; town_prosperity += 10

	hp = get_max_hp()
	mp = get_max_mp()
	refresh_guild_candidates(true)
	add_log(get_opening_chronicle_text())
	save_game()
	emit_signal("state_changed")
	sync_web_debug()

func get_opening_chronicle_text() -> String:
	var a_name: String = I18n.t("apostle_" + apostle_id)
	var t_name: String = I18n.t("town_" + town_id)
	return _pick(
		"【使徒降臨】%s 跨越星門降臨於「%s」！在這個奇幻國度，你可以開設店鋪、累積名聲、購置自宅並招募隊友探索暗黑地下城！" % [a_name, t_name],
		"[Apostle Arrival] %s descended upon %s! Build your shop, earn Town Fame, buy a home, and lead Guild allies into the Dark Dungeon!" % [a_name, t_name],
		"【使徒降臨】%s は星門を越えて「%s」へ降り立った！店舗経営・名声獲得・自宅購入、そして暗黒ダンジョン攻略の物語が始まる！" % [a_name, t_name]
	)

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
	var base: int = 16 + shop_recipes * 10 + shop_staff * 4
	if apostle_id == "chatgpt":
		base += 6
	if town_id == "elven" and (shop_type == "cafe" or shop_type == "bakery"):
		base += 6
	elif town_id == "beastkin" and shop_type == "bistro":
		base += 8
	return base + int(fame / 15)

func get_restock_cost() -> int:
	var unit: int = market_ingredient_price
	if apostle_id == "deepseek":
		unit = maxi(5, unit - 2)
	return unit * 6

func get_current_recipe_name() -> String:
	if shop_type == "" or not SHOP_RECIPES_MAP.has(shop_type):
		return "-"
	var arr: Array = SHOP_RECIPES_MAP[shop_type].get(I18n.locale, SHOP_RECIPES_MAP[shop_type]["en"])
	var idx: int = clampi(shop_recipes - 1, 0, arr.size() - 1)
	return str(arr[idx])

func open_shop(s_type: String) -> bool:
	var cost: int = 120
	if gold < cost:
		add_log(I18n.t("msg_no_gold"))
		return false
	gold -= cost
	shop_type = s_type
	shop_recipes = 1
	shop_staff = 1
	town_prosperity += 6
	AudioSynth.play("coin")
	add_log(_pick(
		"恭喜開業！「%s」正式在街角亮燈營業（附 1 名見習店員）！" % I18n.t("shop_" + s_type),
		"Grand Opening! Your %s is now open with 1 apprentice staff!" % I18n.t("shop_" + s_type),
		"開店おめでとう！「%s」が見習いスタッフ1名付きで営業開始！" % I18n.t("shop_" + s_type)
	))
	save_game()
	emit_signal("state_changed")
	sync_web_debug()
	return true

func develop_recipe() -> bool:
	if shop_type == "" or shop_recipes >= 5:
		return false
	var cost: int = 80 + shop_recipes * 65
	if gold < cost:
		add_log(I18n.t("msg_no_gold"))
		return false
	gold -= cost
	shop_recipes += 1
	fame += 6
	town_prosperity += 4
	AudioSynth.play("magic")
	add_log(_pick(
		"新食譜誕生！「%s」大受歡迎，單次營業額提升至 %d G！" % [get_current_recipe_name(), get_sale_price()],
		"New recipe unlocked: %s! Revenue per sale is now %d G!" % [get_current_recipe_name(), get_sale_price()],
		"新レシピ「%s」を考案！1回の売上が %d Gにアップ！" % [get_current_recipe_name(), get_sale_price()]
	))
	save_game()
	emit_signal("state_changed")
	return true

func order_restock() -> bool:
	if restock_timer > 0.0:
		return false
	var cost: int = get_restock_cost()
	if gold < cost:
		add_log(I18n.t("msg_no_gold"))
		return false
	gold -= cost
	restock_pending_qty = 10
	restock_timer = 20.0 if town_id == "beastkin" else 30.0
	AudioSynth.play("click")
	add_log(_pick(
		"已向中央市場訂購 10 份食材（%d G），馬車將於 %d 秒後抵達！" % [cost, int(restock_timer)],
		"Ordered 10 ingredients from Central Market (%d G). Arriving in %ds!" % [cost, int(restock_timer)],
		"中央市場に食材10個を発注（%d G）。%d秒後に到着します！" % [cost, int(restock_timer)]
	))
	save_game()
	emit_signal("state_changed")
	sync_web_debug()
	return true

func hire_staff() -> bool:
	if shop_type == "" or shop_staff >= 4:
		return false
	var cost: int = 110 + shop_staff * 95
	if gold < cost:
		add_log(I18n.t("msg_no_gold"))
		return false
	gold -= cost
	shop_staff += 1
	town_prosperity += 5
	AudioSynth.play("coin")
	add_log(_pick(
		"成功雇用新店員（目前 %d 名）！放置收益節奏大幅提升！" % shop_staff,
		"Hired new shop staff (Total: %d)! Idle earnings accelerated!" % shop_staff,
		"新しいスタッフを雇用（現在 %d 名）！放置売上の回転がアップ！" % shop_staff
	))
	save_game()
	emit_signal("state_changed")
	return true

func collect_revenue() -> int:
	if pending_revenue <= 0:
		return 0
	var amt: int = pending_revenue
	gold += amt
	pending_revenue = 0
	AudioSynth.play("coin")
	add_log(_pick(
		"領取了店鋪放置收益 +%d G！" % amt,
		"Collected +%d G in idle shop revenue!" % amt,
		"店舗の放置売上 +%d G を回収しました！" % amt
	))
	save_game()
	emit_signal("state_changed")
	sync_web_debug()
	return amt

func fast_forward_time(seconds: float = 30.0) -> void:
	var step: float = 1.0
	var rem: float = seconds
	while rem > 0.0:
		var dt: float = minf(step, rem)
		_process(dt)
		rem -= dt
	AudioSynth.play("magic")
	save_game()
	emit_signal("state_changed")
	sync_web_debug()

func buy_weapon(tier: int) -> bool:
	if tier <= weapon_tier or tier >= WEAPONS.size():
		return false
	var cost: int = int(WEAPONS[tier]["cost"])
	if gold < cost:
		add_log(I18n.t("msg_no_gold"))
		return false
	gold -= cost
	weapon_tier = tier
	AudioSynth.play("coin")
	add_log(_pick("裝備了新武器「%s」！" % str(WEAPONS[tier]["zh-TW"]), "Equipped %s!" % str(WEAPONS[tier]["en"]), "新武器「%s」を装備！" % str(WEAPONS[tier]["ja"])))
	save_game()
	emit_signal("state_changed")
	return true

func buy_armor(tier: int) -> bool:
	if tier <= armor_tier or tier >= ARMORS.size():
		return false
	var cost: int = int(ARMORS[tier]["cost"])
	if gold < cost:
		add_log(I18n.t("msg_no_gold"))
		return false
	gold -= cost
	armor_tier = tier
	hp = mini(get_max_hp(), hp + int(ARMORS[tier]["hp"]))
	AudioSynth.play("coin")
	add_log(_pick("穿上了新防具「%s」！" % str(ARMORS[tier]["zh-TW"]), "Equipped %s!" % str(ARMORS[tier]["en"]), "新防具「%s」を装備！" % str(ARMORS[tier]["ja"])))
	save_game()
	emit_signal("state_changed")
	return true

func buy_potion(qty: int = 1) -> bool:
	var cost: int = 35 * qty
	if gold < cost:
		add_log(I18n.t("msg_no_gold"))
		return false
	gold -= cost
	potions += qty
	AudioSynth.play("heal")
	add_log(_pick("購買了 %d 瓶治療藥水。" % qty, "Bought %d HP Potion(s)." % qty, "回復ポーションを %d 個購入。" % qty))
	save_game()
	emit_signal("state_changed")
	return true

func buy_direct_ingredients(qty: int = 5) -> bool:
	var unit: int = maxi(5, market_ingredient_price - (2 if apostle_id == "deepseek" else 0))
	var cost: int = unit * qty
	if gold < cost:
		add_log(I18n.t("msg_no_gold"))
		return false
	gold -= cost
	ingredients += qty
	AudioSynth.play("coin")
	add_log(_pick("於中央市場現購 %d 份食材（-%d G）。" % [qty, cost], "Bought %d ingredients at Central Market (-%d G)." % [qty, cost], "中央市場で食材 %d 個を即時購入（-%d G）。" % [qty, cost]))
	save_game()
	emit_signal("state_changed")
	return true

func upgrade_house() -> bool:
	if house_tier >= HOUSES.size() - 1:
		return false
	var next_t: int = house_tier + 1
	var cost: int = int(HOUSES[next_t]["cost"])
	if gold < cost:
		add_log(I18n.t("msg_no_gold"))
		return false
	gold -= cost
	house_tier = next_t
	fame += 15
	town_prosperity += 10
	hp = get_max_hp()
	mp = get_max_mp()
	AudioSynth.play("victory")
	add_log(_pick(
		"成功購入自宅「%s」！全屬性與最大生命大幅提升！" % str(HOUSES[house_tier]["zh-TW"]),
		"Purchased %s! Max HP, MP & core stats permanently boosted!" % str(HOUSES[house_tier]["en"]),
		"マイホーム「%s」を購入！全ステータスが永久強化されました！" % str(HOUSES[house_tier]["ja"])
	))
	save_game()
	emit_signal("state_changed")
	return true

func rest_at_home() -> void:
	day += 1
	hp = get_max_hp()
	mp = get_max_mp()
	market_ingredient_price = randi_range(8, 16)
	refresh_guild_candidates(true)
	AudioSynth.play("heal")
	add_log(_pick(
		"在「%s」安穩睡了一覺，迎來第 %d 天！HP/MP 全滿，中央市場行情刷新（%d G/份）。" % [str(HOUSES[house_tier]["zh-TW"]), day, market_ingredient_price],
		"Rested at %s. Welcome to Day %d! Full HP/MP; Central Market rate is now %d G." % [str(HOUSES[house_tier]["en"]), day, market_ingredient_price],
		"「%s」で休息し %d日目へ！HP/MP全回復、中央市場相場は %d G に更新。" % [str(HOUSES[house_tier]["ja"]), day, market_ingredient_price]
	))
	save_game()
	emit_signal("state_changed")
	sync_web_debug()

func trigger_apostle_story() -> void:
	if story_chapter_done:
		return
	story_chapter_done = true
	gold += 100
	fame += 20
	town_prosperity += 10
	AudioSynth.play("victory")
	var story_text: String = ""
	if town_id == "elven":
		story_text = _pick(
			"【專屬支線·古樹星語】%s 與精靈長老共鳴星界法陣，喚醒了失落的花蜜泉源！獲得 +100 G、+20 名聲、+10 城鎮繁榮度！" % I18n.t("apostle_" + apostle_id),
			"[Apostle Branch: Starlight Grove] %s harmonized with the Elven Elders, reviving the Nectar Spring! +100 G, +20 Fame, +10 Prosperity!" % I18n.t("apostle_" + apostle_id),
			"【使徒イベント・古樹の星語】%s はエルフ長老と共鳴し、失われた星蜜の泉を蘇らせた！+100 G、名声+20、繁栄+10！" % I18n.t("apostle_" + apostle_id)
		)
	elif town_id == "dwarven":
		story_text = _pick(
			"【專屬支線·秘銀爐心】%s 以星界算力優化矮人高爐溫控，贏得鍛造大師喝采！獲得 +100 G、+20 名聲、+10 城鎮繁榮度！" % I18n.t("apostle_" + apostle_id),
			"[Apostle Branch: Mithril Hearth] %s calibrated the Dwarven Great Forge to perfection! +100 G, +20 Fame, +10 Prosperity!" % I18n.t("apostle_" + apostle_id),
			"【使徒イベント・ミスリル炉心】%s がドワーフ大溶鉱炉を最適化し巨匠の称賛を獲得！+100 G、名声+20、繁栄+10！" % I18n.t("apostle_" + apostle_id)
		)
	else:
		story_text = _pick(
			"【專屬支線·潮汐商路】%s 為獸人商隊預測風暴航線，讓百船滿載而歸！獲得 +100 G、+20 名聲、+10 城鎮繁榮度！" % I18n.t("apostle_" + apostle_id),
			"[Apostle Branch: Tidewind Convoy] %s charted a safe trade route for the Beastkin fleet! +100 G, +20 Fame, +10 Prosperity!" % I18n.t("apostle_" + apostle_id),
			"【使徒イベント・潮風の交易路】%s が獣人商船団の嵐を回避させ大豊作に！+100 G、名声+20、繁栄+10！" % I18n.t("apostle_" + apostle_id)
		)
	add_log(story_text)
	save_game()
	emit_signal("state_changed")

func do_lost_child_event() -> void:
	gold += 45
	fame += 12
	town_prosperity += 4
	AudioSynth.play("coin")
	add_log(_pick(
		"【街頭善行】在市集順利幫著急的母親找回走失的孩子！獲贈謝禮 +45 G、+12 名聲、+4 繁榮度。",
		"[Street Event] Found a lost child in the bazaar! Reward: +45 G, +12 Fame, +4 Prosperity.",
		"【街の善行】市場で迷子の子供を無事保護！お礼に +45 G、名声+12、繁栄+4。"
	))
	save_game()
	emit_signal("state_changed")

func do_civic_aid_event() -> void:
	gold += 30
	fame += 10
	town_prosperity += 8
	AudioSynth.play("click")
	add_log(_pick(
		"【城鎮協力】協助巡守隊整頓街燈與結界，城鎮繁榮度大幅提升（+30 G、+10 名聲、+8 繁榮度）！",
		"[Civic Aid] Assisted the Town Watch with lantern wards! +30 G, +10 Fame, +8 Prosperity!",
		"【街の協力】見回り隊の結界整備を手伝った！+30 G、名声+10、繁栄+8！"
	))
	save_game()
	emit_signal("state_changed")

func do_thievery_event() -> bool:
	var loot: int = randi_range(95, 145)
	gold += loot
	fame = maxi(-100, fame - 18)
	var caught: bool = (fame < 15) or (randf() < 0.55)
	if caught:
		AudioSynth.play("hit")
		add_log(_pick(
			"【暗巷行竊】摸走了 +%d G 黑錢（名聲 -18），但被城鎮守衛隊長當場逮個正著！切入 2.5D 街頭決鬥！" % loot,
			"[Dark Alley Theft] Stole +%d G (-18 Fame), but the Town Guard Captain caught you! Entering 2.5D Street Duel!" % loot,
			"【裏路地のスリ】闇金 +%d G を奪った（名声-18）が、衛兵隊長に見つかった！2.5D 街頭決闘へ突入！" % loot
		))
		save_game()
		emit_signal("state_changed")
		emit_signal("battle_requested", "duel", I18n.t("battle_duel_title"))
		return true
	AudioSynth.play("coin")
	add_log(_pick(
		"【暗巷行竊】悄無聲息地撈了一筆黑錢 +%d G（名聲 -18），暫時沒人發現……" % loot,
		"[Dark Alley Theft] Pocketed +%d G black gold (-18 Fame) and slipped into the shadows..." % loot,
		"【裏路地のスリ】誰にも気づかれず闇金 +%d G を手に入れた（名声-18）……" % loot
	))
	save_game()
	emit_signal("state_changed")
	return false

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
	var names_pool: Array = [
		{"zh-TW": "翠羽遊俠·莉亞", "en": "Lia the Sylvan Ranger", "ja": "翠羽のレンジャー・リア", "role": "ranger", "col": Color(0.32, 0.90, 0.56)},
		{"zh-TW": "鐵壁重盾·巴林", "en": "Balin the Iron Shield", "ja": "鉄壁の重盾・バリン", "role": "tank", "col": Color(0.95, 0.72, 0.30)},
		{"zh-TW": "焰尾狂戰·凱爾", "en": "Kael the Flame Fang", "ja": "焔尾の狂戦士・カエル", "role": "fighter", "col": Color(0.96, 0.36, 0.36)},
		{"zh-TW": "星紗術師·米拉", "en": "Mira the Starweaver", "ja": "星紗の術師・ミラ", "role": "mage", "col": Color(0.45, 0.76, 1.0)},
		{"zh-TW": "夜影雙刃·諾克斯", "en": "Nox the Nightblade", "ja": "夜影の双刃・ノクス", "role": "assassin", "col": Color(0.76, 0.45, 0.98)},
		{"zh-TW": "聖輝牧師·艾蓮", "en": "Elen the Dawn Cleric", "ja": "聖輝の司祭・エレン", "role": "cleric", "col": Color(1.0, 0.88, 0.55)}
	]
	names_pool.shuffle()
	for i in range(4):
		var tpl: Dictionary = names_pool[i]
		var lv: int = power_tier + randi_range(0, 2)
		var rank_str: String = "S" if lv >= 6 else ("A" if lv >= 4 else ("B" if lv >= 2 else "C"))
		var cand: Dictionary = {
			"id": "comp_%d_%d" % [Time.get_ticks_msec(), i],
			"zh-TW": tpl["zh-TW"],
			"en": tpl["en"],
			"ja": tpl["ja"],
			"role": tpl["role"],
			"rank": rank_str,
			"level": lv,
			"max_hp": 85 + lv * 22,
			"atk": 11 + lv * 4,
			"cost": 45 + lv * 20,
			"color_hex": (tpl["col"] as Color).to_html(false)
		}
		guild_candidates.append(cand)
	emit_signal("state_changed")
	return true

func recruit_candidate(idx: int) -> bool:
	if idx < 0 or idx >= guild_candidates.size() or party.size() >= 3:
		return false
	var c: Dictionary = guild_candidates[idx]
	var cost: int = int(c["cost"])
	if gold < cost:
		add_log(I18n.t("msg_no_gold"))
		return false
	gold -= cost
	party.append(c)
	guild_candidates.remove_at(idx)
	AudioSynth.play("coin")
	add_log(_pick(
		"成功招募 %s 級冒險者「%s」加入出擊隊伍！" % [str(c["rank"]), str(c["zh-TW"])],
		"Recruited Rank %s ally %s into your party!" % [str(c["rank"]), str(c["en"])],
		"ランク%s 冒険者「%s」をパーティに迎えました！" % [str(c["rank"]), str(c["ja"])]
	))
	save_game()
	emit_signal("state_changed")
	sync_web_debug()
	return true

func dismiss_party_member(idx: int) -> void:
	if idx < 0 or idx >= party.size():
		return
	party.remove_at(idx)
	AudioSynth.play("click")
	save_game()
	emit_signal("state_changed")
	sync_web_debug()

func apply_battle_result(won: bool, mode: String, loot_gold: int, gain_exp: int, gain_fame: int, remaining_hp: int, remaining_mp: int) -> void:
	hp = clampi(remaining_hp, 20, get_max_hp())
	mp = clampi(remaining_mp, 15, get_max_mp())
	if won:
		gold += loot_gold
		exp += gain_exp
		fame += gain_fame
		town_prosperity += 4
		if mode == "dungeon":
			dungeon_floor += 1
		while exp >= exp_next:
			exp -= exp_next
			level += 1
			exp_next = int(float(exp_next) * 1.35)
			hp = get_max_hp()
			mp = get_max_mp()
			add_log(_pick("等級提升！目前 Lv.%d，HP/MP 全滿！" % level, "LEVEL UP! Now Lv.%d with full HP/MP!" % level, "レベルアップ！Lv.%d になりHP/MP全回復！" % level))
		add_log(I18n.tf("battle_victory", [loot_gold, gain_exp, gain_fame]))
	else:
		hp = maxi(25, int(get_max_hp() * 0.4))
		add_log(I18n.t("battle_defeat"))
	save_game()
	emit_signal("state_changed")
	sync_web_debug()

func add_log(msg: String) -> void:
	recent_logs.push_front(msg)
	if recent_logs.size() > 12:
		recent_logs.resize(12)
	emit_signal("log_added", msg)

func has_save_file() -> bool:
	return FileAccess.file_exists(SAVE_PATH)

func save_game() -> void:
	var data: Dictionary = {
		"locale": I18n.locale,
		"has_started": has_started,
		"apostle_id": apostle_id,
		"town_id": town_id,
		"job_id": job_id,
		"day": day,
		"level": level,
		"exp": exp,
		"exp_next": exp_next,
		"gold": gold,
		"fame": fame,
		"town_prosperity": town_prosperity,
		"dungeon_floor": dungeon_floor,
		"story_chapter_done": story_chapter_done,
		"base_hp": base_hp,
		"base_mp": base_mp,
		"hp": hp,
		"mp": mp,
		"base_atk": base_atk,
		"base_def": base_def,
		"base_mag": base_mag,
		"base_spd": base_spd,
		"potions": potions,
		"weapon_tier": weapon_tier,
		"armor_tier": armor_tier,
		"house_tier": house_tier,
		"ingredients": ingredients,
		"market_ingredient_price": market_ingredient_price,
		"shop_type": shop_type,
		"shop_recipes": shop_recipes,
		"shop_staff": shop_staff,
		"restock_timer": restock_timer,
		"restock_pending_qty": restock_pending_qty,
		"pending_revenue": pending_revenue,
		"party": party,
		"guild_candidates": guild_candidates,
		"recent_logs": recent_logs
	}
	var f: FileAccess = FileAccess.open(SAVE_PATH, FileAccess.WRITE)
	if f:
		f.store_string(JSON.stringify(data))
		f.close()

func load_game() -> bool:
	if not FileAccess.file_exists(SAVE_PATH):
		return false
	var f: FileAccess = FileAccess.open(SAVE_PATH, FileAccess.READ)
	if not f:
		return false
	var txt: String = f.get_as_text()
	f.close()
	var parsed: Variant = JSON.parse_string(txt)
	if typeof(parsed) != TYPE_DICTIONARY:
		return false
	var d: Dictionary = parsed
	I18n.set_locale(str(d.get("locale", "zh-TW")))
	has_started = bool(d.get("has_started", false))
	apostle_id = str(d.get("apostle_id", "gemini"))
	town_id = str(d.get("town_id", "elven"))
	job_id = str(d.get("job_id", "mage"))
	day = int(d.get("day", 1))
	level = int(d.get("level", 1))
	exp = int(d.get("exp", 0))
	exp_next = int(d.get("exp_next", 100))
	gold = int(d.get("gold", 300))
	fame = int(d.get("fame", 20))
	town_prosperity = int(d.get("town_prosperity", 30))
	dungeon_floor = int(d.get("dungeon_floor", 1))
	story_chapter_done = bool(d.get("story_chapter_done", false))
	base_hp = int(d.get("base_hp", 120))
	base_mp = int(d.get("base_mp", 80))
	hp = int(d.get("hp", base_hp))
	mp = int(d.get("mp", base_mp))
	base_atk = int(d.get("base_atk", 16))
	base_def = int(d.get("base_def", 8))
	base_mag = int(d.get("base_mag", 18))
	base_spd = int(d.get("base_spd", 210))
	potions = int(d.get("potions", 3))
	weapon_tier = int(d.get("weapon_tier", 0))
	armor_tier = int(d.get("armor_tier", 0))
	house_tier = int(d.get("house_tier", 0))
	ingredients = int(d.get("ingredients", 12))
	market_ingredient_price = int(d.get("market_ingredient_price", 12))
	shop_type = str(d.get("shop_type", ""))
	shop_recipes = int(d.get("shop_recipes", 1))
	shop_staff = int(d.get("shop_staff", 0))
	restock_timer = float(d.get("restock_timer", 0.0))
	restock_pending_qty = int(d.get("restock_pending_qty", 0))
	pending_revenue = int(d.get("pending_revenue", 0))
	party = d.get("party", []) as Array
	guild_candidates = d.get("guild_candidates", []) as Array
	if guild_candidates.is_empty():
		refresh_guild_candidates(true)
	recent_logs.clear()
	for entry in (d.get("recent_logs", []) as Array):
		recent_logs.append(str(entry))
	emit_signal("state_changed")
	sync_web_debug()
	return true

func sync_web_debug(extra: Dictionary = {}) -> void:
	if not OS.has_feature("web"):
		return
	var payload: Dictionary = {
		"screen": active_screen,
		"locale": I18n.locale,
		"apostle": apostle_id,
		"town": town_id,
		"job": job_id,
		"day": day,
		"level": level,
		"gold": gold,
		"fame": fame,
		"prosperity": town_prosperity,
		"shopType": shop_type,
		"ingredients": ingredients,
		"pendingRevenue": pending_revenue,
		"partySize": party.size(),
		"dungeonFloor": dungeon_floor,
		"houseTier": house_tier
	}
	for k in extra.keys():
		payload[k] = extra[k]
	var js_code: String = "window.__CHRONICLE_STATE__ = " + JSON.stringify(payload) + ";"
	JavaScriptBridge.eval(js_code)
