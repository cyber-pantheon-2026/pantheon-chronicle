extends Node

signal locale_changed(new_locale: String)

var locale: String = "zh-TW"

const STRINGS: Dictionary = {
	"game_title": {"zh-TW": "星界編年史", "en": "Pantheon Chronicle", "ja": "星界クロニクル"},
	"game_subtitle": {"zh-TW": "奇幻使徒養成經營 × 2.5D 暗黑地下城 RPG", "en": "Fantasy Apostle Raising Sim & 2.5D Dungeon RPG", "ja": "ファンタジー使徒育成経営 × 2.5D 迷宮RPG"},
	"btn_continue": {"zh-TW": "繼續上次紀錄", "en": "Continue Save", "ja": "前回の続きから"},
	"btn_begin_journey": {"zh-TW": "啟程降臨異世界", "en": "Begin Chronicle", "ja": "異世界へ旅立つ"},
	"step_apostle": {"zh-TW": "一、選擇降臨使徒", "en": "1. Choose AI Apostle", "ja": "一、降臨する使徒を選ぶ"},
	"step_town": {"zh-TW": "二、選擇起始城鎮", "en": "2. Choose Starting Town", "ja": "二、始まりの街を選ぶ"},
	"step_job": {"zh-TW": "三、選擇冒險職業", "en": "3. Choose Class", "ja": "三、冒険職を選ぶ"},
	"apostle_gemini": {"zh-TW": "哈基米 · Gemini", "en": "Gemini", "ja": "ハジミ · Gemini"},
	"apostle_claude": {"zh-TW": "小克 · Claude", "en": "Claude", "ja": "クロード · Claude"},
	"apostle_chatgpt": {"zh-TW": "龍娘 · ChatGPT", "en": "ChatGPT", "ja": "龍娘 · ChatGPT"},
	"apostle_deepseek": {"zh-TW": "小鯨魚 · DeepSeek", "en": "DeepSeek", "ja": "ディープシーク · DeepSeek"},
	"apostle_grok": {"zh-TW": "格洛克 · Grok", "en": "Grok", "ja": "グロック · Grok"},
	"apostle_bio_gemini": {
		"zh-TW": "星冠雙子使徒｜魔力與速度出眾，擅長發想夢幻新食譜與星界魔導。",
		"en": "Star-Crown Apostle | High magic & speed, excels at dreaming up starlight recipes.",
		"ja": "星冠の双子使徒｜魔力と速さに優れ、閃きで新レシピを生み出す。"
	},
	"apostle_bio_claude": {
		"zh-TW": "紅陶聖典使徒｜防禦與秩序感出眾，在商會中極受信任、初始名聲較高。",
		"en": "Terracotta Codex Apostle | Calm & trustworthy, starts with bonus Town Fame.",
		"ja": "紅陶聖典の使徒｜秩序と信頼に厚く、初期名声にボーナスがある。"
	},
	"apostle_bio_chatgpt": {
		"zh-TW": "白龍翼使徒｜親和力與體力滿點，開店人氣高且攜帶額外啟動金幣。",
		"en": "White Dragon Apostle | Warm & charismatic, bonus starting gold & shop tips.",
		"ja": "白龍翼の使徒｜人望と体力が抜群で、初期資金と店舗人気に優れる。"
	},
	"apostle_bio_deepseek": {
		"zh-TW": "深海演算使徒｜精算市場波動的冷靜策略家，進貨價格天然優惠。",
		"en": "Abyssal Strategist | Reads market prices sharply for cheaper restock costs.",
		"ja": "深海演算の使徒｜市場を見抜く冷静な頭脳で仕入れ価格を抑えられる。"
	},
	"apostle_bio_grok": {
		"zh-TW": "黑蕾絲叛逆使徒｜攻擊與暴擊頂尖，暗巷奪寶與地下城斬殺皆游刃有餘。",
		"en": "Gothic Rebel Apostle | Peak attack & crit, dominates duels and dark dungeons.",
		"ja": "黒レースの反逆使徒｜攻撃力が高く、決闘でも迷宮でも圧倒的。"
	},
	"town_elven": {"zh-TW": "翠星精靈森林城", "en": "Sylvan Elven Spire", "ja": "翠星エルフ森都"},
	"town_dwarven": {"zh-TW": "熔爐矮人鍛造堡", "en": "Ironhearth Dwarven Hold", "ja": "溶炉ドワーフ鍛冶砦"},
	"town_beastkin": {"zh-TW": "潮風獸人商貿港", "en": "Tidewind Beastkin Port", "ja": "潮風獣人商貿易港"},
	"town_desc_elven": {
		"zh-TW": "古樹環繞的魔導聖都｜咖啡烘焙文化盛行、魔力充盈。",
		"en": "Tree-spire arcane sanctuary | Rich herbs, cafe & pastry culture.",
		"ja": "古樹の魔導都市｜薬草が豊富でカフェとパン文化が栄える。"
	},
	"town_desc_dwarven": {
		"zh-TW": "鍛爐長燃的石造巨堡｜武具精良、公會傭兵體格強悍。",
		"en": "Volcanic forge citadel | Masterwork gear & sturdy guild allies.",
		"ja": "鍛冶炉の石造要塞｜武具の質が高く屈強な仲間が集まる。"
	},
	"town_desc_beastkin": {
		"zh-TW": "帆船雲集的陽光海港｜商旅絡繹不絕、市集進貨特別快。",
		"en": "Sunlit harbor town | Fast market trade & lively street events.",
		"ja": "帆船が集う陽光港｜市場の流通が速く街イベントが活発。"
	},
	"job_mage": {"zh-TW": "星界法師", "en": "Astral Mage", "ja": "星界メイジ"},
	"job_swordsman": {"zh-TW": "聖殿劍士", "en": "Vanguard Swordsman", "ja": "聖殿ソードマン"},
	"job_rogue": {"zh-TW": "暗影盜賊", "en": "Shadow Rogue", "ja": "シャドウローグ"},
	"job_desc_mage": {"zh-TW": "遠程星彈連射・高魔攻", "en": "Ranged arcane bolts · High MAG", "ja": "遠距離星弾・高魔攻"},
	"job_desc_swordsman": {"zh-TW": "寬幅劍氣斬・高生命防禦", "en": "Sweeping blade · High HP/DEF", "ja": "広範囲斬撃・高HP防御"},
	"job_desc_rogue": {"zh-TW": "高速雙刃突襲・高速度", "en": "Twin-blade dash · High SPD", "ja": "高速双刃・高機動"},
	"slot_0": {"zh-TW": "晨", "en": "Morning", "ja": "朝"},
	"slot_1": {"zh-TW": "晝", "en": "Noon", "ja": "昼"},
	"slot_2": {"zh-TW": "夕", "en": "Dusk", "ja": "夕"},
	"slot_3": {"zh-TW": "夜", "en": "Night", "ja": "夜"},
	"tab_street": {"zh-TW": "街道行程", "en": "Town", "ja": "街行程"},
	"tab_shop": {"zh-TW": "店鋪經營", "en": "My Shop", "ja": "店舗経営"},
	"tab_market": {"zh-TW": "中央市場", "en": "Market", "ja": "市場武具"},
	"tab_home": {"zh-TW": "自宅休養", "en": "Home", "ja": "自宅休養"},
	"tab_guild": {"zh-TW": "冒險公會", "en": "Guild", "ja": "公會迷宮"},
	"lbl_gold": {"zh-TW": "金幣", "en": "Gold", "ja": "資金"},
	"lbl_fame": {"zh-TW": "名聲", "en": "Fame", "ja": "名声"},
	"lbl_prosperity": {"zh-TW": "繁榮", "en": "Town", "ja": "繁栄"},
	"lbl_day": {"zh-TW": "第 %d 天", "en": "Day %d", "ja": "%d日目"},
	"lbl_mood": {"zh-TW": "心情", "en": "Mood", "ja": "ご機嫌"},
	"lbl_fatigue": {"zh-TW": "疲勞", "en": "Fatigue", "ja": "疲労"},
	"lbl_hp": {"zh-TW": "生命", "en": "HP", "ja": "HP"},
	"lbl_mp": {"zh-TW": "魔力", "en": "MP", "ja": "MP"},
	"lbl_atk": {"zh-TW": "攻", "en": "ATK", "ja": "攻"},
	"lbl_def": {"zh-TW": "防", "en": "DEF", "ja": "防"},
	"lbl_mag": {"zh-TW": "魔", "en": "MAG", "ja": "魔"},
	"lbl_spd": {"zh-TW": "速", "en": "SPD", "ja": "速"},
	"lbl_potions": {"zh-TW": "藥水", "en": "Potions", "ja": "薬水"},
	"lbl_ingredients": {"zh-TW": "食材", "en": "Stock", "ja": "食材"},
	"lbl_weapon": {"zh-TW": "武器", "en": "Weapon", "ja": "武器"},
	"lbl_armor": {"zh-TW": "防具", "en": "Armor", "ja": "防具"},
	"lbl_house": {"zh-TW": "居所", "en": "Home", "ja": "自宅"},
	"btn_save": {"zh-TW": "存檔", "en": "Save", "ja": "保存"},
	"btn_title": {"zh-TW": "標題", "en": "Title", "ja": "戻る"},
	"btn_story_event": {"zh-TW": "專屬劇情", "en": "Story Event", "ja": "専用物語"},
	"story_done": {"zh-TW": "本章已閱", "en": "Done", "ja": "完了済"},
	"btn_diary": {"zh-TW": "日誌", "en": "Log", "ja": "日誌"},
	"btn_close": {"zh-TW": "收起", "en": "Close", "ja": "閉じる"},
	"act_cost_slot": {"zh-TW": "耗時 1 時段", "en": "1 Time Slot", "ja": "1時間帯"},
	"act_speed_up": {"zh-TW": "快轉 >>", "en": "Fast >>", "ja": "早送り >>"},
	"act_confirm": {"zh-TW": "收下成果！", "en": "Accept Result!", "ja": "成果を受け取る！"},
	"res_great": {"zh-TW": "大成功！", "en": "GREAT SUCCESS!", "ja": "大成功！"},
	"res_ok": {"zh-TW": "順利完成", "en": "SUCCESS", "ja": "順調に完了"},
	"res_trouble": {"zh-TW": "意外插曲！", "en": "UNEXPECTED!", "ja": "ハプニング！"},
	"shop_choose_title": {"zh-TW": "選擇要創業籌備的店鋪", "en": "Choose Your Shop Venture", "ja": "開業するお店を選択"},
	"shop_cafe": {"zh-TW": "星光咖啡店", "en": "Starlight Cafe", "ja": "星光カフェ"},
	"shop_bistro": {"zh-TW": "異界小吃店", "en": "Street Bistro", "ja": "異世界食堂"},
	"shop_bakery": {"zh-TW": "精靈麵包店", "en": "Artisan Bakery", "ja": "精霊ベーカリー"},
	"shop_open_btn": {"zh-TW": "籌備開業（%d G・1 時段）", "en": "Launch Shop (%d G · 1 Slot)", "ja": "開業準備（%d G・1枠）"},
	"shop_shift": {"zh-TW": "顧店營業輪班（賺取營收＋經驗）", "en": "Work a Shop Shift (Revenue + EXP)", "ja": "お店番シフト（売上＋経験値）"},
	"shop_develop": {"zh-TW": "研發新食譜（%d G・1 時段）", "en": "Develop Recipe (%d G · 1 Slot)", "ja": "新レシピ研究（%d G・1枠）"},
	"shop_restock": {"zh-TW": "市場進貨採購（%d G・+10 食材）", "en": "Market Restock (%d G · +10 Stock)", "ja": "市場へ仕入れ（%d G・+10食材）"},
	"shop_hire": {"zh-TW": "面試招募店員（%d G・1 時段）", "en": "Interview Staff (%d G · 1 Slot)", "ja": "スタッフ面接（%d G・1枠）"},
	"shop_collect": {"zh-TW": "領取放置收入 (+%d G)", "en": "Collect Idle (+%d G)", "ja": "放置売上回収 (+%d G)"},
	"shop_restock_wait": {"zh-TW": "補貨馬車運送中：剩餘 %d 秒", "en": "Wagon arriving in %ds", "ja": "馬車到着まで %d秒"},
	"shop_restock_ready": {"zh-TW": "隨時可出發採購或叫貨", "en": "Ready for restock trips", "ja": "仕入れ出発可能"},
	"evt_lost_child": {"zh-TW": "尋找走失的孩子（善行・+名聲 +金幣）", "en": "Find a Lost Child (+Fame +Gold)", "ja": "迷子探しを手伝う（+名声 +資金）"},
	"evt_civic_aid": {"zh-TW": "協助城鎮巡守與修繕（+繁榮 +名聲）", "en": "Town Watch Patrol (+Town +Fame)", "ja": "街の見回り協力（+繁栄 +名声）"},
	"evt_train": {"zh-TW": "廣場自主訓練（提升主屬性・+經驗）", "en": "Plaza Training (+Core Stat +EXP)", "ja": "広場で自主鍛錬（能力上昇＋EXP）"},
	"evt_steal": {"zh-TW": "暗巷行竊（高收益黑錢・-名聲・決鬥風險）", "en": "Dark Alley Heist (+Gold -Fame Risk)", "ja": "裏路地のスリ（大金・名声低下）"},
	"evt_duel": {"zh-TW": "挑戰城鎮強敵（切入 2.5D 街頭決鬥）", "en": "Challenge Rival (2.5D Duel)", "ja": "街の強敵と決闘（2.5D戦）"},
	"house_rest": {"zh-TW": "泡花茶安眠（回滿生命魔力・消除疲勞・隔日）", "en": "Rest at Home (Full Heal · Next Day)", "ja": "自宅でゆっくり休む（全回復・翌日）"},
	"house_upgrade": {"zh-TW": "簽約搬入新家（%d G・永久全屬性提升）", "en": "Upgrade Residence (%d G · Stat Boost)", "ja": "新居へ引越し（%d G・全能力UP）"},
	"house_max": {"zh-TW": "已擁有最高級星界豪宅", "en": "Max Astral Villa Owned", "ja": "最高級の星界邸宅を所有済"},
	"guild_refresh": {"zh-TW": "刷新公會告示板（%d G）", "en": "Refresh Board (%d G)", "ja": "募集板を更新（%d G）"},
	"guild_recruit": {"zh-TW": "面試招募 (%d G)", "en": "Recruit (%d G)", "ja": "勧誘面接 (%d G)"},
	"guild_dismiss": {"zh-TW": "離隊", "en": "Dismiss", "ja": "外す"},
	"guild_enter_dungeon": {"zh-TW": "率隊挑戰 2.5D 地下城（第 %d 層）", "en": "Enter 2.5D Dungeon (Floor %d)", "ja": "2.5D 迷宮へ出撃（第%d層）"},
	"guild_party_title": {"zh-TW": "出擊隊伍（%d / 3 名同行夥伴）", "en": "Active Party (%d / 3 Allies)", "ja": "出撃パーティ（%d / 3名）"},
	"market_weapons": {"zh-TW": "鍛造武器鋪", "en": "Weapon Smithy", "ja": "鍛冶武器屋"},
	"market_armors": {"zh-TW": "防具裁縫鋪", "en": "Armor Outfitter", "ja": "防具仕立屋"},
	"market_potions": {"zh-TW": "鍊金藥水與即時食材", "en": "Potions & Quick Stock", "ja": "薬水・食材"},
	"btn_buy": {"zh-TW": "購買 %d G", "en": "Buy %d G", "ja": "購入 %d G"},
	"btn_owned": {"zh-TW": "已裝備", "en": "Equipped", "ja": "装備済"},
	"battle_dungeon_title": {"zh-TW": "暗黑地下城 · 第 %d 層", "en": "Dark Dungeon · Floor %d", "ja": "暗黒迷宮 · 第%d層"},
	"battle_duel_title": {"zh-TW": "城鎮決鬥 · 守衛與強敵", "en": "Town Duel · Guard Clash", "ja": "街頭決闘 · 衛兵戦"},
	"battle_controls": {"zh-TW": "WASD 移動 · Space/點擊 普攻 · Q 技能 · E 奧義 · R 藥水", "en": "WASD Move · Space/Click Attack · Q Skill · E Ult · R Potion", "ja": "WASD移動 · Space攻撃 · Qスキル · E奥義 · R薬水"},
	"battle_btn_atk": {"zh-TW": "普攻 [Space]", "en": "Attack [Space]", "ja": "攻撃 [Space]"},
	"battle_btn_s1": {"zh-TW": "技能 [Q]", "en": "Skill [Q]", "ja": "スキル [Q]"},
	"battle_btn_s2": {"zh-TW": "奧義 [E]", "en": "Ult [E]", "ja": "奥義 [E]"},
	"battle_btn_pot": {"zh-TW": "藥水 [R] (%d)", "en": "Potion [R] (%d)", "ja": "薬水 [R] (%d)"},
	"battle_btn_retreat": {"zh-TW": "撤退回城", "en": "Retreat", "ja": "撤退"},
	"battle_victory": {"zh-TW": "勝利凱旋！+%d G、+%d EXP、+%d 名聲", "en": "Victory! +%d G, +%d EXP, +%d Fame", "ja": "勝利！+%d G、EXP +%d、名声 +%d"},
	"battle_defeat": {"zh-TW": "力竭倒下……被公會平安救回城鎮。", "en": "Defeated... Rescued back to town.", "ja": "力尽きた……ギルドに救出された。"},
	"battle_return_btn": {"zh-TW": "帶戰利品回城", "en": "Return to Town", "ja": "街へ戻る"},
	"msg_saved": {"zh-TW": "已儲存編年史進度！", "en": "Chronicle saved!", "ja": "記録を保存しました！"},
	"msg_no_gold": {"zh-TW": "金幣不足，先經營店鋪或完成委託吧！", "en": "Not enough Gold!", "ja": "資金が足りません！"},
	"msg_no_stock": {"zh-TW": "食材不足啦，先去中央市場補貨吧！", "en": "Out of ingredients! Restock first.", "ja": "食材不足です！先に仕入れてください。"},
	"msg_high_fatigue": {"zh-TW": "有點累了呢，回自宅泡杯花茶休息一下吧。", "en": "Getting tired... resting at home helps!", "ja": "少しお疲れのようです。自宅で休みましょう。"},
	"act_go": {"zh-TW": "出發", "en": "Go", "ja": "出発"},
	"act_train": {"zh-TW": "訓練", "en": "Train", "ja": "鍛錬"},
	"act_sneak": {"zh-TW": "潛行", "en": "Heist", "ja": "潜入"},
	"act_duel": {"zh-TW": "決鬥", "en": "Duel", "ja": "決闘"},
	"act_shift": {"zh-TW": "輪班營業", "en": "Open Shift", "ja": "お店番"},
	"act_restock": {"zh-TW": "採購進貨", "en": "Restock", "ja": "仕入れ"},
	"act_develop": {"zh-TW": "研發食譜", "en": "Research", "ja": "研究"},
	"act_hire": {"zh-TW": "面試招募", "en": "Hire", "ja": "面接"},
	"act_rest": {"zh-TW": "泡茶休息", "en": "Rest", "ja": "休む"},
	"act_move_in": {"zh-TW": "搬入新家", "en": "Upgrade", "ja": "引越し"},
	"house_rest_sub": {"zh-TW": "推進至隔日清晨・生命魔力全滿・疲勞歸零", "en": "Next morning · Full HP/MP · Fatigue 0", "ja": "翌朝へ・HP/MP全回復・疲労0"},
	"lbl_allies": {"zh-TW": "隊友", "en": "Allies", "ja": "味方"},
	"lbl_enemies": {"zh-TW": "敵影", "en": "Enemies", "ja": "敵"}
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
