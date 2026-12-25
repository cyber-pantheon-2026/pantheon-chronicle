extends Node

signal locale_changed(new_locale: String)

var locale: String = "zh-TW"

const STRINGS: Dictionary = {
	"game_title": {
		"zh-TW": "星界編年史 · Pantheon Chronicle",
		"en": "Pantheon Chronicle",
		"ja": "星界クロニクル · Pantheon Chronicle"
	},
	"game_subtitle": {
		"zh-TW": "異世界使徒養成經營 × 2.5D 暗黑地下城 RPG",
		"en": "Isekai Apostle Raising Sim & 2.5D Dark Dungeon RPG",
		"ja": "異世界使徒育成経営 × 2.5D ダークダンジョンRPG"
	},
	"btn_continue": {"zh-TW": "繼續上次冒險", "en": "Continue Chronicle", "ja": "前回の冒険を続ける"},
	"btn_new_game": {"zh-TW": "開啟全新編年史", "en": "Start New Chronicle", "ja": "新しい物語を始める"},
	"btn_begin_journey": {"zh-TW": "降臨異世界 · 啟程！", "en": "Descend as Apostle!", "ja": "異世界へ降臨する！"},
	"step_apostle": {"zh-TW": "1. 選擇降臨之 AI 使徒", "en": "1. Choose AI Apostle", "ja": "1. 降臨するAI使徒を選択"},
	"step_town": {"zh-TW": "2. 選擇起始奇幻城鎮", "en": "2. Choose Starting Fantasy Town", "ja": "2. 始まりのファンタジー都市を選択"},
	"step_job": {"zh-TW": "3. 選擇冒險職業", "en": "3. Choose Starting Class", "ja": "3. 冒険ジョブを選択"},
	"apostle_gemini": {"zh-TW": "哈基米 · Gemini", "en": "Gemini", "ja": "ハジミ · Gemini"},
	"apostle_claude": {"zh-TW": "小克 · Claude", "en": "Claude", "ja": "クロード · Claude"},
	"apostle_chatgpt": {"zh-TW": "龍娘 · ChatGPT", "en": "ChatGPT", "ja": "龍娘 · ChatGPT"},
	"apostle_deepseek": {"zh-TW": "小鯨魚 · DeepSeek", "en": "DeepSeek", "ja": "ディープシーク · DeepSeek"},
	"apostle_grok": {"zh-TW": "格洛克 · Grok", "en": "Grok", "ja": "グロック · Grok"},
	"apostle_bio_gemini": {
		"zh-TW": "星冠雙子使徒｜魔力與速度出眾，擅長以雙星靈感研發奇幻新食譜。",
		"en": "Star-Crown Apostle | High magic & speed, gifted at inventing starlight recipes.",
		"ja": "星冠の双子使徒｜魔力と機動力に優れ、閃きで新レシピを生み出す。"
	},
	"apostle_bio_claude": {
		"zh-TW": "紅陶聖典使徒｜防禦與秩序感極高，在城鎮商會中極受信任、初始名聲較高。",
		"en": "Terracotta Codex Apostle | High poise & trust, starts with extra Town Fame.",
		"ja": "紅陶聖典の使徒｜高い秩序と信頼を誇り、初期名声にボーナスを持つ。"
	},
	"apostle_bio_chatgpt": {
		"zh-TW": "白龍翼使徒｜體力與親和力滿點，店鋪口碑收益與初始資金皆優於常人。",
		"en": "White Dragon Apostle | High vitality & charisma, starts with bonus Gold.",
		"ja": "白龍翼の使徒｜体力と人望が抜群で、初期資金と店舗人気に優れる。"
	},
	"apostle_bio_deepseek": {
		"zh-TW": "深海演算使徒｜精算市場波動的冷靜策略家，進貨成本天然優惠。",
		"en": "Abyssal Strategist | Reads market swings sharply for lower restock costs.",
		"ja": "深海演算の使徒｜市場相場を見抜く冷静な頭脳で仕入れコストを抑える。"
	},
	"apostle_bio_grok": {
		"zh-TW": "黑蕾絲叛逆使徒｜暴擊與攻擊力頂尖，無論地下城斬殺或暗巷奪寶皆如魚得水。",
		"en": "Gothic Rebel Apostle | Peak attack & crit, thrives in dungeons and street duels.",
		"ja": "黒レースの反逆使徒｜攻撃力と機転が最強クラス、決闘も迷宮も得意。"
	},
	"town_elven": {"zh-TW": "翠星精靈森林城", "en": "Sylvan Elven Spire", "ja": "翠星エルフ森都"},
	"town_dwarven": {"zh-TW": "熔爐矮人鍛造堡", "en": "Ironhearth Dwarven Hold", "ja": "溶炉ドワーフ鍛冶砦"},
	"town_beastkin": {"zh-TW": "潮風獸人商貿港", "en": "Tidewind Beastkin Port", "ja": "潮風獣人商貿易港"},
	"town_desc_elven": {
		"zh-TW": "精靈古樹環繞的魔導聖都｜魔力藥草豐富、咖啡與烘焙文化盛行。",
		"en": "Ancient tree-spire sanctuary | Rich arcane herbs, cafe & pastry culture.",
		"ja": "古樹に抱かれた魔導都市｜薬草が豊富でカフェやベーカリーが人気。"
	},
	"town_desc_dwarven": {
		"zh-TW": "火山礦脈下的鐵血巨堡｜武器防具鍛造精良、冒險者體格強悍。",
		"en": "Volcanic forge citadel | Masterwork weapons & tough guild mercenaries.",
		"ja": "火山鉱脈の鉄血要塞｜武具の質が高く屈強な冒険者が集う。"
	},
	"town_desc_beastkin": {
		"zh-TW": "百族帆船雲集的繁榮海港｜中央市場貨物流通極快、街頭熱鬧且事件頻發。",
		"en": "Bustling multi-race harbor | Fast market trade, lively bistros & street events.",
		"ja": "多民族の帆船が集う繁栄港｜市場の流通が速く、屋台や街イベントが活発。"
	},
	"job_mage": {"zh-TW": "星界法師", "en": "Astral Mage", "ja": "星界メイジ"},
	"job_swordsman": {"zh-TW": "聖殿劍士", "en": "Vanguard Swordsman", "ja": "聖殿ソードマン"},
	"job_rogue": {"zh-TW": "暗影盜賊", "en": "Shadow Rogue", "ja": "シャドウローグ"},
	"job_desc_mage": {
		"zh-TW": "遠程星彈連射｜技能：星爆衝擊波、極光隕石雨",
		"en": "Ranged arcane bolts | Skills: Starburst Nova, Aurora Meteor",
		"ja": "遠距離星弾連射｜スキル：スターバースト、オーロラメテオ"
	},
	"job_desc_swordsman": {
		"zh-TW": "高血量寬幅劍氣斬｜技能：旋風斬、聖盾護體",
		"en": "High HP sweeping slash | Skills: Whirlwind Cleave, Aegis Guard",
		"ja": "高HP広範囲剣気斬｜スキル：旋風斬、イージスガード"
	},
	"job_desc_rogue": {
		"zh-TW": "高速雙刃突襲｜技能：暗影瞬步斬、劇毒飛刃陣",
		"en": "Rapid twin-blade dash | Skills: Shadow Blink Slash, Fan of Knives",
		"ja": "高速双刃アサルト｜スキル：シャドウブリンク、毒刃の嵐"
	},
	"tab_street": {"zh-TW": "城鎮街道與事件", "en": "Town & Events", "ja": "街並み・イベント"},
	"tab_shop": {"zh-TW": "我的店鋪經營", "en": "My Shop", "ja": "マイ店舗経営"},
	"tab_market": {"zh-TW": "商街與中央市場", "en": "Market & Gear", "ja": "商店街・中央市場"},
	"tab_home": {"zh-TW": "自宅購屋與休息", "en": "Real Estate & Home", "ja": "マイホーム・休息"},
	"tab_guild": {"zh-TW": "冒險者公會與出擊", "en": "Guild & Dungeon", "ja": "冒険者ギルド・迷宮"},
	"lbl_gold": {"zh-TW": "金幣", "en": "Gold", "ja": "ゴールド"},
	"lbl_fame": {"zh-TW": "名聲", "en": "Fame", "ja": "名声"},
	"lbl_prosperity": {"zh-TW": "繁榮度", "en": "Prosperity", "ja": "繁栄度"},
	"lbl_day": {"zh-TW": "第 %d 天", "en": "Day %d", "ja": "%d日目"},
	"lbl_hp": {"zh-TW": "生命", "en": "HP", "ja": "HP"},
	"lbl_mp": {"zh-TW": "魔力", "en": "MP", "ja": "MP"},
	"lbl_atk": {"zh-TW": "攻擊", "en": "ATK", "ja": "攻撃"},
	"lbl_def": {"zh-TW": "防禦", "en": "DEF", "ja": "防御"},
	"lbl_mag": {"zh-TW": "魔攻", "en": "MAG", "ja": "魔攻"},
	"lbl_spd": {"zh-TW": "速度", "en": "SPD", "ja": "速度"},
	"lbl_potions": {"zh-TW": "治療藥水", "en": "Potions", "ja": "回復ポーション"},
	"lbl_ingredients": {"zh-TW": "食材庫存", "en": "Ingredients", "ja": "食材在庫"},
	"lbl_weapon": {"zh-TW": "裝備武器", "en": "Weapon", "ja": "装備武器"},
	"lbl_armor": {"zh-TW": "裝備防具", "en": "Armor", "ja": "装備防具"},
	"lbl_house": {"zh-TW": "自宅等級", "en": "Residence", "ja": "自宅ランク"},
	"btn_save": {"zh-TW": "存檔", "en": "Save", "ja": "セーブ"},
	"btn_title": {"zh-TW": "回標題", "en": "Title", "ja": "タイトル"},
	"btn_story_event": {"zh-TW": "觸發使徒專屬劇情事件", "en": "Play Apostle Story Event", "ja": "使徒専用ストーリーを見る"},
	"story_done": {"zh-TW": "本章使徒劇情已完成", "en": "Apostle Chapter Complete", "ja": "使徒ストーリー完了済"},
	"shop_choose_title": {"zh-TW": "選擇要創業開設的店鋪類型", "en": "Choose Your Shop Business", "ja": "開業する店舗タイプを選択"},
	"shop_cafe": {"zh-TW": "星光咖啡店", "en": "Starlight Cafe", "ja": "星光カフェ"},
	"shop_bistro": {"zh-TW": "異界小吃店", "en": "Street Bistro", "ja": "異世界屋台食堂"},
	"shop_bakery": {"zh-TW": "精靈麵包店", "en": "Artisan Bakery", "ja": "精霊ベーカリー"},
	"shop_open_btn": {"zh-TW": "支付 %d G 開業", "en": "Open Shop (%d G)", "ja": "%d Gで開業する"},
	"shop_develop": {"zh-TW": "研發新食譜 (%d G)", "en": "Develop Recipe (%d G)", "ja": "新レシピ開発 (%d G)"},
	"shop_restock": {"zh-TW": "向中央市場進貨 (%d G)", "en": "Order Market Restock (%d G)", "ja": "中央市場から仕入れ (%d G)"},
	"shop_hire": {"zh-TW": "雇用店員 (%d G)", "en": "Hire Staff (%d G)", "ja": "スタッフ雇用 (%d G)"},
	"shop_collect": {"zh-TW": "領取放置營業收益 (+%d G)", "en": "Collect Idle Revenue (+%d G)", "ja": "放置売上を回収 (+%d G)"},
	"shop_fast_forward": {"zh-TW": "時間加速 +30秒（測試快捷）", "en": "Fast-Forward +30s", "ja": "時間加速 +30秒"},
	"shop_restock_wait": {"zh-TW": "馬車進貨運送中：剩餘 %d 秒", "en": "Supply wagon arriving in %ds", "ja": "仕入れ馬車が到着まで残り %d秒"},
	"shop_restock_ready": {"zh-TW": "貨車已待命，可隨時進貨", "en": "Supply wagon ready for orders", "ja": "仕入れ馬車はいつでも発注可能"},
	"evt_lost_child": {"zh-TW": "幫忙尋找走失的小孩（+名聲、+金幣）", "en": "Help Find a Lost Child (+Fame, +Gold)", "ja": "迷子の子供を探す（+名声・+G）"},
	"evt_civic_aid": {"zh-TW": "協助城鎮巡邏與修繕（+名聲、+繁榮度）", "en": "Assist Town Watch (+Fame, +Prosperity)", "ja": "街の見回りを手伝う（+名声・+繁栄）"},
	"evt_steal": {"zh-TW": "暗巷行竊賺黑錢（+大筆黑錢、-名聲、可能遭守衛決鬥！）", "en": "Pickpocket in Dark Alley (+Black Gold, -Fame, Duel Risk!)", "ja": "裏路地でスリを働く（+闇金・-名声・衛兵決闘リスク！）"},
	"evt_duel": {"zh-TW": "向城鎮強敵下戰帖（切入 2.5D 街頭決鬥！）", "en": "Challenge Town Rival (2.5D Street Duel!)", "ja": "街の強敵に決闘を挑む（2.5D 街頭決闘！）"},
	"house_rest": {"zh-TW": "在自宅休息（回復全滿 HP/MP，推進一天）", "en": "Rest at Home (Full HP/MP, Advance Day)", "ja": "自宅で休む（HP/MP全回復・1日経過）"},
	"house_upgrade": {"zh-TW": "購買升級房產（%d G）", "en": "Buy / Upgrade House (%d G)", "ja": "マイホーム購入・改装（%d G）"},
	"house_max": {"zh-TW": "已擁有最高級星界豪宅！", "en": "Max Tier Astral Villa Owned!", "ja": "最高ランクの星界邸宅を所有済！"},
	"guild_refresh": {"zh-TW": "重新招募候選冒險者（%d G）", "en": "Refresh Guild Recruits (%d G)", "ja": "ギルド候補を再募集（%d G）"},
	"guild_recruit": {"zh-TW": "招募入隊 (%d G)", "en": "Recruit (%d G)", "ja": "仲間にする (%d G)"},
	"guild_dismiss": {"zh-TW": "離隊", "en": "Dismiss", "ja": "外す"},
	"guild_enter_dungeon": {"zh-TW": "率領隊伍進入 2.5D 暗黑地下城（第 %d 層）", "en": "Enter 2.5D Dark Dungeon (Floor %d)", "ja": "2.5D 暗黒ダンジョンへ出撃（第%d層）"},
	"guild_party_title": {"zh-TW": "當前出擊隊伍（%d / 3 名同行隊友）", "en": "Active Party (%d / 3 Companions)", "ja": "現在の出撃パーティ（仲間 %d / 3）"},
	"market_weapons": {"zh-TW": "武器鍛造鋪", "en": "Weapon Smithy", "ja": "武器屋"},
	"market_armors": {"zh-TW": "防具裁縫鋪", "en": "Armor Outfitter", "ja": "防具屋"},
	"market_potions": {"zh-TW": "鍊金藥水鋪", "en": "Alchemist Potions", "ja": "ポーション屋"},
	"market_central": {"zh-TW": "中央原物料市場", "en": "Central Ingredients Market", "ja": "中央原材料市場"},
	"btn_buy": {"zh-TW": "購買 (%d G)", "en": "Buy (%d G)", "ja": "購入 (%d G)"},
	"btn_owned": {"zh-TW": "已裝備", "en": "Equipped", "ja": "装備中"},
	"battle_dungeon_title": {"zh-TW": "暗黑地下城 · 第 %d 層", "en": "Dark Dungeon · Floor %d", "ja": "暗黒ダンジョン · 第%d層"},
	"battle_duel_title": {"zh-TW": "城鎮決鬥 · 守衛與宿敵討伐", "en": "Town Duel · Guard & Rival Clash", "ja": "街頭決闘 · 衛兵と好敵手"},
	"battle_controls": {
		"zh-TW": "WASD / 方向鍵移動 · 空白鍵/點擊普攻 · Q 技能一 · E 奧義 · R 喝藥水",
		"en": "WASD Move · Space/Click Attack · Q Skill 1 · E Ultimate · R Potion",
		"ja": "WASD移動 · Space/クリック攻撃 · Qスキル1 · E奥義 · R薬水"
	},
	"battle_btn_atk": {"zh-TW": "普攻 [Space]", "en": "Attack [Space]", "ja": "攻撃 [Space]"},
	"battle_btn_s1": {"zh-TW": "技能一 [Q]", "en": "Skill 1 [Q]", "ja": "スキル1 [Q]"},
	"battle_btn_s2": {"zh-TW": "奧義 [E]", "en": "Ultimate [E]", "ja": "奥義 [E]"},
	"battle_btn_pot": {"zh-TW": "藥水 [R] (%d)", "en": "Potion [R] (%d)", "ja": "薬水 [R] (%d)"},
	"battle_btn_retreat": {"zh-TW": "撤退回城", "en": "Retreat", "ja": "街へ撤退"},
	"battle_victory": {"zh-TW": "勝利凱旋！獲得 %d 金幣、%d 經驗、+%d 名聲", "en": "Victory! Gained %d Gold, %d EXP, +%d Fame", "ja": "勝利！%d G、経験値 %d、名声 +%d を獲得"},
	"battle_defeat": {"zh-TW": "力竭倒下……被公會救回城鎮休息。", "en": "Defeated... Rescued back to town by the Guild.", "ja": "力尽きた……ギルドに救助され街へ戻った。"},
	"battle_return_btn": {"zh-TW": "帶戰利品返回城鎮", "en": "Return to Town with Loot", "ja": "戦利品を持って街へ戻る"},
	"msg_saved": {"zh-TW": "進度已自動儲存至本機！", "en": "Chronicle saved locally!", "ja": "冒険の記録をセーブしました！"},
	"msg_no_gold": {"zh-TW": "金幣不足！", "en": "Not enough Gold!", "ja": "ゴールドが足りません！"}
}

func set_locale(loc: String) -> void:
	if loc != "zh-TW" and loc != "en" and loc != "ja":
		return
	if locale == loc:
		return
	locale = loc
	emit_signal("locale_changed", locale)

func t(key: String) -> String:
	if STRINGS.has(key):
		var entry: Dictionary = STRINGS[key]
		if entry.has(locale):
			return str(entry[locale])
		if entry.has("en"):
			return str(entry["en"])
	return key

func tf(key: String, args: Array) -> String:
	return t(key) % args
