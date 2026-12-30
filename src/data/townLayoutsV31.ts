import type { AlchemyIngredientId, Locale, TownId } from '../types';

export type TownThemeArchetype = 'forest' | 'imperial' | 'harbor';

export interface TownHotspotV31 {
  id: string;
  x: number;
  z: number;
  radius: number;
  icon: string;
  color: string;
  kind:
    | 'home_door'
    | 'alchemy'
    | 'guild'
    | 'market'
    | 'bank'
    | 'gate'
    | 'academy'
    | 'caravan'
    | 'fishing'
    | 'blacksmith'
    | 'tavern'
    | 'gathering';
  label: Record<Locale, string>;
  buildingFile?: string;
  buildingScale?: number;
}

export interface TownNpcDef {
  id: string;
  x: number;
  z: number;
  file: string;
  name: Record<Locale, string>;
  role: Record<Locale, string>;
  lines: Record<Locale, string[]>;
  actionKind?: TownHotspotV31['kind'];
  actionLabel?: Record<Locale, string>;
}

export interface HiddenLootSpot {
  id: string;
  x: number;
  z: number;
  gold: number;
  herb?: AlchemyIngredientId;
  label: Record<Locale, string>;
}

export interface TownLayoutV31 {
  archetype: TownThemeArchetype;
  worldW: number;
  worldD: number;
  spawn: { x: number; z: number };
  skyHex: string;
  fogHex: string;
  groundColors: [string, string, string]; // base, patch, accent
  roadColors: [string, string, string];
  waterHex: string;
  waterZ: number;
  particleHex: string;
  hotspots: TownHotspotV31[];
  npcs: TownNpcDef[];
  trees: Array<[number, number, 'maple' | 'oak', number]>;
  lanterns: Array<[number, number]>;
  bushes: Array<[number, number]>;
  wells: Array<[number, number]>;
  hiddenLoot: HiddenLootSpot[];
  getGroundY: (x: number, z: number) => number;
}

export function getTownArchetype(townId: TownId): TownThemeArchetype {
  if (townId === 'imperial') return 'imperial';
  if (townId === 'frost') return 'harbor';
  return 'forest';
}

const FOREST_LAYOUT: TownLayoutV31 = {
  archetype: 'forest',
  worldW: 44,
  worldD: 34,
  spawn: { x: -11.5, z: -8.5 }, // Right outside Home Cottage front door!
  skyHex: '#1c2b44',
  fogHex: '#243552',
  groundColors: ['#446934', '#37582a', '#82a650'],
  roadColors: ['#7d5e41', '#694d34', '#9c7a56'],
  waterHex: '#1a7d80',
  waterZ: 12.8,
  particleHex: '#fb923c', // drifting autumn maple leaves
  getGroundY: (x: number, z: number) => {
    if (z <= -6.2) return 2.2; // Home Cottage & Upper Guild Hilltop
    if (z <= -3.6) {
      if (x >= -2.4 && x <= 2.4) return 1.1 + ((-3.6 - z) / 2.6) * 1.1;
      return z < -4.9 ? 2.2 : 1.1;
    }
    if (z <= 2.4) return 1.1; // Mid Market & Tavern Terrace
    if (z <= 4.8) {
      if (x >= -2.4 && x <= 2.4) return ((4.8 - z) / 2.4) * 1.1;
      return z < 3.6 ? 1.1 : 0.0;
    }
    return 0.0; // Lower Riverside Meadow & Fishing Pier
  },
  hotspots: [
    {
      id: 'home_door',
      x: -11.5,
      z: -10.5,
      radius: 2.5,
      icon: '🏡',
      color: '#FDE047',
      kind: 'home_door',
      label: { 'zh-TW': '旅人自宅（返回室內）', en: 'Home Cottage', ja: '自宅へ戻る' },
      buildingFile: 'bld_home_cottage.png',
      buildingScale: 4.3,
    },
    {
      id: 'guild',
      x: -3.2,
      z: -10.6,
      radius: 2.6,
      icon: '🏅',
      color: '#FACC15',
      kind: 'guild',
      label: { 'zh-TW': '冒險家公會', en: 'Adventurer Guild', ja: '冒険者ギルド' },
      buildingFile: 'bld_guild_hall.png',
      buildingScale: 4.8,
    },
    {
      id: 'alchemy',
      x: 5.2,
      z: -10.6,
      radius: 2.6,
      icon: '⚗️',
      color: '#C084FC',
      kind: 'alchemy',
      label: { 'zh-TW': '星界鍊金工坊', en: 'Alchemy Workshop', ja: '錬金工房' },
      buildingFile: 'bld_alchemy_shop.png',
      buildingScale: 4.5,
    },
    {
      id: 'bank',
      x: 13.0,
      z: -10.4,
      radius: 2.6,
      icon: '🏦',
      color: '#34D399',
      kind: 'bank',
      label: { 'zh-TW': '王室銀行與莊園', en: 'Royal Bank & Estate', ja: '王室銀行・荘園' },
      buildingFile: 'bld_bank.png',
      buildingScale: 4.5,
    },
    {
      id: 'market',
      x: -9.5,
      z: -0.6,
      radius: 2.6,
      icon: '🛒',
      color: '#FDE047',
      kind: 'market',
      label: { 'zh-TW': '每日商店街', en: 'Daily Market', ja: '日替わり商店街' },
      buildingFile: 'prop_market_stall.png',
      buildingScale: 3.4,
    },
    {
      id: 'blacksmith',
      x: 6.2,
      z: -0.8,
      radius: 2.6,
      icon: '🔨',
      color: '#F97316',
      kind: 'blacksmith',
      label: { 'zh-TW': '鐵匠鋪打鐵', en: 'Blacksmith Forge', ja: '鍛冶屋' },
      buildingFile: 'bld_smithy.png',
      buildingScale: 4.4,
    },
    {
      id: 'tavern',
      x: 13.2,
      z: -0.6,
      radius: 2.6,
      icon: '🍳',
      color: '#FB7185',
      kind: 'tavern',
      label: { 'zh-TW': '星光酒館出餐', en: 'Starlight Tavern', ja: '星光酒場' },
      buildingFile: 'bld_tavern.png',
      buildingScale: 4.5,
    },
    {
      id: 'gathering',
      x: -13.2,
      z: 7.4,
      radius: 2.6,
      icon: '🌿',
      color: '#4ADE80',
      kind: 'gathering',
      label: { 'zh-TW': '崖邊採藥林', en: 'Herb Gathering Grove', ja: '崖辺採集林' },
      buildingFile: 'prop_flower_bush.png',
      buildingScale: 2.4,
    },
    {
      id: 'fishing',
      x: 4.2,
      z: 9.2,
      radius: 2.6,
      icon: '🎣',
      color: '#22D3EE',
      kind: 'fishing',
      label: { 'zh-TW': '河畔釣魚碼頭', en: 'Riverside Fishpond', ja: '河畔釣り桟橋' },
    },
    {
      id: 'gate',
      x: 16.5,
      z: 6.6,
      radius: 2.8,
      icon: '🧭',
      color: '#38BDF8',
      kind: 'gate',
      label: { 'zh-TW': '城外大門與地下城', en: 'East Gate & Dungeons', ja: '東門・ダンジョン' },
    },
  ],
  npcs: [
    {
      id: 'npc_guild_master',
      x: -2.0,
      z: -7.8,
      file: 'npc_guild_master.png',
      name: { 'zh-TW': '公會長・亞瑟', en: 'Guild Master Arthur', ja: 'ギルド長アーサー' },
      role: { 'zh-TW': '冒險家公會分部長', en: 'Adventurers’ Guild', ja: '冒険者ギルド長' },
      lines: {
        'zh-TW': [
          '歡迎來到翡翠林鎮！按 [F] 可啟動「星光探索雷達」找出隱藏草藥與寶箱喔。',
          '記得先完成冒險家登記領取 Rank F 證件，就能開始累積功績挑戰地下城！',
        ],
        en: [
          'Welcome to Emerald Forest Town! Press [F] to scan for hidden herbs & chests with Starlight Radar.',
          'Register for your Rank F Adventurer Card to unlock dungeons and noble contracts!',
        ],
        ja: [
          '翡翠林町へようこそ！[F]キーで星光探査レーダーを使い、隠し宝箱を見つけられますよ。',
          'まずは冒険者登録を済ませてRank Fから昇格を目指しましょう！',
        ],
      },
      actionKind: 'guild',
      actionLabel: { 'zh-TW': '開啟冒險家公會', en: 'Open Guild', ja: 'ギルドを開く' },
    },
    {
      id: 'npc_merchant',
      x: -7.5,
      z: 0.6,
      file: 'npc_merchant.png',
      name: { 'zh-TW': '行腳商・米洛', en: 'Merchant Milo', ja: '行商人ミロ' },
      role: { 'zh-TW': '每日商店街聯絡人', en: 'Market Coordinator', ja: '商店街案内人' },
      lines: {
        'zh-TW': [
          '每天早上 09:00 AM 都會有 2～4 位不同商人進駐商店街，價格天天浮動！',
          '別忘了點「🗣️ 喊價」來殺價買素材，或者把你在鍊金工坊煉出的秘藥高價賣給他們！',
        ],
        en: [
          'Every morning at 09:00 AM, 2–4 visiting merchants arrive with fluctuating daily prices!',
          'Use Haggle to slash herb prices or sell your Tier III potions at peak wartime value!',
        ],
        ja: [
          '毎朝09:00に2〜4名の商人が日替わり価格で訪れますよ！',
          '交渉（値切り・釣り上げ）で錬金素材を安く買い、秘薬を高く売りましょう！',
        ],
      },
      actionKind: 'market',
      actionLabel: { 'zh-TW': '進入每日商店街', en: 'Visit Daily Market', ja: '商店街へ' },
    },
    {
      id: 'npc_blacksmith',
      x: 7.5,
      z: 1.0,
      file: 'npc_blacksmith.png',
      name: { 'zh-TW': '鐵匠・托爾', en: 'Blacksmith Tor', ja: '鍛冶師トール' },
      role: { 'zh-TW': '炎爐鍛造師', en: 'Master Forger', ja: '炎炉の鍛冶師' },
      lines: {
        'zh-TW': [
          '想賺快錢順便鍛鍊腕力嗎？抓準高溫金區敲打鐵砧，Perfect 連擊我多給雙倍工資！',
        ],
        en: ['Want solid gold and extra ATK? Strike the anvil on the glowing molten gold zone!'],
        ja: ['腕力と稼ぎを同時に鍛えるか？高温の金ゾーンで正確に叩け！'],
      },
      actionKind: 'blacksmith',
      actionLabel: { 'zh-TW': '開始打鐵打工', en: 'Start Forge Job', ja: '鍛冶バイト開始' },
    },
    {
      id: 'npc_tavern_keeper',
      x: 11.4,
      z: 1.0,
      file: 'npc_tavern_keeper.png',
      name: { 'zh-TW': '老闆娘・露娜', en: 'Innkeeper Luna', ja: '女将ルナ' },
      role: { 'zh-TW': '星光酒館主廚', en: 'Starlight Tavern', ja: '星光酒場' },
      lines: {
        'zh-TW': [
          '晚餐時段客人超多！來幫忙快速配對出餐吧，連擊越高小費越豐厚喔～',
        ],
        en: ['The tavern is bustling! Help match guest orders quickly for generous combo tips~'],
        ja: ['酒場は大賑わい！注文を素早く配膳してくれたらチップを弾むわよ〜'],
      },
      actionKind: 'tavern',
      actionLabel: { 'zh-TW': '開始酒館出餐', en: 'Start Tavern Shift', ja: '配膳バイト開始' },
    },
  ],
  trees: [
    [-16.5, -9.5, 'maple', 4.0],
    [17.5, -9.5, 'oak', 4.0],
    [-15.8, -1.5, 'oak', 3.8],
    [-3.8, 0.2, 'maple', 3.6],
    [17.5, 0.5, 'maple', 3.8],
    [-16.5, 6.2, 'oak', 3.8],
    [-7.5, 7.6, 'maple', 3.6],
    [7.4, 7.8, 'maple', 4.0], // Iconic Autumn Maple right beside Lv.1 Fishing Pier!
    [12.5, 8.0, 'oak', 3.7],
  ],
  lanterns: [
    [-7.0, -7.2],
    [1.8, -7.2],
    [9.5, -7.2],
    [-5.2, 1.4],
    [4.4, 1.4],
    [2.4, 7.8],
  ],
  bushes: [
    [-3.2, -3.5],
    [3.2, -3.5],
    [-3.2, 4.9],
    [3.2, 4.9],
    [-11.0, 8.4],
    [9.8, 8.8],
  ],
  wells: [[-4.8, 6.8]],
  hiddenLoot: [
    { id: 'f_loot_1', x: -16.0, z: -7.2, gold: 45, herb: 'sunleaf', label: { 'zh-TW': '藏在楓樹下的星光草袋', en: 'Hidden Sunleaf Pouch', ja: '隠された朝露草袋' } },
    { id: 'f_loot_2', x: 16.2, z: -7.4, gold: 65, herb: 'star_salt', label: { 'zh-TW': '銀行後巷遺落錢袋', en: 'Alleyway Coin Stash', ja: '裏路地のコイン袋' } },
    { id: 'f_loot_3', x: -10.5, z: 8.6, gold: 55, herb: 'moonmoss', label: { 'zh-TW': '河岸石縫月光苔寶箱', en: 'Riverside Moonmoss Chest', ja: '河畔の月光苔宝箱' } },
  ],
};

const IMPERIAL_LAYOUT: TownLayoutV31 = {
  ...FOREST_LAYOUT,
  archetype: 'imperial',
  spawn: { x: 0.0, z: 4.5 },
  skyHex: '#181438',
  fogHex: '#231c4e',
  groundColors: ['#5b5d72', '#4b4e63', '#8a8ca8'], // Grand Imperial Marble Cobbles!
  roadColors: ['#4c2875', '#3e1e63', '#facc15'], // Royal Violet-Gold Carpet Boulevard!
  waterHex: '#2563eb',
  waterZ: 13.5,
  particleHex: '#fde047', // Golden Imperial Stardust!
  getGroundY: (x: number, z: number) => {
    if (z <= -5.5) return 2.0; // Royal Academy & Bank Grand Upper Plaza
    if (z <= -3.0 && Math.abs(x) <= 4.0) return ((-3.0 - z) / 2.5) * 2.0;
    return z < -4.2 ? 2.0 : 0.0;
  },
  hotspots: [
    ...FOREST_LAYOUT.hotspots.filter((h) => h.id !== 'gathering'),
    {
      id: 'academy',
      x: -12.5,
      z: 6.2,
      radius: 2.8,
      icon: '🏛️',
      color: '#C084FC',
      kind: 'academy',
      label: { 'zh-TW': '王都魔法學院（帝都限定）', en: 'Imperial Magic Academy', ja: '王都魔法学院' },
      buildingFile: 'bld_guild_hall.png',
      buildingScale: 5.0,
    },
  ],
  hiddenLoot: [
    { id: 'i_loot_1', x: -16.5, z: 8.0, gold: 120, herb: 'voidcrystal', label: { 'zh-TW': '學院密藏虛空結晶', en: 'Academy Void Crystal', ja: '学院秘蔵の虚空結晶' } },
    { id: 'i_loot_2', x: 16.0, z: -7.5, gold: 140, herb: 'star_salt', label: { 'zh-TW': '王室噴泉金幣盒', en: 'Royal Fountain Coffer', ja: '王室噴水の金貨箱' } },
  ],
};

const HARBOR_LAYOUT: TownLayoutV31 = {
  ...FOREST_LAYOUT,
  archetype: 'harbor',
  spawn: { x: 0.0, z: 3.5 },
  skyHex: '#0f2942',
  fogHex: '#153a5b',
  groundColors: ['#6e5842', '#5c4835', '#8c7258'], // Wooden Harbor Boardwalks!
  roadColors: ['#8c6d4f', '#7a5d41', '#b08e6b'],
  waterHex: '#0284c7',
  waterZ: 9.8, // Wider sparkling ocean bay!
  particleHex: '#bae6fd', // Sea mist sparkles
  getGroundY: (_x: number, z: number) => (z <= -5.5 ? 1.4 : 0.0),
  hotspots: [
    ...FOREST_LAYOUT.hotspots.filter((h) => h.id !== 'gathering'),
    {
      id: 'caravan',
      x: -11.5,
      z: 6.0,
      radius: 2.8,
      icon: '🐪',
      color: '#FACC15',
      kind: 'caravan',
      label: { 'zh-TW': '跨海商隊碼頭', en: 'Harbor Trade Caravan', ja: '海港交易キャラバン' },
      buildingFile: 'prop_market_stall.png',
      buildingScale: 3.6,
    },
  ],
  hiddenLoot: [
    { id: 'h_loot_1', x: -16.0, z: 7.4, gold: 95, herb: 'star_salt', label: { 'zh-TW': '海港漂流晶鹽箱', en: 'Drifted Astral Salt Crate', ja: '漂着した星穹晶塩箱' } },
    { id: 'h_loot_2', x: 14.5, z: 7.6, gold: 85, herb: 'frostcap', label: { 'zh-TW': '燈塔底霜帽菇叢', en: 'Lighthouse Frostcap', ja: '灯台下の霜笠茸' } },
  ],
};

export function getTownLayoutV31(townId: TownId): TownLayoutV31 {
  const arch = getTownArchetype(townId);
  if (arch === 'imperial') return IMPERIAL_LAYOUT;
  if (arch === 'harbor') return HARBOR_LAYOUT;
  return FOREST_LAYOUT;
}
