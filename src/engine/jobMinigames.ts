import type { AlchemyIngredientId, Locale } from '../types';

export type JobMinigameKind = 'fishing' | 'blacksmith' | 'tavern' | 'gathering';

export interface FishSpeciesDef {
  id: string;
  icon: string;
  rarity: 'common' | 'uncommon' | 'rare';
  chancePct: number;
  sellGold: number;
  bonusIngredient?: AlchemyIngredientId;
  name: Record<Locale, string>;
}

export const RIVERSIDE_FISH_TABLE: FishSpeciesDef[] = [
  {
    id: 'grass_carp',
    icon: '🐟',
    rarity: 'common',
    chancePct: 45,
    sellGold: 38,
    name: { 'zh-TW': '青溪草魚', en: 'Grass Carp', ja: 'ソウギョ' },
  },
  {
    id: 'crucian',
    icon: '🐠',
    rarity: 'uncommon',
    chancePct: 35,
    sellGold: 56,
    bonusIngredient: 'moonmoss',
    name: { 'zh-TW': '銀鱗鯽魚', en: 'Silver Crucian', ja: '銀鱗フナ' },
  },
  {
    id: 'starlight_koi',
    icon: '✨',
    rarity: 'rare',
    chancePct: 20,
    sellGold: 135,
    bonusIngredient: 'star_salt',
    name: { 'zh-TW': '星光錦鯉（稀有）', en: 'Starlight Koi (Rare)', ja: '星光錦鯉（レア）' },
  },
];

export function rollFishCatch(roll01: number): FishSpeciesDef {
  const pct = Math.max(0, Math.min(99.99, roll01 * 100));
  let acc = 0;
  for (const f of RIVERSIDE_FISH_TABLE) {
    acc += f.chancePct;
    if (pct < acc) return f;
  }
  return RIVERSIDE_FISH_TABLE[0];
}

export interface JobMinigameOutcome {
  kind: JobMinigameKind;
  timeCostMin: number;
  goldEarned: number;
  fameEarned: number;
  meritEarned: number;
  statDelta?: { key: 'atk' | 'charm' | 'magic'; amount: number };
  harvestedHerbs: Partial<Record<AlchemyIngredientId, number>>;
  summary: Record<Locale, string>;
  grade: 'S' | 'A' | 'B';
}

export function evaluateBlacksmithScore(perfectCount: number, goodCount: number): JobMinigameOutcome {
  const score = perfectCount * 2 + goodCount;
  const grade: 'S' | 'A' | 'B' = score >= 8 ? 'S' : score >= 5 ? 'A' : 'B';
  const goldEarned = 65 + perfectCount * 28 + goodCount * 12;
  const fameEarned = grade === 'S' ? 8 : grade === 'A' ? 5 : 2;
  const meritEarned = grade === 'S' ? 14 : 8;
  return {
    kind: 'blacksmith',
    timeCostMin: 90,
    goldEarned,
    fameEarned,
    meritEarned,
    statDelta: { key: 'atk', amount: grade === 'S' ? 2 : 1 },
    harvestedHerbs: grade === 'S' ? { emberroot: 1 } : {},
    grade,
    summary: {
      'zh-TW': `鍛造完成（${grade} 級 · Perfect ×${perfectCount}）：工資 +${goldEarned}G、ATK +${grade === 'S' ? 2 : 1}`,
      en: `Forge Complete (Grade ${grade} · Perfect ×${perfectCount}): +${goldEarned}G, ATK +${grade === 'S' ? 2 : 1}`,
      ja: `鍛冶完了（評価${grade}・Perfect ×${perfectCount}）：報酬+${goldEarned}G`,
    },
  };
}

export function evaluateTavernScore(servedCount: number, maxCombo: number): JobMinigameOutcome {
  const grade: 'S' | 'A' | 'B' = servedCount >= 7 ? 'S' : servedCount >= 4 ? 'A' : 'B';
  const goldEarned = 55 + servedCount * 20 + maxCombo * 8;
  const fameEarned = grade === 'S' ? 9 : grade === 'A' ? 5 : 2;
  const meritEarned = 10;
  return {
    kind: 'tavern',
    timeCostMin: 90,
    goldEarned,
    fameEarned,
    meritEarned,
    statDelta: { key: 'charm', amount: grade === 'S' ? 3 : 1 },
    harvestedHerbs: {},
    grade,
    summary: {
      'zh-TW': `酒館出餐結算（${grade} 級 · 出餐 ${servedCount} 道）：薪資小費 +${goldEarned}G、魅力 +${grade === 'S' ? 3 : 1}`,
      en: `Tavern Shift (Grade ${grade} · Served ${servedCount}): +${goldEarned}G, Charm +${grade === 'S' ? 3 : 1}`,
      ja: `酒場配膳完了（評価${grade}・${servedCount}品）：報酬+${goldEarned}G`,
    },
  };
}

export function evaluateGatheringScore(
  harvested: Partial<Record<AlchemyIngredientId, number>>
): JobMinigameOutcome {
  const total = Object.values(harvested).reduce((s, n) => s + (n || 0), 0);
  const grade: 'S' | 'A' | 'B' = total >= 6 ? 'S' : total >= 3 ? 'A' : 'B';
  const goldEarned = 35 + total * 12;
  return {
    kind: 'gathering',
    timeCostMin: 60,
    goldEarned,
    fameEarned: grade === 'S' ? 6 : 3,
    meritEarned: 10,
    harvestedHerbs: harvested,
    grade,
    summary: {
      'zh-TW': `崖邊採集豐收（${grade} 級 · 共採得 ${total} 份鍊金素材）：補貼 +${goldEarned}G`,
      en: `Cliffside Gathering (Grade ${grade} · ${total} alchemy mats): +${goldEarned}G`,
      ja: `崖辺採集完了（評価${grade}・錬金素材×${total}）：+${goldEarned}G`,
    },
  };
}
