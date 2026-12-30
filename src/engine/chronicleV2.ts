import type {
  AdventurerRank,
  AlchemyIngredientId,
  BrewedPotion,
  DungeonRank,
  Locale,
  MaterialId,
  PotionEffectId,
  SaveState,
  TimeOfDay,
  TownId,
} from '../types';

// ═══════════════════════════════════════════════════════════════════════════════
// 1. STRICT DAILY SCHEDULE SYSTEM (09:00 AM -> 06:00 PM / 18:00)
// ═══════════════════════════════════════════════════════════════════════════════
export const DAY_START_MINUTE = 540; // 09:00 AM
export const DAY_END_MINUTE = 1080; // 18:00 (06:00 PM)

export const ACTION_TIME_COSTS = {
  notice_job: 150, // 2.5h
  dungeon: 180, // 3.0h
  alchemy: 60, // 1.0h
  caravan: 150, // 2.5h
  market_visit: 30, // 0.5h
  stroll: 60, // 1.0h
  outskirts: 90, // 1.5h
  shop_shift: 120, // 2.0h
  fishing: 60, // 1.0h
  home_activity: 60, // 1.0h
  noble_contract: 120, // 2.0h
} as const;

export type ActionTimeKey = keyof typeof ACTION_TIME_COSTS;

export function formatClock(minute: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.round(minute)));
  const h24 = Math.floor(clamped / 60);
  const m = clamped % 60;
  const suffix = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function formatDurationHours(minutes: number): string {
  const hrs = minutes / 60;
  return `${Number.isInteger(hrs) ? hrs : hrs.toFixed(1)}h`;
}

export function minuteToTimeOfDay(minute: number): TimeOfDay {
  if (minute < 720) return 'morning'; // 09:00 - 11:59
  if (minute < 900) return 'noon'; // 12:00 - 14:59
  if (minute < DAY_END_MINUTE) return 'evening'; // 15:00 - 17:59
  return 'night'; // 18:00+ (End of Day)
}

export function remainingMinutesToday(currentMinute: number): number {
  return Math.max(0, DAY_END_MINUTE - currentMinute);
}

export function canAffordTime(currentMinute: number, costMinutes: number): boolean {
  return currentMinute + costMinutes <= DAY_END_MINUTE;
}

export function consumeTime(currentMinute: number, costMinutes: number): {
  nextMinute: number;
  nextTimeOfDay: TimeOfDay;
  dayEnded: boolean;
} {
  const nextMinute = Math.min(DAY_END_MINUTE, currentMinute + costMinutes);
  const dayEnded = nextMinute >= DAY_END_MINUTE;
  return {
    nextMinute,
    nextTimeOfDay: minuteToTimeOfDay(nextMinute),
    dayEnded,
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// 2. ADVENTURER REGISTRATION & RANK SYSTEM (F -> E -> D -> C -> B -> A -> S)
// ═══════════════════════════════════════════════════════════════════════════════
export const ADVENTURER_RANKS: AdventurerRank[] = ['F', 'E', 'D', 'C', 'B', 'A', 'S'];

export interface RankExamDef {
  fromRank: AdventurerRank;
  toRank: AdventurerRank;
  reqMerit: number;
  reqFame: number;
  feeGold: number;
  rewardGold: number;
  title: Record<Locale, string>;
  unlocksDesc: Record<Locale, string>;
}

export const RANK_PROMOTIONS: RankExamDef[] = [
  {
    fromRank: 'F',
    toRank: 'E',
    reqMerit: 25,
    reqFame: 10,
    feeGold: 60,
    rewardGold: 120,
    title: { 'zh-TW': 'E 級鐵牌晉升考核', en: 'Rank E Iron-Tag Exam', ja: 'E級鉄札昇格試験' },
    unlocksDesc: { 'zh-TW': '解鎖 E 級公佈欄討伐與高階採集委託', en: 'Unlocks Rank E Notice Board bounties', ja: 'E級掲示板依頼を解放' },
  },
  {
    fromRank: 'E',
    toRank: 'D',
    reqMerit: 65,
    reqFame: 28,
    feeGold: 140,
    rewardGold: 260,
    title: { 'zh-TW': 'D 級青銅晉升考核', en: 'Rank D Bronze Exam', ja: 'D級青銅昇格試験' },
    unlocksDesc: { 'zh-TW': '解鎖 D 級地下城攻略資格與中階委託', en: 'Unlocks Rank D Dungeons & medium bounties', ja: 'D級ダンジョン挑戦権を解放' },
  },
  {
    fromRank: 'D',
    toRank: 'C',
    reqMerit: 130,
    reqFame: 60,
    feeGold: 280,
    rewardGold: 520,
    title: { 'zh-TW': 'C 級白銀晉升考核', en: 'Rank C Silver Exam', ja: 'C級白銀昇格試験' },
    unlocksDesc: { 'zh-TW': '解鎖 C 級地下城與貴族商隊護衛委託', en: 'Unlocks Rank C Dungeons & escort contracts', ja: 'C級ダンジョン＆護衛依頼を解放' },
  },
  {
    fromRank: 'C',
    toRank: 'B',
    reqMerit: 230,
    reqFame: 115,
    feeGold: 520,
    rewardGold: 950,
    title: { 'zh-TW': 'B 級黃金晉升考核', en: 'Rank B Gold Exam', ja: 'B級黄金昇格試験' },
    unlocksDesc: { 'zh-TW': '解鎖 B 級強敵地下城與領主特約', en: 'Unlocks Rank B Dungeons & Lord patronage', ja: 'B級迷宮＆領主特約を解放' },
  },
  {
    fromRank: 'B',
    toRank: 'A',
    reqMerit: 380,
    reqFame: 195,
    feeGold: 950,
    rewardGold: 1800,
    title: { 'zh-TW': 'A 級秘銀晉升考核', en: 'Rank A Mithril Exam', ja: 'A級ミスリル昇格試験' },
    unlocksDesc: { 'zh-TW': '解鎖 A 級古龍地下城與王室高階懸賞', en: 'Unlocks Rank A Dungeons & Royal bounties', ja: 'A級古龍迷宮を解放' },
  },
  {
    fromRank: 'A',
    toRank: 'S',
    reqMerit: 600,
    reqFame: 320,
    feeGold: 1800,
    rewardGold: 4200,
    title: { 'zh-TW': 'S 級星穹傳奇晉升考核', en: 'Rank S Astral Legend Exam', ja: 'S級星穹伝説昇格試験' },
    unlocksDesc: { 'zh-TW': '解鎖 S 級終極深淵地下城與傳奇名望！', en: 'Unlocks S-Rank Apex Dungeons & Legend status!', ja: 'S級究極迷宮＆伝説称号を解放！' },
  },
];

export function rankIndex(rank: AdventurerRank): number {
  return ADVENTURER_RANKS.indexOf(rank);
}

export function meetsRankRequirement(current: AdventurerRank, required: AdventurerRank): boolean {
  return rankIndex(current) >= rankIndex(required);
}

export function canEnterDungeonRank(save: Pick<SaveState, 'adventurerRegistered' | 'adventurerRank'>, dungeonRank: DungeonRank): boolean {
  if (!save.adventurerRegistered) return false;
  return meetsRankRequirement(save.adventurerRank, dungeonRank as AdventurerRank);
}

export function getNextPromotion(rank: AdventurerRank): RankExamDef | null {
  return RANK_PROMOTIONS.find((p) => p.fromRank === rank) ?? null;
}

// ═══════════════════════════════════════════════════════════════════════════════
// 3. POTION CRAFT-STYLE ALCHEMY MAP ENGINE (2D Fog-of-War, Grind, Stir, Ladle, Bones, Vortex)
// ═══════════════════════════════════════════════════════════════════════════════
export interface AlchemyIngredientDef {
  id: AlchemyIngredientId;
  icon: string;
  color: string;
  basePrice: number;
  name: Record<Locale, string>;
  /** Relative trajectory steps from current bottle position at 100% grind */
  path: Array<[number, number]>;
}

export const ALCHEMY_INGREDIENTS: AlchemyIngredientDef[] = [
  {
    id: 'sunleaf',
    icon: '🌿',
    color: '#4ADE80',
    basePrice: 18,
    name: { 'zh-TW': '晨曦草', en: 'Sunleaf Herb', ja: '朝露草' },
    path: [[22, -10], [44, -22], [64, -14], [78, -28]],
  },
  {
    id: 'moonmoss',
    icon: '💧',
    color: '#38BDF8',
    basePrice: 20,
    name: { 'zh-TW': '月光苔', en: 'Moonmoss', ja: '月光苔' },
    path: [[-18, -16], [-38, -32], [-56, -24], [-74, -40]],
  },
  {
    id: 'emberroot',
    icon: '🔥',
    color: '#FB7185',
    basePrice: 24,
    name: { 'zh-TW': '熾焰根', en: 'Emberroot', ja: '熾炎根' },
    path: [[14, 22], [28, 44], [18, 66], [34, 82]],
  },
  {
    id: 'frostcap',
    icon: '❄️',
    color: '#67E8F9',
    basePrice: 24,
    name: { 'zh-TW': '霜帽菇', en: 'Frostcap Shroom', ja: '霜笠茸' },
    path: [[-20, 18], [-44, 34], [-36, 56], [-58, 72]],
  },
  {
    id: 'windbloom',
    icon: '🍃',
    color: '#A7F3D0',
    basePrice: 22,
    name: { 'zh-TW': '疾風花', en: 'Windbloom', ja: '疾風花' },
    path: [[8, -26], [24, -52], [6, -78], [22, -96]],
  },
  {
    id: 'voidcrystal',
    icon: '🔮',
    color: '#C084FC',
    basePrice: 46,
    name: { 'zh-TW': '虛空結晶', en: 'Void Crystal', ja: '虚空結晶' },
    path: [[-30, -14], [-62, -26], [-88, -12], [-116, -28]],
  },
  {
    id: 'star_salt',
    icon: '✨',
    color: '#FDE047',
    basePrice: 40,
    name: { 'zh-TW': '星穹晶鹽', en: 'Astral Salt', ja: '星穹晶塩' },
    path: [[28, 12], [58, 20], [84, 8], [110, 22]],
  },
  {
    id: 'dragon_ash',
    icon: '🐉',
    color: '#F97316',
    basePrice: 68,
    name: { 'zh-TW': '古龍灰燼', en: 'Dragon Ash', ja: '古龍の灰' },
    path: [[18, 26], [42, 54], [68, 78], [96, 102]],
  },
];

export const ALCHEMY_INGREDIENT_MAP: Record<AlchemyIngredientId, AlchemyIngredientDef> = Object.fromEntries(
  ALCHEMY_INGREDIENTS.map((i) => [i.id, i])
) as Record<AlchemyIngredientId, AlchemyIngredientDef>;

export interface PotionNodeDef {
  id: PotionEffectId;
  x: number;
  y: number;
  color: string;
  icon: string;
  baseValue: number;
  name: Record<Locale, string>;
  combatDesc: Record<Locale, string>;
}

export const POTION_NODES: PotionNodeDef[] = [
  {
    id: 'heal',
    x: 78,
    y: -28,
    color: '#EF4444',
    icon: '❤️',
    baseValue: 65,
    name: { 'zh-TW': '生命回復藥水', en: 'Healing Potion', ja: '生命回復薬' },
    combatDesc: { 'zh-TW': '地下城立即回復 40/70/100% HP', en: 'Restores 40/70/100% HP in dungeon', ja: '迷宮でHPを40/70/100%回復' },
  },
  {
    id: 'mana',
    x: -74,
    y: -40,
    color: '#3B82F6',
    icon: '💙',
    baseValue: 72,
    name: { 'zh-TW': '星光魔力藥水', en: 'Astral Mana Potion', ja: '星光魔力薬' },
    combatDesc: { 'zh-TW': '地下城施法冷卻減半＋護盾', en: 'Halves skill cooldown + shield', ja: 'スキルCT半減＆シールド付与' },
  },
  {
    id: 'swift',
    x: 22,
    y: -96,
    color: '#34D399',
    icon: '⚡',
    baseValue: 80,
    name: { 'zh-TW': '疾風迅捷藥水', en: 'Swiftness Potion', ja: '疾風迅捷薬' },
    combatDesc: { 'zh-TW': '地下城移速與攻速大幅提升', en: 'Boosts move & attack speed', ja: '移動＆攻撃速度が大幅上昇' },
  },
  {
    id: 'berserk',
    x: 34,
    y: 82,
    color: '#F97316',
    icon: '🔥',
    baseValue: 95,
    name: { 'zh-TW': '狂戰烈焰藥水', en: 'Berserker Potion', ja: '狂戦烈火薬' },
    combatDesc: { 'zh-TW': '地下城攻擊力 +35%/+60%/+90%', en: 'Boosts ATK +35/60/90% in dungeon', ja: '迷宮ATK +35/60/90%' },
  },
  {
    id: 'fire_ward',
    x: -58,
    y: 72,
    color: '#06B6D4',
    icon: '🛡️',
    baseValue: 90,
    name: { 'zh-TW': '寒霜抗火秘藥', en: 'Frostfire Ward Elixir', ja: '抗火の霊薬' },
    combatDesc: { 'zh-TW': '地下城防禦力大增並減傷', en: 'Greatly increases DEF & reduces dmg', ja: 'DEF大幅UP＆被ダメ軽減' },
  },
  {
    id: 'dragonblood',
    x: 130,
    y: 104,
    color: '#DC2626',
    icon: '🐉',
    baseValue: 185,
    name: { 'zh-TW': '古龍之血秘藥', en: 'Dragonblood Elixir', ja: '古龍血の秘薬' },
    combatDesc: { 'zh-TW': '全屬性強化＋貴族高價收購珍品', en: 'All-stat surge · prized by Nobles', ja: '全能力強化・貴族御用達の逸品' },
  },
  {
    id: 'philosopher',
    x: -148,
    y: -64,
    color: '#FACC15',
    icon: '🌟',
    baseValue: 260,
    name: { 'zh-TW': '賢者之靈聖藥', en: 'Philosopher Spirit', ja: '賢者の霊薬' },
    combatDesc: { 'zh-TW': '傳說級神藥・王室與領主爭相收購', en: 'Legendary elixir sought by Lords', ja: '伝説の霊薬・領主垂涎の宝' },
  },
];

export const POTION_NODE_MAP: Record<PotionEffectId, PotionNodeDef> = Object.fromEntries(
  POTION_NODES.map((n) => [n.id, n])
) as Record<PotionEffectId, PotionNodeDef>;

export interface AlchemyHazardZone {
  x: number;
  y: number;
  r: number;
}

export const ALCHEMY_BONE_ZONES: AlchemyHazardZone[] = [
  { x: 48, y: 26, r: 22 },
  { x: -38, y: 12, r: 20 },
  { x: 0, y: -56, r: 18 },
  { x: 96, y: 40, r: 24 },
  { x: -104, y: -12, r: 22 },
  { x: -10, y: 78, r: 22 },
];

export interface AlchemyVortex {
  id: string;
  x: number;
  y: number;
  r: number;
  destX: number;
  destY: number;
}

export const ALCHEMY_VORTEXES: AlchemyVortex[] = [
  { id: 'v1', x: 92, y: -62, r: 16, destX: 112, destY: 82 },
  { id: 'v2', x: -86, y: 42, r: 16, destX: -122, destY: -44 },
];

export function computeGroundPath(
  startX: number,
  startY: number,
  ingredientId: AlchemyIngredientId,
  grindRatio: number // 0..1
): Array<[number, number]> {
  const ing = ALCHEMY_INGREDIENT_MAP[ingredientId];
  const scale = 0.45 + Math.max(0, Math.min(1, grindRatio)) * 0.55;
  return ing.path.map(([dx, dy]) => [
    Math.round((startX + dx * scale) * 10) / 10,
    Math.round((startY + dy * scale) * 10) / 10,
  ]);
}

export interface CauldronSimResult {
  x: number;
  y: number;
  integrity: number;
  failed: boolean;
  hitBones: boolean;
  warpedVortex: string | null;
  visitedPoints: Array<[number, number]>;
}

export function simulateStirPath(
  startX: number,
  startY: number,
  integrity: number,
  waypoints: Array<[number, number]>
): CauldronSimResult {
  let x = startX;
  let y = startY;
  let curIntegrity = integrity;
  let hitBones = false;
  let warpedVortex: string | null = null;
  const visitedPoints: Array<[number, number]> = [[x, y]];

  for (const [wx, wy] of waypoints) {
    const steps = 6;
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const nx = x + (wx - x) * t;
      const ny = y + (wy - y) * t;
      visitedPoints.push([Math.round(nx), Math.round(ny)]);
      for (const bone of ALCHEMY_BONE_ZONES) {
        if (Math.hypot(nx - bone.x, ny - bone.y) <= bone.r) {
          curIntegrity = Math.max(0, curIntegrity - 9);
          hitBones = true;
        }
      }
      if (curIntegrity <= 0) {
        return { x: nx, y: ny, integrity: 0, failed: true, hitBones: true, warpedVortex, visitedPoints };
      }
    }
    x = wx;
    y = wy;
  }

  // Check if landed on a Vortex teleporter!
  for (const vx of ALCHEMY_VORTEXES) {
    if (Math.hypot(x - vx.x, y - vx.y) <= vx.r) {
      x = vx.destX;
      y = vx.destY;
      warpedVortex = vx.id;
      visitedPoints.push([x, y]);
      break;
    }
  }

  return {
    x: Math.round(x * 10) / 10,
    y: Math.round(y * 10) / 10,
    integrity: curIntegrity,
    failed: curIntegrity <= 0,
    hitBones,
    warpedVortex,
    visitedPoints,
  };
}

export function applyWaterLadle(x: number, y: number, stepPx = 28): { x: number; y: number } {
  const dist = Math.hypot(x, y);
  if (dist <= stepPx || dist < 0.01) return { x: 0, y: 0 };
  const ratio = (dist - stepPx) / dist;
  return {
    x: Math.round(x * ratio * 10) / 10,
    y: Math.round(y * ratio * 10) / 10,
  };
}

export function evaluatePotionNode(x: number, y: number): {
  node: PotionNodeDef;
  tier: 1 | 2 | 3;
  distance: number;
  value: number;
} | null {
  let best: { node: PotionNodeDef; dist: number } | null = null;
  for (const node of POTION_NODES) {
    const dist = Math.hypot(x - node.x, y - node.y);
    if (dist <= 32 && (!best || dist < best.dist)) {
      best = { node, dist };
    }
  }
  if (!best) return null;
  const tier: 1 | 2 | 3 = best.dist <= 11 ? 3 : best.dist <= 21 ? 2 : 1;
  const mult = tier === 3 ? 1.8 : tier === 2 ? 1.35 : 1.0;
  return {
    node: best.node,
    tier,
    distance: Math.round(best.dist * 10) / 10,
    value: Math.round(best.node.baseValue * mult),
  };
}

export function getPotionTierLabel(tier: 1 | 2 | 3): string {
  return tier === 3 ? 'Tier III' : tier === 2 ? 'Tier II' : 'Tier I';
}

// ═══════════════════════════════════════════════════════════════════════════════
// 4. POTION CRAFT-STYLE HAGGLING (RISK-TIMING BAR)
// ═══════════════════════════════════════════════════════════════════════════════
export type HaggleRisk = 'mild' | 'medium' | 'greedy';

export interface HaggleConfig {
  risk: HaggleRisk;
  maxPctSwing: number; // e.g., 0.14, 0.26, 0.42
  goldZones: Array<[number, number]>; // 0..100 positions
  needleSpeed: number; // units per second
  hitBonusPct: number;
  missPatienceLoss: number;
  maxHits: number;
}

export const HAGGLE_CONFIGS: Record<HaggleRisk, HaggleConfig> = {
  mild: {
    risk: 'mild',
    maxPctSwing: 0.15,
    goldZones: [[22, 38], [62, 78]],
    needleSpeed: 68,
    hitBonusPct: 0.05,
    missPatienceLoss: 25,
    maxHits: 3,
  },
  medium: {
    risk: 'medium',
    maxPctSwing: 0.28,
    goldZones: [[18, 29], [46, 56], [74, 84]],
    needleSpeed: 96,
    hitBonusPct: 0.095,
    missPatienceLoss: 34,
    maxHits: 3,
  },
  greedy: {
    risk: 'greedy',
    maxPctSwing: 0.45,
    goldZones: [[14, 21], [47, 53], [80, 87]],
    needleSpeed: 132,
    hitBonusPct: 0.15,
    missPatienceLoss: 50,
    maxHits: 3,
  },
};

export function evaluateHaggleStrike(
  needlePos: number,
  risk: HaggleRisk
): { hit: boolean; bonusPct: number; patienceLoss: number } {
  const cfg = HAGGLE_CONFIGS[risk];
  const hit = cfg.goldZones.some(([a, b]) => needlePos >= a && needlePos <= b);
  return {
    hit,
    bonusPct: hit ? cfg.hitBonusPct : 0,
    patienceLoss: hit ? 0 : cfg.missPatienceLoss,
  };
}

export function computeHaggledPrice(
  basePrice: number,
  mode: 'buy' | 'sell',
  accumulatedPct: number,
  risk: HaggleRisk
): number {
  const clamped = Math.min(HAGGLE_CONFIGS[risk].maxPctSwing, Math.max(0, accumulatedPct));
  if (mode === 'sell') {
    return Math.max(1, Math.round(basePrice * (1 + clamped)));
  }
  return Math.max(1, Math.round(basePrice * (1 - clamped)));
}

// ═══════════════════════════════════════════════════════════════════════════════
// 5. DAILY RANDOM VISITING MERCHANTS (2-4 / DAY) & FLUCTUATING PRICES (-15%..+20%)
// ═══════════════════════════════════════════════════════════════════════════════
export interface MerchantStockItem {
  itemKey: string;
  kind: 'material' | 'alchemy';
  materialId?: MaterialId;
  alchemyId?: AlchemyIngredientId;
  name: Record<Locale, string>;
  icon: string;
  basePrice: number;
  dailyPrice: number;
  pctDelta: number; // -15 .. +20
  stock: number;
}

export interface DailyMerchant {
  id: string;
  name: Record<Locale, string>;
  title: Record<Locale, string>;
  avatar: string;
  accent: string;
  buysPotionsMult: number;
  stock: MerchantStockItem[];
}

const MERCHANT_ROSTER: Array<{
  id: string;
  name: Record<Locale, string>;
  title: Record<Locale, string>;
  avatar: string;
  accent: string;
  buysPotionsMult: number;
  pool: Array<{ kind: 'material'; id: MaterialId } | { kind: 'alchemy'; id: AlchemyIngredientId }>;
}> = [
  {
    id: 'herbalist_elara',
    name: { 'zh-TW': '流浪採藥師・艾拉拉', en: 'Elara the Wandering Herbalist', ja: '流浪の薬草師エララ' },
    title: { 'zh-TW': '新鮮星界藥草專賣', en: 'Fresh Astral Herbs', ja: '新鮮な星界薬草' },
    avatar: '🌿',
    accent: '#4ADE80',
    buysPotionsMult: 1.12,
    pool: [
      { kind: 'alchemy', id: 'sunleaf' },
      { kind: 'alchemy', id: 'moonmoss' },
      { kind: 'alchemy', id: 'windbloom' },
      { kind: 'alchemy', id: 'frostcap' },
      { kind: 'material', id: 'berries' },
    ],
  },
  {
    id: 'dwarf_borin',
    name: { 'zh-TW': '矮人礦商・波林', en: 'Borin the Dwarven Ore Peddler', ja: 'ドワーフ鉱商ボリン' },
    title: { 'zh-TW': '深坑礦晶與熾焰根', en: 'Deep-Delve Ores & Roots', ja: '深坑鉱石と熾炎根' },
    avatar: '⛏️',
    accent: '#F97316',
    buysPotionsMult: 1.05,
    pool: [
      { kind: 'alchemy', id: 'emberroot' },
      { kind: 'alchemy', id: 'star_salt' },
      { kind: 'alchemy', id: 'voidcrystal' },
      { kind: 'alchemy', id: 'dragon_ash' },
      { kind: 'material', id: 'spices' },
    ],
  },
  {
    id: 'caravan_zara',
    name: { 'zh-TW': '異國香料商隊・莎拉', en: 'Zara’s Exotic Spice Caravan', ja: '異国香辛料隊ザラ' },
    title: { 'zh-TW': '遠洋食材與珍稀香料', en: 'Exotic Spices & Provisions', ja: '異国の香辛料と食材' },
    avatar: '🐪',
    accent: '#FACC15',
    buysPotionsMult: 1.15,
    pool: [
      { kind: 'material', id: 'spices' },
      { kind: 'material', id: 'coffee' },
      { kind: 'material', id: 'flour' },
      { kind: 'alchemy', id: 'sunleaf' },
      { kind: 'alchemy', id: 'star_salt' },
    ],
  },
  {
    id: 'curio_vesper',
    name: { 'zh-TW': '神秘古董商・維斯帕', en: 'Vesper the Mysterious Curio Dealer', ja: '謎の骨董商ヴェスパー' },
    title: { 'zh-TW': '虛空晶核與古龍灰燼', en: 'Arcane Curios & Dragon Ash', ja: '虚空結晶と古龍の灰' },
    avatar: '🎭',
    accent: '#C084FC',
    buysPotionsMult: 1.25,
    pool: [
      { kind: 'alchemy', id: 'voidcrystal' },
      { kind: 'alchemy', id: 'dragon_ash' },
      { kind: 'alchemy', id: 'moonmoss' },
      { kind: 'alchemy', id: 'emberroot' },
    ],
  },
  {
    id: 'royal_alchemist_lin',
    name: { 'zh-TW': '王室鍊金供應商・琳', en: 'Lin the Royal Alchemy Purveyor', ja: '王室錬金御用達リン' },
    title: { 'zh-TW': '全系列精選鍊金素材', en: 'Curated Royal Reagents', ja: '王室御用達の錬金素材' },
    avatar: '⚗️',
    accent: '#38BDF8',
    buysPotionsMult: 1.2,
    pool: [
      { kind: 'alchemy', id: 'sunleaf' },
      { kind: 'alchemy', id: 'moonmoss' },
      { kind: 'alchemy', id: 'frostcap' },
      { kind: 'alchemy', id: 'windbloom' },
      { kind: 'alchemy', id: 'star_salt' },
    ],
  },
  {
    id: 'dairy_milo',
    name: { 'zh-TW': '牧場鮮貨商・米洛', en: 'Milo the Meadow Provisioner', ja: '牧場行商人ミロ' },
    title: { 'zh-TW': '鮮奶、麵粉與山野草藥', en: 'Fresh Dairy, Flour & Wild Herbs', ja: '牛乳・小麦粉と山野草' },
    avatar: '🧺',
    accent: '#FB7185',
    buysPotionsMult: 1.0,
    pool: [
      { kind: 'material', id: 'milk' },
      { kind: 'material', id: 'flour' },
      { kind: 'material', id: 'berries' },
      { kind: 'alchemy', id: 'windbloom' },
    ],
  },
];

const MATERIAL_META: Record<MaterialId, { icon: string; basePrice: number; name: Record<Locale, string> }> = {
  flour: { icon: '🌾', basePrice: 12, name: { 'zh-TW': '星麥麵粉', en: 'Starwheat Flour', ja: '星麦の小麦粉' } },
  coffee: { icon: '☕', basePrice: 18, name: { 'zh-TW': '深焙星辰豆', en: 'Starlight Coffee', ja: '星辰コーヒー豆' } },
  berries: { icon: '🫐', basePrice: 15, name: { 'zh-TW': '精靈野莓', en: 'Elven Berries', ja: 'エルフの野苺' } },
  milk: { icon: '🥛', basePrice: 14, name: { 'zh-TW': '高原鮮奶', en: 'Highland Milk', ja: '高原ミルク' } },
  spices: { icon: '🌶️', basePrice: 24, name: { 'zh-TW': '緋紅香料', en: 'Crimson Spices', ja: '緋紅スパイス' } },
};

function seededRand(seed: number): () => number {
  let s = (seed ^ 0x5deece66d) >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function generateDailyMerchants(day: number, town: TownId): DailyMerchant[] {
  const townHash = town.split('').reduce((acc, ch) => acc + ch.charCodeAt(0) * 31, 0);
  const rand = seededRand(day * 7919 + townHash * 131 + 17);
  // 2 to 4 merchants daily!
  const count = 2 + Math.floor(rand() * 3); // 2, 3, or 4
  const shuffled = [...MERCHANT_ROSTER].sort(() => rand() - 0.5).slice(0, count);

  return shuffled.map((m) => {
    // Pick 3..4 items from merchant's pool
    const itemCount = Math.min(m.pool.length, 3 + Math.floor(rand() * 2));
    const chosen = [...m.pool].sort(() => rand() - 0.5).slice(0, itemCount);
    const stock: MerchantStockItem[] = chosen.map((entry) => {
      // Fluctuating price: -15% .. +20%
      const pctDelta = Math.round(-15 + rand() * 35);
      const qty = 3 + Math.floor(rand() * 6); // 3..8 stock
      if (entry.kind === 'alchemy') {
        const def = ALCHEMY_INGREDIENT_MAP[entry.id];
        return {
          itemKey: `alchemy:${entry.id}`,
          kind: 'alchemy',
          alchemyId: entry.id,
          name: def.name,
          icon: def.icon,
          basePrice: def.basePrice,
          dailyPrice: Math.max(1, Math.round(def.basePrice * (1 + pctDelta / 100))),
          pctDelta,
          stock: qty,
        };
      }
      const mDef = MATERIAL_META[entry.id];
      return {
        itemKey: `material:${entry.id}`,
        kind: 'material',
        materialId: entry.id,
        name: mDef.name,
        icon: mDef.icon,
        basePrice: mDef.basePrice,
        dailyPrice: Math.max(1, Math.round(mDef.basePrice * (1 + pctDelta / 100))),
        pctDelta,
        stock: qty,
      };
    });
    return {
      id: m.id,
      name: m.name,
      title: m.title,
      avatar: m.avatar,
      accent: m.accent,
      buysPotionsMult: m.buysPotionsMult,
      stock,
    };
  });
}

// ═══════════════════════════════════════════════════════════════════════════════
// 6. TRADE CARAVAN ROUTES & FAME MILESTONE NOBLE / LORD PATRONAGE EVENTS
// ═══════════════════════════════════════════════════════════════════════════════
export interface TradeRouteDef {
  id: string;
  fromTown: TownId;
  toTown: TownId;
  goodsName: Record<Locale, string>;
  buyCost: number;
  baseRevenue: number;
  fameGain: number;
  riskPct: number; // bandit encounter %
  minRank: AdventurerRank;
}

export const TRADE_ROUTES: TradeRouteDef[] = [
  {
    id: 'route_elven_meadow',
    fromTown: 'elven',
    toTown: 'meadow',
    goodsName: { 'zh-TW': '精靈星露果乾車隊', en: 'Elven Starberry Caravan', ja: 'エルフ星苺キャラバン' },
    buyCost: 110,
    baseRevenue: 215,
    fameGain: 8,
    riskPct: 18,
    minRank: 'F',
  },
  {
    id: 'route_dwarven_imperial',
    fromTown: 'dwarven',
    toTown: 'imperial',
    goodsName: { 'zh-TW': '矮人精鍛秘銀錠商隊', en: 'Dwarven Mithril Ingot Convoy', ja: 'ドワーフ精鍛ミスリル隊' },
    buyCost: 220,
    baseRevenue: 430,
    fameGain: 15,
    riskPct: 30,
    minRank: 'E',
  },
  {
    id: 'route_frost_imperial',
    fromTown: 'frost',
    toTown: 'imperial',
    goodsName: { 'zh-TW': '霜月港異國香料特快', en: 'Frostmoon Port Spice Express', ja: '霜月港スパイス特急便' },
    buyCost: 340,
    baseRevenue: 690,
    fameGain: 24,
    riskPct: 42,
    minRank: 'D',
  },
  {
    id: 'route_royal_silk',
    fromTown: 'imperial',
    toTown: 'elven',
    goodsName: { 'zh-TW': '帝都星穹織錦與秘藥巡商', en: 'Imperial Silk & Elixir Tour', ja: '帝都星錦＆秘薬巡回商' },
    buyCost: 520,
    baseRevenue: 1080,
    fameGain: 38,
    riskPct: 48,
    minRank: 'C',
  },
];

export interface FameMilestoneEventDef {
  id: string;
  reqFame: number;
  nobleName: Record<Locale, string>;
  title: Record<Locale, string>;
  story: Record<Locale, string>;
  contractTitle: Record<Locale, string>;
  contractDesc: Record<Locale, string>;
  reqPotionEffect?: PotionEffectId;
  reqPotionMinTier?: 1 | 2 | 3;
  reqRank?: AdventurerRank;
  rewardGold: number;
  rewardFame: number;
  rewardMerit: number;
}

export const FAME_MILESTONE_EVENTS: FameMilestoneEventDef[] = [
  {
    id: 'noble_viscount_banquet',
    reqFame: 35,
    nobleName: { 'zh-TW': '翡翠子爵・奧里安', en: 'Viscount Orian of Emerald Hall', ja: '翡翠子爵オリアン' },
    title: { 'zh-TW': '貴族注目：子爵的晚宴邀約', en: 'Noble Notice: The Viscount’s Banquet', ja: '貴族の注目：子爵の晩餐会' },
    story: {
      'zh-TW': '你的商譽與冒險事蹟傳入了貴族沙龍！翡翠子爵派來金紋使者，希望委託你調製高品質「生命回復藥水（Tier II 以上）」供莊園騎士團使用。',
      en: 'Your rising renown reached the noble salons! Viscount Orian dispatches a gilded herald requesting a Tier II+ Healing Potion for his household knights.',
      ja: 'あなたの名声が貴族サロンに届きました！翡翠子爵より騎士団用の生命回復薬（Tier II以上）の特約依頼が届きました。',
    },
    contractTitle: { 'zh-TW': '子爵特約：獻上 Tier II+ 生命回復藥', en: 'Viscount Contract: Tier II+ Healing Potion', ja: '子爵特約：Tier II+ 生命回復薬納品' },
    contractDesc: { 'zh-TW': '在鍊金工坊煉製並繳交 1 瓶 Tier II 或 III 的生命回復藥水。', en: 'Brew & deliver 1 Tier II or III Healing Potion.', ja: '錬金工房でTier II以上の生命回復薬を調合納品。' },
    reqPotionEffect: 'heal',
    reqPotionMinTier: 2,
    rewardGold: 420,
    rewardFame: 24,
    rewardMerit: 30,
  },
  {
    id: 'noble_archduke_dragonblood',
    reqFame: 95,
    nobleName: { 'zh-TW': '邊境大公・萊茵哈特', en: 'Archduke Reinhardt of the Frontier', ja: '辺境大公ラインハルト' },
    title: { 'zh-TW': '領主關注：大公的古龍秘藥密令', en: 'Lord’s Summons: Dragonblood Commission', ja: '領主の注目：古龍秘薬の密命' },
    story: {
      'zh-TW': '邊境大公親自召見了名聲遠播的你！為抵禦邊境魔潮，大公願以重金收購傳說級「古龍之血秘藥（任意品質）」或「Tier III 狂戰烈焰藥水」。',
      en: 'Archduke Reinhardt summons you personally! To fortify the frontier, he offers royal gold for a Dragonblood Elixir (any tier).',
      ja: '辺境大公が直々にあなたを召喚！魔潮防衛のため、古龍血の秘薬を破格の報酬で買い取りたいと申し出ました。',
    },
    contractTitle: { 'zh-TW': '大公特約：獻上古龍之血秘藥', en: 'Archduke Contract: Dragonblood Elixir', ja: '大公特約：古龍血の秘薬納品' },
    contractDesc: { 'zh-TW': '探索鍊金地圖東南角或透過漩渦抵達古龍節點，裝瓶繳交 1 瓶古龍之血秘藥。', en: 'Brew & deliver 1 Dragonblood Elixir.', ja: '古龍血の秘薬を調合して大公へ献上。' },
    reqPotionEffect: 'dragonblood',
    reqPotionMinTier: 1,
    rewardGold: 1150,
    rewardFame: 48,
    rewardMerit: 65,
  },
  {
    id: 'noble_royal_philosopher',
    reqFame: 200,
    nobleName: { 'zh-TW': '星穹女皇御前宰相', en: 'Grand Chancellor of the Astral Crown', ja: '星穹女皇の御前宰相' },
    title: { 'zh-TW': '王室殊榮：賢者之靈御前特約', en: 'Royal Decree: Philosopher Spirit', ja: '王室特約：賢者の霊薬献上' },
    story: {
      'zh-TW': '你的名字已響徹整個星界大陸！王室宰相親頒金印敕令，徵召你煉製「賢者之靈聖藥」，完成將獲封王室御用大鍊金商爵位！',
      en: 'Your name echoes across the Astral Continent! The Grand Chancellor commissions a legendary Philosopher Spirit elixir for the Crown.',
      ja: 'あなたの名は大陸全土に轟きました！王室宰相より伝説の「賢者の霊薬」献上の勅命が下されました！',
    },
    contractTitle: { 'zh-TW': '王室特約：獻上賢者之靈聖藥', en: 'Royal Contract: Philosopher Spirit', ja: '王室特約：賢者の霊薬献上' },
    contractDesc: { 'zh-TW': '透過鍊金地圖西北虛空路線裝瓶繳交 1 瓶賢者之靈聖藥。', en: 'Brew & deliver 1 Philosopher Spirit elixir.', ja: '賢者の霊薬を調合して王室へ献上。' },
    reqPotionEffect: 'philosopher',
    reqPotionMinTier: 1,
    rewardGold: 2800,
    rewardFame: 95,
    rewardMerit: 120,
  },
];

export function getNewlyTriggeredFameEvents(
  fame: number,
  alreadyTriggered: string[]
): FameMilestoneEventDef[] {
  return FAME_MILESTONE_EVENTS.filter(
    (ev) => fame >= ev.reqFame && !alreadyTriggered.includes(ev.id)
  );
}

export function findMatchingPotionIndex(
  potions: BrewedPotion[],
  effectId: PotionEffectId,
  minTier: 1 | 2 | 3 = 1
): number {
  return potions.findIndex((p) => p.effectId === effectId && p.tier >= minTier);
}

export function createDefaultAlchemyIngredients(): Record<AlchemyIngredientId, number> {
  return {
    sunleaf: 3,
    moonmoss: 2,
    emberroot: 2,
    frostcap: 1,
    windbloom: 2,
    voidcrystal: 0,
    star_salt: 1,
    dragon_ash: 0,
  };
}
