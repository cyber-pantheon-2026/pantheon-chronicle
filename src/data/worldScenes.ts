/**
 * Pantheon Chronicle — Connected Multi-Scene World Definitions & MapleStory-Style World Map
 * 4 interconnected walkable 2.5D scenes:
 *   1. home (旅人自宅室內) <-> exits right outside Home Cottage front door in starlight_town!
 *   2. starlight_town (星光主城) <-> East Gate -> emerald_outskirts, West Carriage -> aurelia_capital
 *   3. emerald_outskirts (翡翠郊野) <-> Forest trails, stairs, gathering, Dungeon Entrance Portal!
 *   4. aurelia_capital (星輝王都 · 魔法學院) <-> Grand square, Magic Academy, Royal Bank, Noble Guild!
 */
import type { AlchemyIngredientId, Locale } from '../types';
import type { CircleObstacle, RectObstacle } from '../engine/navGrid';

export type WorldSceneId =
  | 'home'
  | 'starlight_town'
  | 'emerald_outskirts'
  | 'aurelia_capital';

export type SceneHotspotKind =
  | 'home_door'
  | 'alchemy'
  | 'guild'
  | 'market'
  | 'bank'
  | 'academy'
  | 'caravan'
  | 'fishing'
  | 'blacksmith'
  | 'tavern'
  | 'gathering'
  | 'dungeon_portal'
  | 'portal_scene';

export interface SceneHotspotDef {
  id: string;
  x: number;
  z: number;
  radius: number;
  icon: string;
  color: string;
  kind: SceneHotspotKind;
  label: Record<Locale, string>;
  buildingFile?: string;
  buildingScale?: number;
  /** Exact coordinate where the player spawns when EXITING this building or arriving through this portal */
  exitSpawn: { x: number; z: number };
  /** Target scene when kind === 'portal_scene' */
  targetScene?: WorldSceneId;
  /** Spawn point in the target scene */
  targetSpawn?: { x: number; z: number };
  /** Optional collision footprint behind the door so player walks around buildings cleanly */
  footprint?: { halfW: number; halfD: number; offsetZ?: number };
}

export interface WanderingNpcDef {
  id: string;
  x: number;
  z: number;
  /** Optional 4-dir walk sheet under public/assets/sprites/<walkSheet> */
  walkSheet?: string;
  /** Fallback static HD-2D sprite under public/assets/hd2d/<fallbackFile> */
  fallbackFile: string;
  name: Record<Locale, string>;
  role: Record<Locale, string>;
  lines: Record<Locale, string[]>;
  patrolRadius: number;
  actionKind?: SceneHotspotKind;
  actionLabel?: Record<Locale, string>;
}

export interface HiddenLootDef {
  id: string;
  x: number;
  z: number;
  gold: number;
  herb?: AlchemyIngredientId;
  label: Record<Locale, string>;
}

export interface StairDef {
  x: number;
  zStart: number;
  zEnd: number;
  width: number;
  yStart: number;
  yEnd: number;
  steps: number;
}

export interface WorldSceneDef {
  id: Exclude<WorldSceneId, 'home'>;
  name: Record<Locale, string>;
  subtitle: Record<Locale, string>;
  worldW: number;
  worldD: number;
  minZ: number;
  maxZ: number;
  defaultSpawn: { x: number; z: number };
  skyHex: string;
  fogHex: string;
  groundColors: [string, string, string];
  roadColors: [string, string, string];
  waterHex: string;
  waterZ: number;
  hasWater: boolean;
  particleHex: string;
  terraces: Array<{ zMin: number; zMax: number; y: number }>;
  stairs: StairDef[];
  hotspots: SceneHotspotDef[];
  npcs: WanderingNpcDef[];
  trees: Array<[number, number, 'maple' | 'oak', number]>;
  lanterns: Array<[number, number]>;
  bushes: Array<[number, number]>;
  wells: Array<[number, number]>;
  hiddenLoot: HiddenLootDef[];
  getGroundY: (x: number, z: number) => number;
}

export interface WorldMapNodeDef {
  id: WorldSceneId;
  mapX: number; // 0..100 %
  mapY: number; // 0..100 %
  icon: string;
  accent: string;
  hasDungeon?: boolean;
  name: Record<Locale, string>;
  desc: Record<Locale, string>;
  facilities: Record<Locale, string[]>;
}

export const WORLD_MAP_NODES: WorldMapNodeDef[] = [
  {
    id: 'aurelia_capital',
    mapX: 18,
    mapY: 42,
    icon: '🏛️',
    accent: '#C084FC',
    name: { 'zh-TW': '星輝王都 · 魔法學院', en: 'Aurelia Royal Capital', ja: '星輝王都・魔法学院' },
    desc: {
      'zh-TW': '王室大理石廣場與魔法學院所在地，匯聚王室銀行、貴族商會與跨國商隊。',
      en: 'Grand marble capital housing the Magic Academy, Royal Bank, and Noble Trade Guild.',
      ja: '王室大理石広場と魔法学院、王室銀行が集う大都市。',
    },
    facilities: {
      'zh-TW': ['王都魔法學院', '王室銀行與莊園', '跨海商隊', '王都商店街'],
      en: ['Magic Academy', 'Royal Bank', 'Trade Caravan', 'Royal Market'],
      ja: ['魔法学院', '王室銀行', '交易キャラバン', '王都商店街'],
    },
  },
  {
    id: 'home',
    mapX: 46,
    mapY: 22,
    icon: '🏡',
    accent: '#FDE047',
    name: { 'zh-TW': '旅人自宅', en: 'Traveler’s Home', ja: '旅人の自宅' },
    desc: {
      'zh-TW': '溫暖的星界小屋，可休息恢復至隔日 09:00 AM、使用居家鍊金台與整理裝備。',
      en: 'Cozy sanctuary to rest until 09:00 AM, brew at the home table, and organize gear.',
      ja: '翌朝09:00まで休める温かい自宅。錬金台や装備整理も可能。',
    },
    facilities: {
      'zh-TW': ['溫暖床鋪', '居家鍊金台', '裝備衣櫃'],
      en: ['Cozy Bed', 'Home Alchemy', 'Wardrobe'],
      ja: ['ベッド', '自宅錬金台', '衣装ダンス'],
    },
  },
  {
    id: 'starlight_town',
    mapX: 50,
    mapY: 56,
    icon: '🌟',
    accent: '#38BDF8',
    name: { 'zh-TW': '星光主城', en: 'Starlight Town', ja: '星光の主城' },
    desc: {
      'zh-TW': '依山傍河的三層立體城鎮：冒險家與商道公會、鍊金工坊、每日商店街、鐵匠鋪、酒館與河畔釣魚碼頭一應俱全。',
      en: 'Three-tiered riverside hub featuring Guild Hall, Alchemy Lab, Market, Forge, Tavern, and Fishing Pier.',
      ja: 'ギルド・錬金工房・商店街・鍛冶屋・酒場・釣り桟橋が揃う三層構造の拠点街。',
    },
    facilities: {
      'zh-TW': ['旅人自宅入口', '商道與冒險家公會', '星界鍊金工坊', '每日商店街', '鐵匠鋪', '星光酒館', '河畔釣魚碼頭'],
      en: ['Home Cottage', 'Adventurer & Commerce Guild', 'Alchemy Lab', 'Daily Market', 'Blacksmith', 'Tavern', 'Fishing Pier'],
      ja: ['自宅入口', '冒険者・商道ギルド', '錬金工房', '商店街', '鍛冶屋', '星光酒場', '釣り桟橋'],
    },
  },
  {
    id: 'emerald_outskirts',
    mapX: 82,
    mapY: 52,
    icon: '🌲',
    accent: '#4ADE80',
    hasDungeon: true,
    name: { 'zh-TW': '翡翠郊野 · 地下城入口', en: 'Emerald Outskirts & Dungeon', ja: '翡翠の郊外・迷宮入口' },
    desc: {
      'zh-TW': '林蔭丘陵與星光遺跡交織的野外地帶，可採集珍稀藥草並直接踏入 3D 地下城傳送門！',
      en: 'Forested hills with stone stairs, rare herb groves, wandering scouts, and the 3D Dungeon Entrance Portal.',
      ja: '希少薬草の採集地と3Dダンジョン入口ポータルがある緑豊かな郊外。',
    },
    facilities: {
      'zh-TW': ['⚔️ 3D 地下城傳送門', '🌿 崖邊採藥採礦點', '🧭 秘境尋寶點'],
      en: ['⚔️ 3D Dungeon Portal', '🌿 Herb & Ore Grove', '🧭 Hidden Treasure'],
      ja: ['⚔️ 3Dダンジョン入口', '🌿 薬草・鉱石採集', '🧭 隠し宝箱'],
    },
  },
];

export const WORLD_MAP_EDGES: Array<{ from: WorldSceneId; to: WorldSceneId; label: Record<Locale, string> }> = [
  { from: 'home', to: 'starlight_town', label: { 'zh-TW': '自宅前門', en: 'Front Door', ja: '玄関' } },
  { from: 'aurelia_capital', to: 'starlight_town', label: { 'zh-TW': '王都大道', en: 'Royal Road', ja: '王都街道' } },
  { from: 'starlight_town', to: 'emerald_outskirts', label: { 'zh-TW': '東門林道', en: 'East Forest Gate', ja: '東門林道' } },
];

function makeHeightResolver(terraces: Array<{ zMin: number; zMax: number; y: number }>, stairs: StairDef[]) {
  return (x: number, z: number): number => {
    for (const st of stairs) {
      if (Math.abs(x - st.x) <= st.width * 0.5 && z >= st.zStart && z <= st.zEnd) {
        const t = (z - st.zStart) / Math.max(0.001, st.zEnd - st.zStart);
        return st.yStart + (st.yEnd - st.yStart) * t;
      }
    }
    for (const tr of terraces) {
      if (z >= tr.zMin && z <= tr.zMax) return tr.y;
    }
    return 0;
  };
}

// ── 1. STARLIGHT TOWN (星光主城) ──
const STARLIGHT_TERRACES = [
  { zMin: -18, zMax: -5.2, y: 2.2 },
  { zMin: -5.2, zMax: 3.4, y: 1.1 },
  { zMin: 3.4, zMax: 16, y: 0.0 },
];
const STARLIGHT_STAIRS: StairDef[] = [
  { x: 0, zStart: -5.6, zEnd: -3.4, width: 4.8, yStart: 2.2, yEnd: 1.1, steps: 5 },
  { x: 0, zStart: 3.0, zEnd: 5.2, width: 4.8, yStart: 1.1, yEnd: 0.0, steps: 5 },
];

const STARLIGHT_TOWN: WorldSceneDef = {
  id: 'starlight_town',
  name: { 'zh-TW': '星光主城', en: 'Starlight Town', ja: '星光の主城' },
  subtitle: { 'zh-TW': '冒險與鍊金商道的起點', en: 'Hub of Guilds, Alchemy & Trade', ja: '冒険と錬金商道の拠点' },
  worldW: 44,
  worldD: 34,
  minZ: -12.6,
  maxZ: 10.6,
  defaultSpawn: { x: -11.5, z: -8.0 },
  skyHex: '#1b2942',
  fogHex: '#233452',
  groundColors: ['#446934', '#37582a', '#82a650'],
  roadColors: ['#7d5e41', '#694d34', '#9c7a56'],
  waterHex: '#1a7d80',
  waterZ: 12.8,
  hasWater: true,
  particleHex: '#fb923c',
  terraces: STARLIGHT_TERRACES,
  stairs: STARLIGHT_STAIRS,
  getGroundY: makeHeightResolver(STARLIGHT_TERRACES, STARLIGHT_STAIRS),
  hotspots: [
    {
      id: 'home_door',
      x: -11.5,
      z: -10.5,
      radius: 2.5,
      icon: '🏡',
      color: '#FDE047',
      kind: 'home_door',
      label: { 'zh-TW': '旅人自宅（進入室內）', en: 'Traveler’s Home', ja: '旅人の自宅' },
      buildingFile: 'bld_home_cottage.png',
      buildingScale: 4.3,
      exitSpawn: { x: -11.5, z: -8.0 },
      footprint: { halfW: 1.8, halfD: 1.2, offsetZ: -1.3 },
    },
    {
      id: 'guild',
      x: -3.2,
      z: -10.6,
      radius: 2.6,
      icon: '🏅',
      color: '#FACC15',
      kind: 'guild',
      label: { 'zh-TW': '商道與冒險家公會', en: 'Adventurer & Commerce Guild', ja: '冒険者・商道ギルド' },
      buildingFile: 'bld_guild_hall.png',
      buildingScale: 4.8,
      exitSpawn: { x: -3.2, z: -8.0 },
      footprint: { halfW: 2.0, halfD: 1.3, offsetZ: -1.4 },
    },
    {
      id: 'alchemy',
      x: 5.2,
      z: -10.6,
      radius: 2.6,
      icon: '⚗️',
      color: '#C084FC',
      kind: 'alchemy',
      label: { 'zh-TW': '星界鍊金工坊', en: 'Alchemy Guild Lab', ja: '星界錬金工房' },
      buildingFile: 'bld_alchemy_shop.png',
      buildingScale: 4.5,
      exitSpawn: { x: 5.2, z: -8.0 },
      footprint: { halfW: 1.9, halfD: 1.2, offsetZ: -1.3 },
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
      exitSpawn: { x: 13.0, z: -8.0 },
      footprint: { halfW: 1.9, halfD: 1.2, offsetZ: -1.3 },
    },
    {
      id: 'market',
      x: -9.5,
      z: -0.8,
      radius: 2.6,
      icon: '🛒',
      color: '#FDE047',
      kind: 'market',
      label: { 'zh-TW': '每日商店街', en: 'Daily Market', ja: '日替わり商店街' },
      buildingFile: 'prop_market_stall.png',
      buildingScale: 3.4,
      exitSpawn: { x: -9.5, z: 1.4 },
      footprint: { halfW: 1.4, halfD: 0.9, offsetZ: -1.0 },
    },
    {
      id: 'blacksmith',
      x: 6.2,
      z: -1.0,
      radius: 2.6,
      icon: '🔨',
      color: '#F97316',
      kind: 'blacksmith',
      label: { 'zh-TW': '鐵匠鋪打鐵', en: 'Blacksmith Forge', ja: '鍛冶屋' },
      buildingFile: 'bld_smithy.png',
      buildingScale: 4.4,
      exitSpawn: { x: 6.2, z: 1.4 },
      footprint: { halfW: 1.9, halfD: 1.1, offsetZ: -1.2 },
    },
    {
      id: 'tavern',
      x: 13.2,
      z: -0.8,
      radius: 2.6,
      icon: '🍳',
      color: '#FB7185',
      kind: 'tavern',
      label: { 'zh-TW': '星光酒館', en: 'Starlight Tavern', ja: '星光酒場' },
      buildingFile: 'bld_tavern.png',
      buildingScale: 4.5,
      exitSpawn: { x: 13.2, z: 1.4 },
      footprint: { halfW: 1.9, halfD: 1.1, offsetZ: -1.2 },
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
      exitSpawn: { x: 4.2, z: 8.2 },
    },
    {
      id: 'portal_west_capital',
      x: -18.0,
      z: 1.4,
      radius: 2.7,
      icon: '🏛️',
      color: '#C084FC',
      kind: 'portal_scene',
      targetScene: 'aurelia_capital',
      targetSpawn: { x: 0.0, z: 8.4 },
      exitSpawn: { x: -15.2, z: 1.4 },
      label: { 'zh-TW': '西門馬車 → 星輝王都', en: 'West Gate → Royal Capital', ja: '西門 → 星輝王都' },
    },
    {
      id: 'portal_east_outskirts',
      x: 18.0,
      z: 6.6,
      radius: 2.8,
      icon: '🌲',
      color: '#4ADE80',
      kind: 'portal_scene',
      targetScene: 'emerald_outskirts',
      targetSpawn: { x: -15.0, z: 6.5 },
      exitSpawn: { x: 15.2, z: 6.6 },
      label: { 'zh-TW': '東門林道 → 翡翠郊野與地下城', en: 'East Gate → Emerald Outskirts', ja: '東門 → 翡翠の郊外' },
    },
  ],
  npcs: [
    {
      id: 'npc_guild_master',
      x: -2.0,
      z: -7.5,
      walkSheet: 'npc_guard_walk_4dir.png',
      fallbackFile: 'npc_guild_master.png',
      name: { 'zh-TW': '公會長・亞瑟', en: 'Guild Master Arthur', ja: 'ギルド長アーサー' },
      role: { 'zh-TW': '冒險家公會分部長', en: 'Adventurers’ Guild', ja: '冒険者ギルド長' },
      patrolRadius: 5.5,
      lines: {
        'zh-TW': [
          '歡迎來到星光主城！按 [1] 可啟動「星光探索」找出隱藏草藥與寶箱，按 [F] 即可與我互動喔。',
          '從東門林道走去「翡翠郊野」就能直接挑戰 3D 地下城傳送門！',
        ],
        en: [
          'Welcome to Starlight Town! Press [1] for Starlight Radar and [F] to interact.',
          'Walk through the East Gate to Emerald Outskirts to reach the 3D Dungeon Portal!',
        ],
        ja: [
          '星光の主城へようこそ！[1]キーで星光探索、[F]キーで会話・施設利用ができます。',
          '東門から翡翠の郊外へ出れば3Dダンジョン入口へ到達できます！',
        ],
      },
      actionKind: 'guild',
      actionLabel: { 'zh-TW': '開啟商道與冒險家公會', en: 'Open Guild', ja: 'ギルドを開く' },
    },
    {
      id: 'npc_merchant',
      x: -7.2,
      z: 1.4,
      walkSheet: 'npc_merchant_walk_4dir.png',
      fallbackFile: 'npc_merchant.png',
      name: { 'zh-TW': '行腳商・米洛', en: 'Merchant Milo', ja: '行商人ミロ' },
      role: { 'zh-TW': '每日商店街聯絡人', en: 'Market Coordinator', ja: '商店街案内人' },
      patrolRadius: 6.0,
      lines: {
        'zh-TW': [
          '每日商店街就在我身後！今天物價隨世界局勢浮動，別忘了喊價省金幣喔！',
          '如果想學更高階的藥水與商道課程，可以從西門前往「星輝王都」！',
        ],
        en: [
          'The Daily Market is right behind me! Prices fluctuate with world events — haggle smart!',
          'Head out the West Gate to Aurelia Royal Capital for the Magic Academy & Bank!',
        ],
        ja: [
          '日替わり商店街はすぐそこです！交渉で素材を安く買いましょう！',
          '西門から星輝王都へ行けば魔法学院も利用できますよ。',
        ],
      },
      actionKind: 'market',
      actionLabel: { 'zh-TW': '進入每日商店街', en: 'Visit Daily Market', ja: '商店街へ' },
    },
    {
      id: 'npc_alchemist',
      x: 5.8,
      z: -7.5,
      walkSheet: 'npc_alchemist_walk_4dir.png',
      fallbackFile: 'npc_tavern_keeper.png',
      name: { 'zh-TW': '鍊金師・薇拉', en: 'Alchemist Vera', ja: '錬金術師ヴェラ' },
      role: { 'zh-TW': '星界鍊金工坊導師', en: 'Alchemy Guild Mentor', ja: '錬金工房導師' },
      patrolRadius: 5.0,
      lines: {
        'zh-TW': [
          '走進星界鍊金工坊按 [F] 就能展開鍊金地圖煉製秘藥！',
          '加盟鍊金工會後，還能在技能列 [5] 解鎖「隨身鍊金釜」，隨時隨地開煉喔！',
        ],
        en: [
          'Step up to the Alchemy Lab and press [F] to brew elixirs on the Alchemy Map!',
          'Join the Alchemist Guild to unlock Pocket Cauldron on hotkey [5] anywhere!',
        ],
        ja: [
          '錬金工房の前で[F]を押すと錬金地図を開けますよ！',
          '錬金ギルドに加盟すると[5]キーでどこでも携帯錬金釜が使えます。',
        ],
      },
      actionKind: 'alchemy',
      actionLabel: { 'zh-TW': '進入星界鍊金工坊', en: 'Open Alchemy Lab', ja: '錬金工房へ' },
    },
    {
      id: 'npc_villager',
      x: 1.5,
      z: 6.5,
      walkSheet: 'npc_villager_walk_4dir.png',
      fallbackFile: 'npc_blacksmith.png',
      name: { 'zh-TW': '釣客・阿凱', en: 'Angler Kai', ja: '釣り人カイ' },
      role: { 'zh-TW': '河畔常客', en: 'Riverside Regular', ja: '河畔の常連' },
      patrolRadius: 6.0,
      lines: {
        'zh-TW': [
          '按 [Z] 可以優雅切換走路和奔跑模式，上下高台要記得走中央石階喔！',
          '旁邊碼頭釣魚和鐵匠鋪打鐵都支援 [Space] 或 [F] 全鍵盤遊玩，超順手！',
        ],
        en: [
          'Press [Z] to toggle Walk/Run mode, and take the stone stairs between terraces!',
          'Fishing, Smithing & Tavern minigames all support [Space] or [F] on keyboard!',
        ],
        ja: [
          '[Z]キーで歩き/走り切替ができます。段差は中央の石段を使ってね！',
          '釣りや鍛冶ミニゲームは[Space]か[F]キーだけで遊べますよ！',
        ],
      },
      actionKind: 'fishing',
      actionLabel: { 'zh-TW': '前往河畔釣魚', en: 'Go Fishing', ja: '釣りをする' },
    },
  ],
  trees: [
    [-16.5, -9.2, 'maple', 4.1],
    [17.5, -9.2, 'oak', 4.1],
    [-15.4, -1.6, 'oak', 3.9],
    [-3.8, 0.2, 'maple', 3.8],
    [17.4, 0.6, 'maple', 3.9],
    [-16.2, 6.2, 'oak', 3.9],
    [-7.5, 7.6, 'maple', 3.8],
    [7.4, 7.8, 'maple', 4.1],
    [12.4, 8.2, 'oak', 3.8],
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
    [-3.4, -3.6],
    [3.4, -3.6],
    [-3.4, 4.9],
    [3.4, 4.9],
    [-11.0, 8.4],
    [9.8, 8.8],
  ],
  wells: [[-4.8, 6.8]],
  hiddenLoot: [
    { id: 'st_loot_1', x: -15.4, z: -7.2, gold: 45, herb: 'sunleaf', label: { 'zh-TW': '楓樹下的星光草袋', en: 'Hidden Sunleaf Pouch', ja: '楓の下の朝露草袋' } },
    { id: 'st_loot_2', x: 16.0, z: -7.2, gold: 65, herb: 'star_salt', label: { 'zh-TW': '銀行後巷遺落錢袋', en: 'Alleyway Coin Stash', ja: '裏路地のコイン袋' } },
    { id: 'st_loot_3', x: -10.5, z: 8.4, gold: 55, herb: 'moonmoss', label: { 'zh-TW': '河岸月光苔寶箱', en: 'Riverside Moonmoss Chest', ja: '河畔の月光苔宝箱' } },
  ],
};

// ── 2. EMERALD OUTSKIRTS (翡翠郊野 + 地下城入口) ──
const OUTSKIRTS_TERRACES = [
  { zMin: -18, zMax: -3.2, y: 2.0 },
  { zMin: -3.2, zMax: 16, y: 0.0 },
];
const OUTSKIRTS_STAIRS: StairDef[] = [
  { x: 0, zStart: -3.6, zEnd: -1.0, width: 5.2, yStart: 2.0, yEnd: 0.0, steps: 6 },
];

const EMERALD_OUTSKIRTS: WorldSceneDef = {
  id: 'emerald_outskirts',
  name: { 'zh-TW': '翡翠郊野', en: 'Emerald Outskirts', ja: '翡翠の郊外' },
  subtitle: { 'zh-TW': '秘境森林與 3D 地下城入口', en: 'Wilderness Trails & Dungeon Gate', ja: '秘境の森と3Dダンジョン入口' },
  worldW: 44,
  worldD: 32,
  minZ: -12.2,
  maxZ: 10.4,
  defaultSpawn: { x: -15.0, z: 6.5 },
  skyHex: '#122b2f',
  fogHex: '#18373b',
  groundColors: ['#2f5a33', '#244728', '#68994f'],
  roadColors: ['#6e563d', '#5b4530', '#8d7052'],
  waterHex: '#0f766e',
  waterZ: 13.5,
  hasWater: true,
  particleHex: '#4ade80',
  terraces: OUTSKIRTS_TERRACES,
  stairs: OUTSKIRTS_STAIRS,
  getGroundY: makeHeightResolver(OUTSKIRTS_TERRACES, OUTSKIRTS_STAIRS),
  hotspots: [
    {
      id: 'dungeon_portal',
      x: 0.0,
      z: -8.6,
      radius: 3.1,
      icon: '⚔️',
      color: '#F43F5E',
      kind: 'dungeon_portal',
      label: { 'zh-TW': '星界深淵地下城入口（按 F 選擇層數）', en: 'Abyss Dungeon Portal (Press F)', ja: '星界ダンジョン入口（Fで選択）' },
      buildingFile: 'bld_guild_hall.png',
      buildingScale: 5.0,
      exitSpawn: { x: 0.0, z: -5.4 },
      footprint: { halfW: 2.1, halfD: 1.3, offsetZ: -1.5 },
    },
    {
      id: 'outskirts_gathering',
      x: -11.5,
      z: -7.2,
      radius: 2.8,
      icon: '🌿',
      color: '#4ADE80',
      kind: 'gathering',
      label: { 'zh-TW': '高地藥草與星礦脈', en: 'Highland Herb & Ore Grove', ja: '高地の薬草・鉱脈' },
      buildingFile: 'prop_flower_bush.png',
      buildingScale: 2.6,
      exitSpawn: { x: -10.0, z: -5.5 },
    },
    {
      id: 'outskirts_fishing',
      x: 11.5,
      z: 8.6,
      radius: 2.7,
      icon: '🎣',
      color: '#22D3EE',
      kind: 'fishing',
      label: { 'zh-TW': '翡翠溪谷秘釣點', en: 'Emerald Stream Fishing', ja: '翡翠渓谷の釣り場' },
      exitSpawn: { x: 10.5, z: 7.4 },
    },
    {
      id: 'portal_back_starlight',
      x: -17.8,
      z: 6.5,
      radius: 2.8,
      icon: '🌟',
      color: '#38BDF8',
      kind: 'portal_scene',
      targetScene: 'starlight_town',
      targetSpawn: { x: 15.2, z: 6.6 },
      exitSpawn: { x: -15.0, z: 6.5 },
      label: { 'zh-TW': '西返林道 → 星光主城', en: 'West Trail → Starlight Town', ja: '西の林道 → 星光の主城' },
    },
  ],
  npcs: [
    {
      id: 'npc_outskirts_scout',
      x: 4.5,
      z: -5.2,
      walkSheet: 'npc_guard_walk_4dir.png',
      fallbackFile: 'npc_guild_master.png',
      name: { 'zh-TW': '斥候隊長・里昂', en: 'Scout Captain Leon', ja: '斥候隊長レオン' },
      role: { 'zh-TW': '地下城前線守衛', en: 'Dungeon Gate Warden', ja: '迷宮前線守衛' },
      patrolRadius: 5.5,
      lines: {
        'zh-TW': [
          '正前方高台就是地下城傳送門！靠近按 [F] 即可直接選擇難度並進入 3D 地下城！',
          '記得多帶幾瓶鍊金回復藥水，裡頭的 Boss 可不好惹！',
        ],
        en: [
          'The 3D Dungeon Entrance Portal is right ahead! Press [F] to pick a floor and dive in!',
          'Pack some brewed healing potions before challenging higher ranks!',
        ],
        ja: [
          '正面の高台が3Dダンジョン入口だ！[F]キーで階層を選んで挑戦しよう！',
          '回復薬を忘れずに準備していくんだぞ！',
        ],
      },
      actionKind: 'dungeon_portal',
      actionLabel: { 'zh-TW': '檢視地下城入口', en: 'Open Dungeon Portal', ja: 'ダンジョン選択' },
    },
    {
      id: 'npc_outskirts_herbalist',
      x: -7.5,
      z: 3.5,
      walkSheet: 'npc_alchemist_walk_4dir.png',
      fallbackFile: 'npc_merchant.png',
      name: { 'zh-TW': '採藥旅人・艾莉', en: 'Herbalist Ellie', ja: '薬草旅人エリー' },
      role: { 'zh-TW': '野外採集家', en: 'Field Gatherer', ja: '薬草採集家' },
      patrolRadius: 6.0,
      lines: {
        'zh-TW': [
          '順著中央石階爬上北面高地，左邊就有豐富的星界藥草與礦脈可以採集喔！',
        ],
        en: ['Climb the central stone stairs to reach the highland herb & ore grove on the left!'],
        ja: ['中央の石段を登った左側に希少な薬草と鉱脈がありますよ！'],
      },
      actionKind: 'gathering',
      actionLabel: { 'zh-TW': '採集藥草與礦脈', en: 'Gather Herbs', ja: '採集する' },
    },
  ],
  trees: [
    [-16.0, -9.2, 'oak', 4.3],
    [-6.0, -9.6, 'maple', 4.1],
    [7.2, -9.4, 'oak', 4.2],
    [15.8, -8.5, 'maple', 4.3],
    [-14.0, 0.8, 'maple', 4.0],
    [-4.8, 3.2, 'oak', 4.0],
    [5.6, 2.8, 'maple', 4.2],
    [15.4, 2.2, 'oak', 4.1],
    [-6.5, 8.0, 'maple', 3.9],
    [3.8, 8.2, 'oak', 3.9],
  ],
  lanterns: [[-2.8, -3.5], [2.8, -3.5], [-12.0, 6.2], [6.5, 6.2]],
  bushes: [[-8.5, -5.0], [9.0, -5.2], [-10.0, 4.5], [9.5, 5.0]],
  wells: [[10.2, -6.2]],
  hiddenLoot: [
    { id: 'out_loot_1', x: 13.5, z: -6.5, gold: 85, herb: 'emberroot', label: { 'zh-TW': '遺跡石堆下的熾焰根', en: 'Ruins Emberroot Cache', ja: '遺跡の熾炎根' } },
    { id: 'out_loot_2', x: -3.2, z: 7.4, gold: 70, herb: 'windbloom', label: { 'zh-TW': '林蔭寶箱與疾風花', en: 'Forest Windbloom Chest', ja: '森の疾風花宝箱' } },
  ],
};

// ── 3. AURELIA ROYAL CAPITAL / MAGIC ACADEMY (星輝王都 · 魔法學院) ──
const CAPITAL_TERRACES = [
  { zMin: -18, zMax: -4.4, y: 2.0 },
  { zMin: -4.4, zMax: 16, y: 0.0 },
];
const CAPITAL_STAIRS: StairDef[] = [
  { x: 0, zStart: -4.8, zEnd: -2.0, width: 6.0, yStart: 2.0, yEnd: 0.0, steps: 6 },
];

const AURELIA_CAPITAL: WorldSceneDef = {
  id: 'aurelia_capital',
  name: { 'zh-TW': '星輝王都 · 魔法學院', en: 'Aurelia Royal Capital', ja: '星輝王都・魔法学院' },
  subtitle: { 'zh-TW': '王室廣場、魔法學院與貴族銀行', en: 'Grand Square, Academy & Royal Bank', ja: '王室広場・魔法学院・王室銀行' },
  worldW: 44,
  worldD: 32,
  minZ: -12.4,
  maxZ: 10.6,
  defaultSpawn: { x: 0.0, z: 8.4 },
  skyHex: '#181438',
  fogHex: '#241c4e',
  groundColors: ['#5b5d72', '#4b4e63', '#8a8ca8'],
  roadColors: ['#4c2875', '#3e1e63', '#facc15'],
  waterHex: '#2563eb',
  waterZ: 14.0,
  hasWater: false,
  particleHex: '#fde047',
  terraces: CAPITAL_TERRACES,
  stairs: CAPITAL_STAIRS,
  getGroundY: makeHeightResolver(CAPITAL_TERRACES, CAPITAL_STAIRS),
  hotspots: [
    {
      id: 'capital_academy',
      x: 0.0,
      z: -9.6,
      radius: 3.0,
      icon: '🎓',
      color: '#C084FC',
      kind: 'academy',
      label: { 'zh-TW': '王都魔法學院', en: 'Royal Magic Academy', ja: '王都魔法学院' },
      buildingFile: 'bld_guild_hall.png',
      buildingScale: 5.2,
      exitSpawn: { x: 0.0, z: -6.5 },
      footprint: { halfW: 2.2, halfD: 1.4, offsetZ: -1.4 },
    },
    {
      id: 'capital_bank',
      x: 11.5,
      z: -9.2,
      radius: 2.7,
      icon: '🏦',
      color: '#34D399',
      kind: 'bank',
      label: { 'zh-TW': '王室中央銀行', en: 'Royal Central Bank', ja: '王室中央銀行' },
      buildingFile: 'bld_bank.png',
      buildingScale: 4.7,
      exitSpawn: { x: 11.5, z: -6.5 },
      footprint: { halfW: 2.0, halfD: 1.3, offsetZ: -1.3 },
    },
    {
      id: 'capital_alchemy',
      x: -11.5,
      z: -9.2,
      radius: 2.7,
      icon: '⚗️',
      color: '#A855F7',
      kind: 'alchemy',
      label: { 'zh-TW': '王室鍊金研究所', en: 'Royal Alchemy Institute', ja: '王室錬金研究所' },
      buildingFile: 'bld_alchemy_shop.png',
      buildingScale: 4.6,
      exitSpawn: { x: -11.5, z: -6.5 },
      footprint: { halfW: 1.9, halfD: 1.2, offsetZ: -1.3 },
    },
    {
      id: 'capital_caravan',
      x: -12.0,
      z: 2.6,
      radius: 2.7,
      icon: '🐪',
      color: '#FACC15',
      kind: 'caravan',
      label: { 'zh-TW': '跨國商隊總站', en: 'Imperial Caravan Terminal', ja: '国際キャラバン総駅' },
      buildingFile: 'prop_market_stall.png',
      buildingScale: 3.6,
      exitSpawn: { x: -10.5, z: 4.6 },
      footprint: { halfW: 1.5, halfD: 1.0, offsetZ: -1.0 },
    },
    {
      id: 'capital_market',
      x: 12.0,
      z: 2.6,
      radius: 2.7,
      icon: '🛒',
      color: '#FDE047',
      kind: 'market',
      label: { 'zh-TW': '王都貴族商店街', en: 'Noble District Market', ja: '王都貴族商店街' },
      buildingFile: 'prop_market_stall.png',
      buildingScale: 3.6,
      exitSpawn: { x: 10.5, z: 4.6 },
      footprint: { halfW: 1.5, halfD: 1.0, offsetZ: -1.0 },
    },
    {
      id: 'portal_south_starlight',
      x: 0.0,
      z: 10.0,
      radius: 2.8,
      icon: '🌟',
      color: '#38BDF8',
      kind: 'portal_scene',
      targetScene: 'starlight_town',
      targetSpawn: { x: -15.2, z: 1.4 },
      exitSpawn: { x: 0.0, z: 8.2 },
      label: { 'zh-TW': '南門大道 → 返回星光主城', en: 'South Gate → Starlight Town', ja: '南門 → 星光の主城へ' },
    },
  ],
  npcs: [
    {
      id: 'npc_capital_dean',
      x: -4.2,
      z: -6.2,
      walkSheet: 'npc_alchemist_walk_4dir.png',
      fallbackFile: 'npc_guild_master.png',
      name: { 'zh-TW': '學院導師・塞蕾絲', en: 'Dean Celeste', ja: '学院導師セレス' },
      role: { 'zh-TW': '王都魔法學院', en: 'Magic Academy Dean', ja: '王都魔法学院' },
      patrolRadius: 5.5,
      lines: {
        'zh-TW': [
          '歡迎蒞臨星輝王都！修習魔法學院課程可永久強化魔力、戰力並解鎖高階鍊金星圖！',
        ],
        en: ['Welcome to Aurelia Capital! Academy courses permanently boost Magic, ATK, and Alchemy lore!'],
        ja: ['星輝王都へようこそ！魔法学院の講義で魔力や戦力を永続強化できますよ！'],
      },
      actionKind: 'academy',
      actionLabel: { 'zh-TW': '進入王都魔法學院', en: 'Enter Academy', ja: '魔法学院へ' },
    },
    {
      id: 'npc_capital_guard',
      x: 5.5,
      z: 3.5,
      walkSheet: 'npc_guard_walk_4dir.png',
      fallbackFile: 'npc_blacksmith.png',
      name: { 'zh-TW': '王城近衛・凱爾', en: 'Royal Guard Kyle', ja: '王城近衛カイル' },
      role: { 'zh-TW': '王室廣場守衛', en: 'Royal Guard', ja: '王城近衛' },
      patrolRadius: 6.0,
      lines: {
        'zh-TW': [
          '王都中央銀行提供每日 2% 利息存款與商隊貸款，善用資金週轉就能快速致富！',
        ],
        en: ['The Royal Bank offers 2% daily deposit interest and merchant loans for expansion!'],
        ja: ['王室中央銀行では日利2%の預金や商隊ローンが利用できます！'],
      },
      actionKind: 'bank',
      actionLabel: { 'zh-TW': '前往王室銀行', en: 'Visit Royal Bank', ja: '王室銀行へ' },
    },
  ],
  trees: [
    [-16.8, -8.5, 'maple', 4.0],
    [16.8, -8.5, 'maple', 4.0],
    [-16.5, 6.2, 'oak', 3.9],
    [16.5, 6.2, 'oak', 3.9],
    [-6.2, 5.0, 'maple', 3.7],
    [6.2, 5.0, 'maple', 3.7],
  ],
  lanterns: [[-4.5, -6.2], [4.5, -6.2], [-5.2, 1.5], [5.2, 1.5], [-4.0, 7.6], [4.0, 7.6]],
  bushes: [[-4.2, -3.5], [4.2, -3.5], [-8.8, 7.2], [8.8, 7.2]],
  wells: [[0.0, 3.2]],
  hiddenLoot: [
    { id: 'cap_loot_1', x: -15.2, z: -6.2, gold: 120, herb: 'voidcrystal', label: { 'zh-TW': '學院密藏虛空結晶', en: 'Academy Void Crystal', ja: '学院の虚空結晶' } },
    { id: 'cap_loot_2', x: 15.2, z: 7.4, gold: 135, herb: 'star_salt', label: { 'zh-TW': '王室噴泉金幣盒', en: 'Royal Fountain Coffer', ja: '王室噴水の金貨箱' } },
  ],
};

export const WORLD_SCENES: Record<Exclude<WorldSceneId, 'home'>, WorldSceneDef> = {
  starlight_town: STARLIGHT_TOWN,
  emerald_outskirts: EMERALD_OUTSKIRTS,
  aurelia_capital: AURELIA_CAPITAL,
};

export function buildSceneObstacles(scene: WorldSceneDef): {
  rectObstacles: RectObstacle[];
  circleObstacles: CircleObstacle[];
} {
  const rectObstacles: RectObstacle[] = [];
  const circleObstacles: CircleObstacle[] = [];

  for (const hs of scene.hotspots) {
    if (hs.footprint) {
      rectObstacles.push({
        x: hs.x,
        z: hs.z + (hs.footprint.offsetZ ?? -1.2),
        halfW: hs.footprint.halfW,
        halfD: hs.footprint.halfD,
      });
    }
  }
  for (const [tx, tz] of scene.trees) {
    circleObstacles.push({ x: tx, z: tz, r: 0.85 });
  }
  for (const [wx, wz] of scene.wells) {
    circleObstacles.push({ x: wx, z: wz, r: 0.95 });
  }
  return { rectObstacles, circleObstacles };
}
