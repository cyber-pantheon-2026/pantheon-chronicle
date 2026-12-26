import { Locale, SaveState } from '../types';

export interface QuestReward {
  gold?: number;
  fame?: number;
  potions?: number;
  titleBadge?: Record<Locale, string>;
}

export interface QuestDef {
  id: string;
  category: 'main' | 'side';
  chapterLabel?: Record<Locale, string>;
  title: Record<Locale, string>;
  story: Record<Locale, string>;
  objective: Record<Locale, string>;
  rewards: QuestReward;
  isComplete: (save: SaveState) => boolean;
  progressText: (save: SaveState, locale: Locale) => string;
}

export const MAIN_QUESTS: QuestDef[] = [
  {
    id: 'main_01_guild_oath',
    category: 'main',
    chapterLabel: { 'zh-TW': '序章・星界啟程', en: 'Prologue · Astral Dawn', ja: '序章・星界の旅立ち' },
    title: {
      'zh-TW': '前往冒險者公會宣誓職業',
      en: 'Take Your Class Oath at the Guild',
      ja: '冒険者ギルドで最初の職業誓約を行う',
    },
    story: {
      'zh-TW': '剛安頓在星界自宅的你，聽聞城鎮冒險者公會正召開新進旅人授階儀式。先出門上街，前往公會選擇屬於你的戰鬥職業吧！',
      en: 'Settled into your new Starlight Residence, you hear the Town Adventurers Guild is holding an initiation oath. Head to Town and swear your first combat class!',
      ja: '星界の自宅に落ち着いたあなたのもとへ、街の冒険者ギルドで新人叙任式が開かれるとの報せが届いた。街へ出て最初の職業を選ぼう！',
    },
    objective: {
      'zh-TW': '上街前往「冒險者公會」，選擇任意一項戰鬥職業（法師／劍士／盜賊）。',
      en: 'Visit the Adventurers Guild in Town and select any combat class (Mage / Swordsman / Rogue).',
      ja: '街の「冒険者ギルド」で任意の職業（魔導師／剣士／盗賊）に就く。',
    },
    rewards: {
      gold: 120,
      fame: 8,
      potions: 1,
      titleBadge: { 'zh-TW': '見習公會成員', en: 'Sworn Guild Member', ja: '公認ギルド冒険者' },
    },
    isComplete: (s) => s.classId !== 'unassigned',
    progressText: (s, l) =>
      s.classId !== 'unassigned'
        ? l === 'en' ? '1 / 1 Sworn' : l === 'ja' ? '1 / 1 達成' : '1 / 1 已宣誓'
        : l === 'en' ? '0 / 1 Sworn' : l === 'ja' ? '0 / 1 未達成' : '0 / 1 尚未宣誓',
  },
  {
    id: 'main_02_open_shop',
    category: 'main',
    chapterLabel: { 'zh-TW': '第一章・星光招牌', en: 'Chapter I · Starlight Signboard', ja: '第一章・星光の看板' },
    title: {
      'zh-TW': '在城鎮創立自己的第一間店鋪',
      en: 'Open Your Own Town Shop',
      ja: '街で自分のマイショップを開店する',
    },
    story: {
      'zh-TW': '成為公會冒險者後，想在城鎮站穩腳跟還需要穩定的商業據點。到打工佈告欄累積資金，並在城鎮創立你的第一間專屬店鋪！',
      en: 'To thrive in this bustling town, every great adventurer needs a home business. Earn gold at the Town Job Board and open your very first shop!',
      ja: 'ギルドの一員となった次の一歩は、街に自分の拠点を持つこと。街のバイト掲示板で資金を貯め、マイショップを開店しよう！',
    },
    objective: {
      'zh-TW': '前往城鎮地圖「我的店鋪」，支付開業資金創立咖啡館／小吃舖／麵包坊。',
      en: 'Open My Shop on the Town Map and establish a Cafe, Bistro, or Bakery.',
      ja: '街マップの「マイショップ」でカフェ・軽食屋・ベーカリーのいずれかを開店する。',
    },
    rewards: {
      gold: 160,
      fame: 12,
      titleBadge: { 'zh-TW': '星界新星店主', en: 'Rising Shopkeeper', ja: '星界の新星店主' },
    },
    isComplete: (s) => s.shop.opened,
    progressText: (s, l) =>
      s.shop.opened
        ? l === 'en' ? '1 / 1 Opened' : l === 'ja' ? '1 / 1 開店済み' : '1 / 1 已開業'
        : l === 'en' ? '0 / 1 Opened' : l === 'ja' ? '0 / 1 未開店' : '0 / 1 尚未開業',
  },
  {
    id: 'main_03_first_dungeon',
    category: 'main',
    chapterLabel: { 'zh-TW': '第二章・暗影回廊', en: 'Chapter II · Shadow Cloister', ja: '第二章・影の回廊' },
    title: {
      'zh-TW': '出城討伐 2.5D 地下城暗影回廊',
      en: 'Clear the 2.5D Shadow Cloister Dungeon',
      ja: '街を出て 2.5D 影の回廊ダンジョンを制覇する',
    },
    story: {
      'zh-TW': '城門外的古老遺跡近日傳出魔物異動。整裝裝備、在公會招募可靠隊友，從城門出城踏入 2.5D 地下城並擊退全部 3 波魔物！',
      en: 'Restless shadows stir beyond the town gate. Gear up, recruit a Guild ally, pass through the Outskirts Gate, and clear all 3 waves of the 2.5D Dungeon!',
      ja: '城門の外にある古代遺跡で魔物の気配が強まっている。装備と仲間を整え、城門から郊外へ出て 2.5D ダンジョンの全3ウェーブを制覇せよ！',
    },
    objective: {
      'zh-TW': '點擊城鎮地圖「城門・出城」，由城外郊野進入 2.5D 地下城並取得勝利。',
      en: 'Travel through the Town Gate to the Outskirts, enter the 2.5D Dungeon, and claim victory.',
      ja: '街マップの「城門・郊外へ」から郊外拠点へ進み、2.5D ダンジョンで勝利する。',
    },
    rewards: {
      gold: 280,
      fame: 20,
      potions: 2,
      titleBadge: { 'zh-TW': '暗影破曉勇者', en: 'Shadowbreaker Hero', ja: '影を払う勇者' },
    },
    isComplete: (s) => s.dungeonsCleared >= 1,
    progressText: (s, l) =>
      `${Math.min(1, s.dungeonsCleared)} / 1 ${l === 'en' ? 'Cleared' : l === 'ja' ? '制覇' : '通關'}`,
  },
  {
    id: 'main_04_starlight_legend',
    category: 'main',
    chapterLabel: { 'zh-TW': '終章・星夜傳說', en: 'Finale · Starlight Legend', ja: '終章・星夜の伝説' },
    title: {
      'zh-TW': '成為名揚星界的傳奇領袖',
      en: 'Become a Legend of the Starlight Realm',
      ja: '星界に名を轟かせる伝説の開拓者となる',
    },
    story: {
      'zh-TW': '你的名字已在整座城鎮傳頌！持續經營店鋪、探索街道祭典與升級居所，讓名聲突破 60，寫下屬於你的星界編年史傳奇！',
      en: 'Songs of your deeds echo through the plaza! Grow your fame to 60+ and collect the Starlight Festival memory to seal your chronicle.',
      ja: 'あなたの名は街中に響き渡っている。名声を60以上まで高め、星界クロニクルの伝説を刻もう！',
    },
    objective: {
      'zh-TW': '累積名聲達到 60 以上。',
      en: 'Reach 60 or more Fame.',
      ja: '名声を 60 以上に到達させる。',
    },
    rewards: {
      gold: 500,
      fame: 30,
      titleBadge: { 'zh-TW': '星界編年史傳奇', en: 'Pantheon Legend', ja: '星界神殿の伝説' },
    },
    isComplete: (s) => s.stats.fame >= 60,
    progressText: (s, l) =>
      `${Math.min(60, s.stats.fame)} / 60 ${l === 'en' ? 'Fame' : l === 'ja' ? '名声' : '名聲'}`,
  },
];

export const SIDE_QUESTS: QuestDef[] = [
  {
    id: 'side_01_town_jobs',
    category: 'side',
    title: {
      'zh-TW': '公會委託：城鎮勤奮打工',
      en: 'Guild Request: Diligent Town Shifts',
      ja: 'ギルド依頼：街のアルバイト支援',
    },
    story: {
      'zh-TW': '城鎮各處商會人手緊缺，公會委託你前往打工佈告欄完成 2 次城鎮打工，協助維持城鎮運轉。',
      en: 'Local merchants are short-handed. Complete 2 shifts via the Town Job Board to keep trade humming.',
      ja: '街の各商会で人手が不足している。街のバイト掲示板で2回アルバイトをこなして支援しよう。',
    },
    objective: {
      'zh-TW': '於「城鎮打工佈告欄」完成 2 次打工行程。',
      en: 'Complete 2 jobs at the Town Job Board.',
      ja: '「街のバイト掲示板」でアルバイトを2回完了する。',
    },
    rewards: { gold: 130, fame: 8 },
    isComplete: (s) => s.jobsCompleted >= 2,
    progressText: (s, l) =>
      `${Math.min(2, s.jobsCompleted)} / 2 ${l === 'en' ? 'Shifts' : l === 'ja' ? '回' : '次'}`,
  },
  {
    id: 'side_02_recruit_ally',
    category: 'side',
    title: {
      'zh-TW': '公會委託：締結冒險夥伴',
      en: 'Guild Request: Forge a Party Bond',
      ja: 'ギルド依頼：頼れる仲間の勧誘',
    },
    story: {
      'zh-TW': '孤身探索地下城太危險了！公會長建議你在招募板至少邀請 1 位冒險者成為你的同行夥伴。',
      en: 'Venturing into the dark alone is risky. Recruit at least 1 Guild Ally to fight beside you.',
      ja: '単独での迷宮探索は危険だ。冒険者ギルドで仲間を1名以上パーティに勧誘しよう。',
    },
    objective: {
      'zh-TW': '在「冒險者公會」招募至少 1 位同行隊友。',
      en: 'Recruit at least 1 party member at the Guild.',
      ja: '「冒険者ギルド」で仲間を1名以上勧誘する。',
    },
    rewards: { gold: 110, potions: 2, fame: 6 },
    isComplete: (s) => s.party.length >= 1,
    progressText: (s, l) =>
      `${Math.min(1, s.party.length)} / 1 ${l === 'en' ? 'Ally' : l === 'ja' ? '名' : '位'}`,
  },
  {
    id: 'side_03_outskirts_scout',
    category: 'side',
    title: {
      'zh-TW': '公會委託：城外郊野偵察',
      en: 'Guild Request: Outskirts Reconnaissance',
      ja: 'ギルド依頼：郊外エリアの偵察',
    },
    story: {
      'zh-TW': '衛兵隊想掌握城門外森林的草藥與魔物動向，請出城執行 1 次城外郊野探索並回報成果。',
      en: 'Town guards need fresh intel beyond the walls. Perform 1 Wilderness Exploration at the Outskirts Gate.',
      ja: '衛兵隊が城門外の魔物と薬草の動向を調査している。郊外拠点で野外探索を1回行おう。',
    },
    objective: {
      'zh-TW': '前往「城門・出城」執行 1 次郊野野外探索。',
      en: 'Complete 1 Wilderness Exploration at the Outskirts.',
      ja: '「城門・郊外へ」で野外探索を1回完了する。',
    },
    rewards: { gold: 150, fame: 10, potions: 1 },
    isComplete: (s) => s.wildernessExplored >= 1,
    progressText: (s, l) =>
      `${Math.min(1, s.wildernessExplored)} / 1 ${l === 'en' ? 'Scout' : l === 'ja' ? '回' : '次'}`,
  },
  {
    id: 'side_04_festival_stroll',
    category: 'side',
    title: {
      'zh-TW': '公會委託：城鎮人氣巡禮',
      en: 'Guild Request: Plaza Goodwill Tour',
      ja: 'ギルド依頼：街の広場ふれあい巡り',
    },
    story: {
      'zh-TW': '商店街會長邀請你多到廣場與居民互動，完成 2 次街道廣場漫步即可獲得商會贈禮！',
      en: 'The Merchants Association invites you to mingle with locals. Complete 2 Town Plaza Strolls!',
      ja: '商店街の会長から住民との交流を頼まれた。街の広場散策を2回楽しもう！',
    },
    objective: {
      'zh-TW': '點擊城鎮地圖「街道廣場漫步」累計 2 次。',
      en: 'Complete 2 Town Plaza Strolls on the Town Map.',
      ja: '街マップの「街の広場散策」を2回行う。',
    },
    rewards: { gold: 140, fame: 12 },
    isComplete: (s) => s.strollsCompleted >= 2,
    progressText: (s, l) =>
      `${Math.min(2, s.strollsCompleted)} / 2 ${l === 'en' ? 'Strolls' : l === 'ja' ? '回' : '次'}`,
  },
  {
    id: 'side_05_slime_gel',
    category: 'side',
    title: {
      'zh-TW': '討伐委託：蒐集星光史萊姆凝露',
      en: 'Hunt Request: Collect Astral Slime Gel',
      ja: '討伐依頼：星光スライムゼリー収集',
    },
    story: {
      'zh-TW': '鍊金工房急需 D 級地牢「低語苔蘚遺跡」掉落的星光史萊姆凝露，蒐集 2 份即可領取豐厚賞金！',
      en: 'The alchemy workshop needs 2 Astral Slime Gels from the Rank D Whispering Moss Ruins.',
      ja: '錬金工房がD級遺跡で手に入る星光スライムゼリーを2個求めている！',
    },
    objective: {
      'zh-TW': '背包持有「星光史萊姆凝露」達 2 個（攻略 D 級地牢掉落）。',
      en: 'Hold 2 Astral Slime Gels in your bag (dropped in Rank D Dungeon).',
      ja: '「星光スライムゼリー」を2個所持する（D級ダンジョンで入手）。',
    },
    rewards: { gold: 180, fame: 12, potions: 1 },
    isComplete: (s) => (s.drops?.slime_gel ?? 0) >= 2,
    progressText: (s, l) =>
      `${Math.min(2, s.drops?.slime_gel ?? 0)} / 2 ${l === 'en' ? 'Gels' : l === 'ja' ? '個' : '個'}`,
  },
  {
    id: 'side_06_shadow_hunt',
    category: 'side',
    title: {
      'zh-TW': '討伐委託：淨化 C 級暗影回廊',
      en: 'Hunt Request: Purge Rank C Shadow Cloister',
      ja: '討伐依頼：C級影の回廊の浄化',
    },
    story: {
      'zh-TW': '暗影回廊的魔核能量暴走，公會懸賞能通關 C 級迷宮並帶回暗影魔核的精銳冒險者！',
      en: 'Clear the Rank C Shadow Cloister dungeon and claim the Guild bounty.',
      ja: 'C級ダンジョン「影の回廊」を制覇してギルドの懸賞金を獲得しよう！',
    },
    objective: {
      'zh-TW': '通關 C 級地下城「暗影回廊迷宮」1 次。',
      en: 'Clear Rank C Shadow Cloister once.',
      ja: 'C級ダンジョン「影の回廊迷宮」を1回制覇する。',
    },
    rewards: { gold: 280, fame: 18, potions: 2 },
    isComplete: (s) => (s.clearedRanks || []).includes('C'),
    progressText: (s, l) =>
      (s.clearedRanks || []).includes('C')
        ? l === 'en' ? '1 / 1 Cleared' : l === 'ja' ? '1 / 1 制覇' : '1 / 1 已通關'
        : l === 'en' ? '0 / 1 Cleared' : l === 'ja' ? '0 / 1 未達成' : '0 / 1 尚未通關',
  },
  {
    id: 'side_07_merchant_guild',
    category: 'side',
    title: {
      'zh-TW': '商業公會：加入商會並取得世界地圖',
      en: 'Merchants Guild: Join & Acquire World Map',
      ja: '商業ギルド：加盟と世界地図の入手',
    },
    story: {
      'zh-TW': '商業公會誠邀有遠見的店主加盟！在店鋪加入商業公會並於大城市購入世界大地圖，開啟跨城商業帝國！',
      en: 'Join the Merchants Guild from your shop and purchase a World Map in a Grand City.',
      ja: 'マイショップから商業ギルドへ加盟し、大都市で世界地図を購入しよう！',
    },
    objective: {
      'zh-TW': '加入商業公會，並於大城市（矮人／獸人）市場購買「世界大地圖」。',
      en: 'Join the Merchants Guild and purchase the World Map in a Grand City.',
      ja: '商業ギルドに加盟し、大都市マーケットで「世界地図」を購入する。',
    },
    rewards: { gold: 360, fame: 25 },
    isComplete: (s) => Boolean(s.shop.joinedMerchantGuild && s.hasWorldMap),
    progressText: (s, l) =>
      `${(s.shop.joinedMerchantGuild ? 1 : 0) + (s.hasWorldMap ? 1 : 0)} / 2 ${l === 'en' ? 'Done' : l === 'ja' ? '達成' : '完成'}`,
  },
  {
    id: 'side_08_dragon_slayer',
    category: 'side',
    title: {
      'zh-TW': '傳說委託：終焉山脈屠龍試煉（S 級）',
      en: 'Legend Request: Rank S Dragon Sanctum',
      ja: '伝説依頼：S級・終焉の屠竜聖殿',
    },
    story: {
      'zh-TW': '古老精靈與神獸流傳的最高懸賞——踏入 S 級「終焉屠龍聖殿」並凱旋歸來，成為大陸公認的屠龍勇者！',
      en: 'The supreme legend of the continent—conquer the Rank S Dragon Sovereign Sanctum!',
      ja: '大陸最高峰の伝説依頼――S級「終焉の屠竜聖殿」を制覇せよ！',
    },
    objective: {
      'zh-TW': '通關 S 級地下城「終焉屠龍聖殿」1 次。',
      en: 'Clear the Rank S Dragon Sovereign Sanctum.',
      ja: 'S級ダンジョン「終焉の屠竜聖殿」を制覇する。',
    },
    rewards: {
      gold: 880,
      fame: 60,
      titleBadge: { 'zh-TW': '星界屠龍聖者', en: 'Astral Dragonslayer', ja: '星界の竜殺し' },
    },
    isComplete: (s) => (s.clearedRanks || []).includes('S'),
    progressText: (s, l) =>
      (s.clearedRanks || []).includes('S')
        ? l === 'en' ? '1 / 1 Slain' : l === 'ja' ? '1 / 1 討伐' : '1 / 1 已討伐'
        : l === 'en' ? '0 / 1 Slain' : l === 'ja' ? '0 / 1 未討伐' : '0 / 1 尚未討伐',
  },
];
