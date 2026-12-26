import { ApostleId, ClassId, Locale, MaterialId, ShopType, TimeOfDay, TownId } from './types';

export interface Translations {
  gameTitle: string;
  gameSubtitle: string;
  newGame: string;
  newGameConfirmTitle: string;
  newGameConfirmBody: string;
  confirm: string;
  cancel: string;
  close: string;
  cloudSave: string;
  bgmMute: string;
  bgmUnmute: string;
  dayLabel: string;
  timeNames: Record<TimeOfDay, string>;
  // Creator
  creatorChooseApostle: string;
  creatorIdentityTitle: string;
  creatorNameLabel: string;
  creatorNamePlaceholder: string;
  creatorRandomName: string;
  creatorChooseTown: string;
  creatorClassNote: string;
  creatorStartBtn: string;
  // Stats
  statStamina: string;
  statMagic: string;
  statCharm: string;
  statFame: string;
  statMood: string;
  statFatigue: string;
  statGold: string;
  statClass: string;
  statHouse: string;
  statPotions: string;
  // Home
  homeTitle: string;
  homeTapHint: string;
  homeJobsTitle: string;
  homeRestBtn: string;
  homeRestDesc: string;
  homeUpgradeHouse: string;
  homeHouseMax: string;
  homeQuestsBtn: string;
  homeCgBtn: string;
  homeGoTownBtn: string;
  // Theater
  theaterWorking: string;
  theaterFastForward: string;
  theaterGreatSuccess: string;
  theaterSuccess: string;
  theaterContinue: string;
  theaterCgUnlocked: string;
  // Town
  townReturnHome: string;
  townEnterDungeon: string;
  townGuildTitle: string;
  townGuildDesc: string;
  townShopTitle: string;
  townShopDesc: string;
  townMarketTitle: string;
  townMarketDesc: string;
  townEquipTitle: string;
  townEquipDesc: string;
  townEventTitle: string;
  townEventDesc: string;
  // Guild
  guildClassTitle: string;
  guildCurrentClass: string;
  guildSelectClass: string;
  guildSwitchFree: string;
  guildRecruitTitle: string;
  guildReroll: string;
  guildHire: string;
  guildPartyRoster: string;
  guildPartyFull: string;
  // My Shop
  shopOpenTitle: string;
  shopOpenCost: string;
  shopOpenBtn: string;
  shopRunShift: string;
  shopHireStaff: string;
  shopStaffCount: string;
  shopPassiveNote: string;
  shopRecipesTitle: string;
  shopCraftBtn: string;
  shopNeedMaterials: string;
  // Market & Equip
  marketBuy: string;
  marketOwned: string;
  equipBuy: string;
  equipOwned: string;
  notEnoughGold: string;
  tooTired: string;
  // Quests & CG
  questsTitle: string;
  questTabMain: string;
  questTabSide: string;
  questDetailsLabel: string;
  questObjectiveLabel: string;
  questRewardsLabel: string;
  questClaimBtn: string;
  questAbandonBtn: string;
  questNoSideEmpty: string;
  questAllMainDone: string;
  questDone: string;
  questTodo: string;
  guildSideQuestsTitle: string;
  guildAcceptQuest: string;
  guildQuestAccepted: string;
  guildQuestClaimed: string;
  townBackMap: string;
  townJobsPin: string;
  townJobsDesc: string;
  townGatePin: string;
  outskirtsTitle: string;
  outskirtsDesc: string;
  outskirtsExploreBtn: string;
  outskirtsExploreDesc: string;
  outskirtsPartyReady: string;
  cgTitle: string;
  cgLocked: string;
  // Dungeon
  dungeonTitle: string;
  dungeonWave: string;
  dungeonHp: string;
  dungeonAtkHint: string;
  dungeonSkillQ: string;
  dungeonSkillE: string;
  dungeonPotionR: string;
  dungeonRetreat: string;
  dungeonVictoryTitle: string;
  dungeonDefeatTitle: string;
  dungeonReturnTown: string;
  // Cloud Save
  cloudTitle: string;
  cloudDesc: string;
  cloudExportJson: string;
  cloudImportJson: string;
  cloudDriveBtn: string;
  cloudDriveNote: string;
  cloudSavedMsg: string;
  cloudImportedMsg: string;
  // Labels
  classNames: Record<ClassId, string>;
  shopTypeNames: Record<ShopType, string>;
  materialNames: Record<MaterialId, string>;
  townNames: Record<TownId, string>;
  apostleNames: Record<ApostleId, string>;
}

export const TRANSLATIONS: Record<Locale, Translations> = {
  'zh-TW': {
    gameTitle: '星界神殿編年史',
    gameSubtitle: '星界養成・城鎮經營・2.5D 地下城冒險',
    newGame: '重開新檔',
    newGameConfirmTitle: '確定要重開新檔嗎？',
    newGameConfirmBody: '目前的本機進度將被清除並回到創角畫面，建議先透過雲端／匯出功能備份存檔。',
    confirm: '確定重開',
    cancel: '取消',
    close: '關閉',
    cloudSave: '雲端存檔',
    bgmMute: '靜音',
    bgmUnmute: '開啟音樂',
    dayLabel: '第 {d} 天',
    timeNames: { morning: '清晨', noon: '正午', evening: '黃昏', night: '星夜' },
    creatorChooseApostle: '選擇星界使徒',
    creatorIdentityTitle: '旅人檔案與啟程城鎮',
    creatorNameLabel: '冒險者姓名',
    creatorNamePlaceholder: '輸入你的名字…',
    creatorRandomName: '隨機取名',
    creatorChooseTown: '選擇起始城鎮',
    creatorClassNote: '職業將於抵達城鎮「冒險者公會」後自由宣誓與轉職。',
    creatorStartBtn: '踏上星界旅程',
    statStamina: '體力',
    statMagic: '魔力',
    statCharm: '魅力',
    statFame: '名聲',
    statMood: '心情',
    statFatigue: '疲勞',
    statGold: '金幣',
    statClass: '職業',
    statHouse: '居所',
    statPotions: '藥水',
    homeTitle: '星界自宅',
    homeTapHint: '點擊角色互動',
    homeJobsTitle: '外出打工行程',
    homeRestBtn: '泡茶休息',
    homeRestDesc: '恢復體力、消除疲勞並提升心情',
    homeUpgradeHouse: '升級居所',
    homeHouseMax: '已達最高星界宅邸',
    homeQuestsBtn: '任務日誌',
    homeCgBtn: '事件畫冊',
    homeGoTownBtn: '上街出門 >>',
    theaterWorking: '行程進行中…',
    theaterFastForward: '快轉 >>',
    theaterGreatSuccess: '大成功！',
    theaterSuccess: '順利完成',
    theaterContinue: '收下成果',
    theaterCgUnlocked: '解鎖全新事件 CG！',
    townReturnHome: '返回自宅',
    townEnterDungeon: '進入 2.5D 地下城',
    townGuildTitle: '冒險者公會',
    townGuildDesc: '自由轉職（法師／劍士／盜賊）與招募公會隊友',
    townShopTitle: '我的店鋪',
    townShopDesc: '經營咖啡／小吃／麵包店、研發食譜與雇員放置收益',
    townMarketTitle: '中央原物料市場',
    townMarketDesc: '採購麵粉、星光咖啡豆、漿果、鮮乳與香料',
    townEquipTitle: '裝備與藥水店',
    townEquipDesc: '鍛造武器護甲與補充地下城回復藥水',
    townEventTitle: '街道漫步事件',
    townEventDesc: '探索城鎮日常奇遇，累積名聲與節慶回憶',
    guildClassTitle: '公會職業宣誓與轉職',
    guildCurrentClass: '目前職業',
    guildSelectClass: '宣誓就職',
    guildSwitchFree: '隨時可免費切換職業',
    guildRecruitTitle: '招募公會冒險隊友',
    guildReroll: '刷新候選名單',
    guildHire: '招募同行',
    guildPartyRoster: '已同行隊友（最多 2 位）',
    guildPartyFull: '隊伍已滿',
    shopOpenTitle: '創立你的第一間星界店鋪',
    shopOpenCost: '開業資金：180 金幣',
    shopOpenBtn: '立即開業',
    shopRunShift: '親自開店營業',
    shopHireStaff: '雇用店員',
    shopStaffCount: '目前雇員',
    shopPassiveNote: '每位雇員每日清晨自動帶來放置收益',
    shopRecipesTitle: '特色料理與研發',
    shopCraftBtn: '現場製作販售',
    shopNeedMaterials: '原物料不足，請先至中央市場採購',
    marketBuy: '購入',
    marketOwned: '持有',
    equipBuy: '購買裝備',
    equipOwned: '已裝備',
    notEnoughGold: '金幣不足！先打工或開店賺取金幣吧。',
    tooTired: '疲勞過高！請先回自宅泡茶休息。',
    questsTitle: '星界任務日誌',
    questTabMain: '主線任務',
    questTabSide: '支線任務',
    questDetailsLabel: '任務詳情',
    questObjectiveLabel: '當前目標',
    questRewardsLabel: '任務獎勵',
    questClaimBtn: '完成並領取獎勵',
    questAbandonBtn: '放棄任務',
    questNoSideEmpty: '尚未接取支線任務，請前往城鎮「冒險者公會」承接委託。',
    questAllMainDone: '所有主線章節皆已圓滿完成！繼續探索星界並收集全部事件 CG 吧。',
    questDone: '可領獎',
    questTodo: '進行中',
    guildSideQuestsTitle: '公會支線委託佈告欄',
    guildAcceptQuest: '承接委託',
    guildQuestAccepted: '已接取',
    guildQuestClaimed: '已結案',
    townBackMap: '返回城鎮地圖',
    townJobsPin: '城鎮打工佈告欄',
    townJobsDesc: '承接公會與商會短工，穩定賺取金幣與屬性成長',
    townGatePin: '城門・出城',
    outskirtsTitle: '城外郊野據點',
    outskirtsDesc: '城牆之外的星光原野與古老遺跡入口，整裝完畢即可深入 2.5D 地下城！',
    outskirtsExploreBtn: '郊野野外探索',
    outskirtsExploreDesc: '採集稀有原物料、偵察魔物動向並累積實戰經驗',
    outskirtsPartyReady: '出戰隊伍陣容',
    cgTitle: '里程碑事件 CG 畫冊',
    cgLocked: '尚未解鎖',
    dungeonTitle: '星界地下城・暗影回廊',
    dungeonWave: '第 {w} / 3 波',
    dungeonHp: '生命值',
    dungeonAtkHint: 'WASD 移動・空白鍵／點擊普攻',
    dungeonSkillQ: 'Q 秘術',
    dungeonSkillE: 'E 奧義',
    dungeonPotionR: 'R 藥水',
    dungeonRetreat: '撤退回城',
    dungeonVictoryTitle: '地下城討伐勝利！',
    dungeonDefeatTitle: '體力耗盡，已安全撤退回城',
    dungeonReturnTown: '凱旋返回城鎮',
    cloudTitle: '雲端存檔與本機備份',
    cloudDesc: '遊戲進度每秒自動儲存於瀏覽器本機，並可匯出 JSON 或連結 Google Drive 雲端同步。',
    cloudExportJson: '匯出存檔檔案',
    cloudImportJson: '匯入存檔檔案',
    cloudDriveBtn: '同步至 Google Drive',
    cloudDriveNote: '支援離線 JSON 雙向備份；若於授權網域啟用 Google Drive API 可自動同步 AppData。',
    cloudSavedMsg: '存檔已匯出！',
    cloudImportedMsg: '存檔已成功還原！',
    classNames: { unassigned: '見習旅人', mage: '星界法師', swordsman: '聖紋劍士', rogue: '影月盜賊' },
    shopTypeNames: { cafe: '星光咖啡館', bistro: '暖心小吃舖', bakery: '晨露麵包坊' },
    materialNames: { flour: '精磨麵粉', coffee: '星光咖啡豆', berries: '月光漿果', milk: '牧場鮮乳', spices: '異域香料' },
    townNames: {
      elven: '精靈翡翠林鎮',
      dwarven: '矮人石爐小鎮',
      beastkin: '獸人晨風漁鎮',
      meadow: '花語牧場新鎮',
      frost: '霜月海灣小鎮',
      imperial: '萬神殿輝耀王都',
    },
    apostleNames: { gemini: '哈基米', claude: '小克', chatgpt: '龍娘', deepseek: '深求', grok: '格洛克' },
  },
  en: {
    gameTitle: 'Pantheon Chronicle',
    gameSubtitle: 'Life Sim · Town Shopkeeping · 2.5D Dungeon RPG',
    newGame: 'New Game',
    newGameConfirmTitle: 'Start a New Chronicle?',
    newGameConfirmBody: 'Current local progress will be cleared and return to Character Creation. Export a backup first if needed.',
    confirm: 'Reset & Start New',
    cancel: 'Cancel',
    close: 'Close',
    cloudSave: 'Cloud Save',
    bgmMute: 'Mute',
    bgmUnmute: 'Unmute',
    dayLabel: 'Day {d}',
    timeNames: { morning: 'Morning', noon: 'Noon', evening: 'Evening', night: 'Night' },
    creatorChooseApostle: 'Choose Your Apostle',
    creatorIdentityTitle: 'Traveler Profile & Home Town',
    creatorNameLabel: 'Traveler Name',
    creatorNamePlaceholder: 'Enter your name…',
    creatorRandomName: 'Random Name',
    creatorChooseTown: 'Choose Starting Town',
    creatorClassNote: 'Choose and switch your combat class freely at the Town Adventurers Guild.',
    creatorStartBtn: 'Begin Chronicle',
    statStamina: 'Stamina',
    statMagic: 'Magic',
    statCharm: 'Charm',
    statFame: 'Fame',
    statMood: 'Mood',
    statFatigue: 'Fatigue',
    statGold: 'Gold',
    statClass: 'Class',
    statHouse: 'Home',
    statPotions: 'Potions',
    homeTitle: 'Starlight Residence',
    homeTapHint: 'Tap character to chat',
    homeJobsTitle: 'Part-Time Jobs',
    homeRestBtn: 'Brew Tea & Rest',
    homeRestDesc: 'Restore stamina, clear fatigue, and lift mood',
    homeUpgradeHouse: 'Upgrade Home',
    homeHouseMax: 'Max Residence Reached',
    homeQuestsBtn: 'Quest Log',
    homeCgBtn: 'CG Gallery',
    homeGoTownBtn: 'Head to Town >>',
    theaterWorking: 'Activity in progress…',
    theaterFastForward: 'Skip >>',
    theaterGreatSuccess: 'Great Success!',
    theaterSuccess: 'Completed',
    theaterContinue: 'Collect Rewards',
    theaterCgUnlocked: 'New Milestone CG Unlocked!',
    townReturnHome: 'Return Home',
    townEnterDungeon: 'Enter 2.5D Dungeon',
    townGuildTitle: 'Adventurers Guild',
    townGuildDesc: 'Choose or switch class (Mage / Swordsman / Rogue) & recruit party allies',
    townShopTitle: 'My Shop',
    townShopDesc: 'Run a Cafe, Bistro, or Bakery with recipes and passive staff income',
    townMarketTitle: 'Central Materials Market',
    townMarketDesc: 'Stock up on flour, coffee beans, berries, milk, and spices',
    townEquipTitle: 'Gear & Potions',
    townEquipDesc: 'Forge weapons, armor, and restock dungeon healing potions',
    townEventTitle: 'Town Stroll Events',
    townEventDesc: 'Meet townsfolk, earn fame, and unlock festival memories',
    guildClassTitle: 'Guild Class Oath & Respec',
    guildCurrentClass: 'Current Class',
    guildSelectClass: 'Take Oath',
    guildSwitchFree: 'Free class switching anytime',
    guildRecruitTitle: 'Recruit Guild Allies',
    guildReroll: 'Refresh Candidates',
    guildHire: 'Recruit',
    guildPartyRoster: 'Active Allies (Max 2)',
    guildPartyFull: 'Party Full',
    shopOpenTitle: 'Open Your First Town Shop',
    shopOpenCost: 'Opening Fee: 180 Gold',
    shopOpenBtn: 'Open Shop Now',
    shopRunShift: 'Open for Business',
    shopHireStaff: 'Hire Staff',
    shopStaffCount: 'Staff Hired',
    shopPassiveNote: 'Each staff member earns passive gold every morning',
    shopRecipesTitle: 'Signature Recipes',
    shopCraftBtn: 'Craft & Sell',
    shopNeedMaterials: 'Not enough ingredients. Visit the Central Market first.',
    marketBuy: 'Buy',
    marketOwned: 'Owned',
    equipBuy: 'Buy Gear',
    equipOwned: 'Equipped',
    notEnoughGold: 'Not enough Gold! Take a job or run your shop first.',
    tooTired: 'Fatigue is too high! Return home for tea and rest.',
    questsTitle: 'Chronicle Quest Log',
    questTabMain: 'Main Quests',
    questTabSide: 'Side Quests',
    questDetailsLabel: 'Quest Details',
    questObjectiveLabel: 'Objective',
    questRewardsLabel: 'Rewards',
    questClaimBtn: 'Complete & Claim',
    questAbandonBtn: 'Abandon Quest',
    questNoSideEmpty: 'No active side quests yet. Visit the Town Adventurers Guild to accept commissions.',
    questAllMainDone: 'All main chronicle chapters are complete! Keep exploring and collecting CGs.',
    questDone: 'Ready',
    questTodo: 'Active',
    guildSideQuestsTitle: 'Guild Side Quest Board',
    guildAcceptQuest: 'Accept Quest',
    guildQuestAccepted: 'Accepted',
    guildQuestClaimed: 'Completed',
    townBackMap: 'Back to Town Map',
    townJobsPin: 'Town Job Board',
    townJobsDesc: 'Take part-time shifts across town to earn gold and build stats',
    townGatePin: 'Town Gate · Outskirts',
    outskirtsTitle: 'Outskirts Frontier Camp',
    outskirtsDesc: 'Beyond the city walls lie starlit wilds and the entrance to the 2.5D Dungeon.',
    outskirtsExploreBtn: 'Wilderness Scouting',
    outskirtsExploreDesc: 'Forage rare materials, scout monster paths, and earn fame',
    outskirtsPartyReady: 'Active Expedition Party',
    cgTitle: 'Milestone CG Gallery',
    cgLocked: 'Locked',
    dungeonTitle: 'Astral Dungeon · Shadow Cloister',
    dungeonWave: 'Wave {w} / 3',
    dungeonHp: 'HP',
    dungeonAtkHint: 'WASD Move · Space / Click Attack',
    dungeonSkillQ: 'Q Skill',
    dungeonSkillE: 'E Burst',
    dungeonPotionR: 'R Potion',
    dungeonRetreat: 'Retreat',
    dungeonVictoryTitle: 'Dungeon Cleared!',
    dungeonDefeatTitle: 'Retreated Safely to Town',
    dungeonReturnTown: 'Return to Town',
    cloudTitle: 'Cloud Save & Local Backup',
    cloudDesc: 'Progress auto-saves locally. Export a JSON backup or sync with Google Drive anytime.',
    cloudExportJson: 'Export Save JSON',
    cloudImportJson: 'Import Save JSON',
    cloudDriveBtn: 'Sync to Google Drive',
    cloudDriveNote: 'Instant JSON backup supported offline; Google Drive AppData sync activates when authorized.',
    cloudSavedMsg: 'Save file exported!',
    cloudImportedMsg: 'Save file restored!',
    classNames: { unassigned: 'Novice Traveler', mage: 'Astral Mage', swordsman: 'Runic Swordsman', rogue: 'Moonlit Rogue' },
    shopTypeNames: { cafe: 'Starlight Cafe', bistro: 'Cozy Bistro', bakery: 'Dewdrop Bakery' },
    materialNames: { flour: 'Fine Flour', coffee: 'Star Coffee Beans', berries: 'Moon Berries', milk: 'Fresh Milk', spices: 'Exotic Spices' },
    townNames: {
      elven: 'Elven Emerald Town',
      dwarven: 'Dwarven Hearth Town',
      beastkin: 'Beastkin Breeze Village',
      meadow: 'Bloom Meadow Town',
      frost: 'Frostmoon Cove',
      imperial: 'Pantheon Grand Capital',
    },
    apostleNames: { gemini: 'Gemini', claude: 'Claude', chatgpt: 'ChatGPT', deepseek: 'DeepSeek', grok: 'Grok' },
  },
  ja: {
    gameTitle: '星界神殿クロニクル',
    gameSubtitle: '育成スローライフ・店舗経営・2.5DダンジョンRPG',
    newGame: 'はじめから',
    newGameConfirmTitle: '新しい冒険を始めますか？',
    newGameConfirmBody: '現在のローカルセーブは初期化され、キャラ作成へ戻ります。必要なら事前にバックアップしてください。',
    confirm: '初期化して開始',
    cancel: 'キャンセル',
    close: '閉じる',
    cloudSave: 'クラウド保存',
    bgmMute: 'ミュート',
    bgmUnmute: '音楽オン',
    dayLabel: '{d}日目',
    timeNames: { morning: '朝', noon: '昼', evening: '夕方', night: '夜' },
    creatorChooseApostle: '星界使徒を選択',
    creatorIdentityTitle: '旅人プロフィールと出発の街',
    creatorNameLabel: 'プレイヤー名',
    creatorNamePlaceholder: '名前を入力…',
    creatorRandomName: 'ランダム命名',
    creatorChooseTown: '出発する街を選択',
    creatorClassNote: '職業は街の冒険者ギルド到着後にいつでも自由に転職できます。',
    creatorStartBtn: '星界の旅へ出発',
    statStamina: '体力',
    statMagic: '魔力',
    statCharm: '魅力',
    statFame: '名声',
    statMood: '機嫌',
    statFatigue: '疲労',
    statGold: 'ゴールド',
    statClass: '職業',
    statHouse: '住まい',
    statPotions: '回復薬',
    homeTitle: '星界の自宅',
    homeTapHint: 'キャラをクリックして会話',
    homeJobsTitle: 'アルバイト予定',
    homeRestBtn: 'お茶で休憩',
    homeRestDesc: '体力回復・疲労軽減・機嫌アップ',
    homeUpgradeHouse: '住まいを拡張',
    homeHouseMax: '最高ランクの邸宅です',
    homeQuestsBtn: 'クエスト目標',
    homeCgBtn: 'イベントCG画廊',
    homeGoTownBtn: '街へ出かける >>',
    theaterWorking: 'スケジュール実行中…',
    theaterFastForward: '早送り >>',
    theaterGreatSuccess: '大成功！',
    theaterSuccess: '完了',
    theaterContinue: '結果を受け取る',
    theaterCgUnlocked: '新規イベントCG解放！',
    townReturnHome: '自宅へ戻る',
    townEnterDungeon: '2.5Dダンジョンへ',
    townGuildTitle: '冒険者ギルド',
    townGuildDesc: '自由転職（魔導師／剣士／盗賊）と仲間パーティ勧誘',
    townShopTitle: 'マイショップ',
    townShopDesc: 'カフェ・軽食・ベーカリー経営とレシピ開発・店員放置収入',
    townMarketTitle: '中央素材マーケット',
    townMarketDesc: '小麦粉・星光コーヒー豆・果実・ミルク・香辛料を購入',
    townEquipTitle: '装備・ポーション店',
    townEquipDesc: '武器防具の強化とダンジョン用回復薬の補充',
    townEventTitle: '街の散策イベント',
    townEventDesc: '住民とのふれあいで名声や祝祭の思い出を獲得',
    guildClassTitle: 'ギルド職業誓約・転職',
    guildCurrentClass: '現在の職業',
    guildSelectClass: 'この職業に就く',
    guildSwitchFree: 'いつでも無料で転職可能',
    guildRecruitTitle: 'ギルド仲間を勧誘',
    guildReroll: '候補を更新',
    guildHire: '仲間にする',
    guildPartyRoster: '同行中の仲間（最大2名）',
    guildPartyFull: '編成上限',
    shopOpenTitle: '最初のマイショップを開店',
    shopOpenCost: '開業資金：180ゴールド',
    shopOpenBtn: '今すぐ開店する',
    shopRunShift: 'お店を営業する',
    shopHireStaff: '店員を雇う',
    shopStaffCount: '雇用中の店員',
    shopPassiveNote: '店員は毎朝自動で放置売上をもたらします',
    shopRecipesTitle: '看板レシピ製作',
    shopCraftBtn: '作って販売',
    shopNeedMaterials: '素材が不足しています。中央マーケットで購入してください。',
    marketBuy: '購入',
    marketOwned: '所持',
    equipBuy: '装備購入',
    equipOwned: '装備済み',
    notEnoughGold: 'ゴールドが不足しています。',
    tooTired: '疲労が高すぎます。自宅でお茶を飲んで休憩しましょう。',
    questsTitle: 'クロニクルクエスト日誌',
    questTabMain: 'メインクエスト',
    questTabSide: 'サブクエスト',
    questDetailsLabel: 'クエスト詳細',
    questObjectiveLabel: '現在の目標',
    questRewardsLabel: '達成報酬',
    questClaimBtn: '完了して報酬を受け取る',
    questAbandonBtn: 'クエストを破棄',
    questNoSideEmpty: '受注中のサブクエストはありません。街の「冒険者ギルド」で依頼を受けましょう。',
    questAllMainDone: 'すべてのメインクエストを達成しました！引き続き街の散策やCG収集を楽しもう。',
    questDone: '達成可能',
    questTodo: '進行中',
    guildSideQuestsTitle: 'ギルド サブ依頼掲示板',
    guildAcceptQuest: '依頼を受注',
    guildQuestAccepted: '受注中',
    guildQuestClaimed: '達成済み',
    townBackMap: '街マップへ戻る',
    townJobsPin: '街のバイト掲示板',
    townJobsDesc: '街の商会やギルドのアルバイトでゴールドと能力を獲得',
    townGatePin: '城門・郊外へ',
    outskirtsTitle: '城外・郊外拠点',
    outskirtsDesc: '城壁の外に広がる星光の原野と 2.5D ダンジョンの入口。準備を整えて挑もう！',
    outskirtsExploreBtn: '郊外の野外探索',
    outskirtsExploreDesc: '希少素材の採取や魔物の偵察で名声と素材を獲得',
    outskirtsPartyReady: '出撃パーティ編成',
    cgTitle: 'イベントCGコレクション',
    cgLocked: '未解放',
    dungeonTitle: '星界ダンジョン・影の回廊',
    dungeonWave: '第 {w} / 3 ウェーブ',
    dungeonHp: 'HP',
    dungeonAtkHint: 'WASD移動・Space／クリック通常攻撃',
    dungeonSkillQ: 'Q スキル',
    dungeonSkillE: 'E 奥義',
    dungeonPotionR: 'R 回復薬',
    dungeonRetreat: '街へ撤退',
    dungeonVictoryTitle: 'ダンジョン攻略成功！',
    dungeonDefeatTitle: '体力が尽き街へ帰還しました',
    dungeonReturnTown: '街へ帰還',
    cloudTitle: 'クラウド保存とバックアップ',
    cloudDesc: '進行状況はブラウザへ自動保存されます。JSON出力やGoogle Drive同期にも対応しています。',
    cloudExportJson: 'セーブをJSON出力',
    cloudImportJson: 'JSONから復元',
    cloudDriveBtn: 'Google Driveへ同期',
    cloudDriveNote: 'オフラインJSON保存に即時対応。認可済み環境ではDrive AppData同期を利用できます。',
    cloudSavedMsg: 'セーブファイルを書き出しました！',
    cloudImportedMsg: 'セーブデータを復元しました！',
    classNames: { unassigned: '見習い旅人', mage: '星界魔導師', swordsman: '聖紋剣士', rogue: '影月盗賊' },
    shopTypeNames: { cafe: '星光カフェ', bistro: 'あったか軽食屋', bakery: '朝露ベーカリー' },
    materialNames: { flour: '上質小麦粉', coffee: '星光コーヒー豆', berries: '月光ベリー', milk: '牧場ミルク', spices: '異国スパイス' },
    townNames: {
      elven: 'エルフ翡翠の町',
      dwarven: 'ドワーフ石炉の町',
      beastkin: '獣人朝風の漁村',
      meadow: '花語りの牧場町',
      frost: '霜月入り江の町',
      imperial: '万神殿の輝耀王都',
    },
    apostleNames: { gemini: 'ジェミニ娘', claude: 'クロード娘', chatgpt: '白龍姉さん', deepseek: 'ディープシーク', grok: 'グロック' },
  },
};
