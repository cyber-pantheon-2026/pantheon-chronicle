import type {
  AlchemyIngredientId,
  BankLoan,
  Locale,
  MaterialId,
  SaveState,
  SupplyShipment,
  WorldEconomyPhase,
} from '../types';

// ═══════════════════════════════════════════════════════════════════════════════
// 1. DYNAMIC WORLD SITUATION & MACRO ECONOMY (Main Story + Day Cycle Driven)
// ═══════════════════════════════════════════════════════════════════════════════
export interface WorldPhaseMeta {
  id: WorldEconomyPhase;
  icon: string;
  accent: string;
  rawMatMult: number; // affects herb/material buy prices
  potionSellMult: number; // affects potion & combat gear sell prices
  foodLuxuryMult: number; // affects shop gourmet/luxury revenue
  logisticsMult: number; // affects caravan shipping fee
  name: Record<Locale, string>;
  headline: Record<Locale, string>;
}

export const WORLD_PHASES: Record<WorldEconomyPhase, WorldPhaseMeta> = {
  peace: {
    id: 'peace',
    icon: '🕊️',
    accent: '#34D399',
    rawMatMult: 1.0,
    potionSellMult: 1.0,
    foodLuxuryMult: 1.15,
    logisticsMult: 1.0,
    name: { 'zh-TW': '和平繁榮期', en: 'Era of Prosperity', ja: '平和繁栄期' },
    headline: {
      'zh-TW': '商道暢通・物價平穩・甜點與精品暢銷 (+15%)',
      en: 'Safe roads · stable prices · food & luxuries booming (+15%)',
      ja: '街道安全・物価安定・美食＆高級品が好調 (+15%)',
    },
  },
  war: {
    id: 'war',
    icon: '⚔️',
    accent: '#EF4444',
    rawMatMult: 1.6, // +60% raw material surge!
    potionSellMult: 1.9, // +90% healing/combat potion & gear surge!
    foodLuxuryMult: 0.85,
    logisticsMult: 1.45,
    name: { 'zh-TW': '邊境魔導戰亂', en: 'Arcane Border War', ja: '辺境魔導戦乱' },
    headline: {
      'zh-TW': '原物料暴漲 +60%・運費上升，但回復／戰鬥藥水與裝備售價飆升 +90%！',
      en: 'Raw mats +60% & freight up, but Potions & Gear sell for +90%!',
      ja: '原材料+60%高騰！反面、回復・戦闘薬と装備の売値が+90%急騰！',
    },
  },
  monster_tide: {
    id: 'monster_tide',
    icon: '🌊',
    accent: '#A855F7',
    rawMatMult: 1.35,
    potionSellMult: 1.65,
    foodLuxuryMult: 0.95,
    logisticsMult: 1.25,
    name: { 'zh-TW': '魔潮警戒期', en: 'Monster Tide Alert', ja: '魔潮警戒期' },
    headline: {
      'zh-TW': '魔物活躍・領主緊急徵召回復藥水 (+65%) 與高階討伐！',
      en: 'Monsters surging · Lords pay +65% for potions & bounties!',
      ja: '魔物活発化・領主が薬水(+65%)と討伐を緊急募集！',
    },
  },
  royal_festival: {
    id: 'royal_festival',
    icon: '👑',
    accent: '#FACC15',
    rawMatMult: 1.1,
    potionSellMult: 1.25,
    foodLuxuryMult: 1.55,
    logisticsMult: 0.9,
    name: { 'zh-TW': '王都星穹慶典', en: 'Astral Royal Festival', ja: '王都星穹祝祭' },
    headline: {
      'zh-TW': '全大陸慶典！精緻餐點與奢華道具搶購潮 (+55%)・商路減免運費！',
      en: 'Continental festival! Gourmet food & luxury sales +55%!',
      ja: '大陸祝祭！美食と高級品が+55%大盛況・輸送費割引！',
    },
  },
};

export function resolveWorldPhase(day: number, mainQuestIndex: number, override: WorldEconomyPhase | null): WorldPhaseMeta {
  if (override) return WORLD_PHASES[override];
  // Dynamic 12-day macro cycle modulated by main story progress
  const cycle = ((day - 1) + mainQuestIndex * 2) % 12;
  if (cycle < 4) return WORLD_PHASES.peace;
  if (cycle < 7) return WORLD_PHASES.war;
  if (cycle < 10) return WORLD_PHASES.monster_tide;
  return WORLD_PHASES.royal_festival;
}

// ═══════════════════════════════════════════════════════════════════════════════
// 2. ROYAL BANK (DEPOSIT INTEREST + COMMERCIAL LOANS) & MULTI-GUILD SYSTEM
// ═══════════════════════════════════════════════════════════════════════════════
export const BANK_DEPOSIT_DAILY_RATE = 0.02; // 2% daily compound interest!
export const ALCHEMIST_GUILD_FEE = 260;
export const MERCHANTS_GUILD_FEE = 320;

export interface LoanOfferDef {
  id: string;
  principal: number;
  baseDailyRate: number;
  termDays: number;
  title: Record<Locale, string>;
}

export const LOAN_OFFERS: LoanOfferDef[] = [
  {
    id: 'loan_small',
    principal: 500,
    baseDailyRate: 0.04,
    termDays: 5,
    title: { 'zh-TW': '商旅週轉貸 (500G · 5日)', en: 'Merchant Working Loan (500G · 5d)', ja: '商旅融資 (500G・5日)' },
  },
  {
    id: 'loan_medium',
    principal: 1500,
    baseDailyRate: 0.05,
    termDays: 7,
    title: { 'zh-TW': '莊園開墾貸 (1,500G · 7日)', en: 'Estate Expansion Loan (1,500G · 7d)', ja: '荘園開拓融資 (1,500G・7日)' },
  },
  {
    id: 'loan_grand',
    principal: 4000,
    baseDailyRate: 0.06,
    termDays: 10,
    title: { 'zh-TW': '戰時大宗屯貨貸 (4,000G · 10日)', en: 'Wartime Bulk Trade Loan (4,000G · 10d)', ja: '戦時大口仕入融資 (4,000G・10日)' },
  },
];

export function getEffectiveLoanRate(baseRate: number, joinedMerchantsGuild: boolean): number {
  return Math.round((joinedMerchantsGuild ? baseRate * 0.75 : baseRate) * 1000) / 1000;
}

export function createLoan(offer: LoanOfferDef, currentDay: number, joinedMerchantsGuild: boolean): BankLoan {
  const rate = getEffectiveLoanRate(offer.baseDailyRate, joinedMerchantsGuild);
  return {
    id: `${offer.id}_d${currentDay}_${Math.floor(Math.random() * 900 + 100)}`,
    principal: offer.principal,
    dailyRate: rate,
    takenDay: currentDay,
    dueDay: currentDay + offer.termDays,
    remaining: offer.principal,
  };
}

export function settleMorningBankAndEstate(save: SaveState, nextDay: number): {
  nextBankDeposit: number;
  depositInterest: number;
  nextLoans: BankLoan[];
  overduePenaltyFame: number;
  overduePenaltyGold: number;
  harvestedHerbs: Partial<Record<AlchemyIngredientId, number>>;
  harvestedMats: Partial<Record<MaterialId, number>>;
  arrivedShipments: SupplyShipment[];
  remainingShipments: SupplyShipment[];
} {
  // 1. Bank deposit interest
  const depositInterest = Math.floor((save.bankDeposit || 0) * BANK_DEPOSIT_DAILY_RATE);
  const nextBankDeposit = (save.bankDeposit || 0) + depositInterest;

  // 2. Bank loan daily interest & overdue penalty
  let overduePenaltyFame = 0;
  let overduePenaltyGold = 0;
  const nextLoans: BankLoan[] = (save.bankLoans || []).map((loan) => {
    const interest = Math.max(5, Math.ceil(loan.remaining * loan.dailyRate));
    let nextRem = loan.remaining + interest;
    if (nextDay > loan.dueDay) {
      const fine = Math.ceil(loan.principal * 0.08);
      nextRem += fine;
      overduePenaltyGold += fine;
      overduePenaltyFame += 6;
    }
    return { ...loan, remaining: nextRem };
  });

  // 3. Estate Herb Garden & Orchard 09:00 AM Auto-Harvest (hedges wartime price spikes!)
  const harvestedHerbs: Partial<Record<AlchemyIngredientId, number>> = {};
  const herbLvl = save.manorHerbGardenLevel || 0;
  if (herbLvl > 0) {
    harvestedHerbs.sunleaf = herbLvl;
    harvestedHerbs.moonmoss = herbLvl;
    if (herbLvl >= 2) {
      harvestedHerbs.emberroot = herbLvl - 1;
      harvestedHerbs.windbloom = herbLvl - 1;
    }
    if (herbLvl >= 3) {
      harvestedHerbs.star_salt = 1;
    }
  }
  const harvestedMats: Partial<Record<MaterialId, number>> = {};
  const orchLvl = save.manorOrchardLevel || 0;
  if (orchLvl > 0) {
    harvestedMats.flour = orchLvl * 2;
    harvestedMats.berries = orchLvl * 2;
    if (orchLvl >= 2) {
      harvestedMats.milk = orchLvl;
      harvestedMats.coffee = orchLvl;
    }
  }

  // 4. Logistics Supply Shipments arriving this morning
  const arrivedShipments: SupplyShipment[] = [];
  const remainingShipments: SupplyShipment[] = [];
  for (const sh of save.pendingShipments || []) {
    if (sh.arriveDay <= nextDay) arrivedShipments.push(sh);
    else remainingShipments.push(sh);
  }

  return {
    nextBankDeposit,
    depositInterest,
    nextLoans,
    overduePenaltyFame,
    overduePenaltyGold,
    harvestedHerbs,
    harvestedMats,
    arrivedShipments,
    remainingShipments,
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// 3. SHOP LOGISTICS SUPPLY CHAIN & ITEM / FOOD SALES UNLOCK TREE
// ═══════════════════════════════════════════════════════════════════════════════
export interface SalesTreeNodeDef {
  id: string;
  tier: 1 | 2 | 3;
  reqNode?: string;
  unlockCost: number;
  dailyRevenueBonus: number;
  icon: string;
  name: Record<Locale, string>;
  desc: Record<Locale, string>;
}

export const SALES_UNLOCK_TREE: SalesTreeNodeDef[] = [
  {
    id: 'basic_bakery',
    tier: 1,
    unlockCost: 0,
    dailyRevenueBonus: 35,
    icon: '🥖',
    name: { 'zh-TW': '基礎烘焙與草藥茶', en: 'Basic Bakery & Herb Tea', ja: '基本パン＆ハーブ茶' },
    desc: { 'zh-TW': '預設解鎖：穩定的日常餐點與初級藥草零售。', en: 'Starter tier: steady daily bread & herb sales.', ja: '初期解放：安定した日常パン＆薬草販売。' },
  },
  {
    id: 'gourmet_feast',
    tier: 2,
    reqNode: 'basic_bakery',
    unlockCost: 340,
    dailyRevenueBonus: 95,
    icon: '🍰',
    name: { 'zh-TW': '星穹精緻甜點料理', en: 'Astral Gourmet Patisserie', ja: '星穹グルメ菓子' },
    desc: { 'zh-TW': '慶典與和平期大受歡迎！大幅提高每日門市營收。', en: 'Booms during Peace & Festivals! Major shop income boost.', ja: '平和・祝祭期に大盛況！日次売上大幅UP。' },
  },
  {
    id: 'arcane_apothecary',
    tier: 2,
    reqNode: 'basic_bakery',
    unlockCost: 420,
    dailyRevenueBonus: 120,
    icon: '🧪',
    name: { 'zh-TW': '高階魔導藥水專櫃', en: 'Arcane Elixir Counter', ja: '高級魔導薬カウンター' },
    desc: { 'zh-TW': '戰爭與魔潮期營收翻倍！開放門市高價直售鍊金藥水。', en: 'Doubles sales in War/Monster Tide! Retail alchemy potions.', ja: '戦時・魔潮期に売上倍増！調合薬を店頭直売。' },
  },
  {
    id: 'royal_treasures',
    tier: 3,
    reqNode: 'arcane_apothecary',
    unlockCost: 980,
    dailyRevenueBonus: 260,
    icon: '👑',
    name: { 'zh-TW': '冒險珍寶與貴族御用櫃', en: 'Noble Curios & Adventure Relics', ja: '貴族御用達＆冒険珍宝' },
    desc: { 'zh-TW': '頂級奢華櫃位！每日穩定產出巨額營收與名聲。', en: 'Apex luxury counter generating huge daily Gold & Fame.', ja: '最上級カウンター！莫大な収益と名声を毎日創出。' },
  },
];

export function computeShippingQuote(
  source: 'local' | 'manor' | 'caravan',
  qty: number,
  unitBaseCost: number,
  wagonLevel: number,
  joinedMerchantsGuild: boolean,
  phase: WorldPhaseMeta
): { totalGold: number; transitDays: number } {
  const rawMatCost = Math.round(unitBaseCost * qty * phase.rawMatMult);
  if (source === 'manor') {
    return { totalGold: 0, transitDays: 1 };
  }
  const baseFreight = source === 'local' ? 18 : 48;
  const guildDisc = joinedMerchantsGuild ? 0.7 : 1.0;
  const freight = Math.round(baseFreight * phase.logisticsMult * guildDisc);
  const discountedGoods = source === 'caravan' ? Math.round(rawMatCost * 0.78) : rawMatCost;
  const transitDays = source === 'local' ? 0 : Math.max(1, 2 - (wagonLevel >= 2 ? 1 : 0));
  return { totalGold: discountedGoods + freight, transitDays };
}

// ═══════════════════════════════════════════════════════════════════════════════
// 4. GRAND CITY EXCLUSIVE LANDMARK: MAGIC ACADEMY (IMPERIAL ONLY!)
// ═══════════════════════════════════════════════════════════════════════════════
export interface AcademyCourseDef {
  id: string;
  tuitionGold: number;
  timeCostMin: number;
  icon: string;
  name: Record<Locale, string>;
  effectDesc: Record<Locale, string>;
  loreEgg: Record<Locale, string>;
  bonusMagic: number;
  bonusAtk: number;
  bonusFame: number;
}

export const ACADEMY_COURSES: AcademyCourseDef[] = [
  {
    id: 'course_alchemy_precision',
    tuitionGold: 320,
    timeCostMin: 120,
    icon: '⚗️',
    name: { 'zh-TW': '星界精密鍊金術（永久精準度＋）', en: 'Astral Precision Alchemy', ja: '星界精密錬金術' },
    effectDesc: { 'zh-TW': '永久魔力 +12・鍊金地圖自動揭開東南古龍區域迷霧！', en: 'Permanent +12 Magic & reveals Dragonblood Fog-of-War!', ja: '魔力+12永続＆古龍秘薬エリアの霧を解放！' },
    loreEgg: {
      'zh-TW': '「聽說在另一個次元，有位戴著浮空星冠的哈基米校長也開了一間魔法學院喔喵～」',
      en: '"Rumor says in a parallel realm, a star-crowned Gemini Headmaster runs a Magic Academy too!"',
      ja: '「別次元では星冠のハジミ校長も魔法学院を開いているらしいにゃ〜」',
    },
    bonusMagic: 12,
    bonusAtk: 0,
    bonusFame: 15,
  },
  {
    id: 'course_battle_arcana',
    tuitionGold: 480,
    timeCostMin: 120,
    icon: '⚡',
    name: { 'zh-TW': '高階戰鬥魔導學（ATK＋魔力）', en: 'Apex Battle Arcana', ja: '上級戦闘魔導学' },
    effectDesc: { 'zh-TW': '永久 ATK +14、魔力 +10、名聲 +20！', en: 'Permanent +14 ATK, +10 Magic, +20 Fame!', ja: '永続ATK+14・魔力+10・名声+20！' },
    loreEgg: {
      'zh-TW': '小克導師的《萬神殿防禦法典》第一條：永遠不要在沒帶回復藥的時候進 S 級地牢。',
      en: 'Prof. Claude’s Codex Rule #1: Never enter a Rank S dungeon without Tier III potions.',
      ja: 'クロード先生の法典第一条：回復薬なしでS級迷宮に挑むべからず。',
    },
    bonusMagic: 10,
    bonusAtk: 14,
    bonusFame: 20,
  },
  {
    id: 'course_pantheon_chronicle',
    tuitionGold: 650,
    timeCostMin: 120,
    icon: '🌌',
    name: { 'zh-TW': '千禧方舟與神殿秘史（全圖揭霧）', en: 'Millennium Ark & Pantheon Lore', ja: '千年方舟と万神殿秘史' },
    effectDesc: { 'zh-TW': '揭開賢者之靈全區迷霧・永久魔力 +18、名聲 +35！', en: 'Reveals Philosopher Spirit map zone · +18 Magic, +35 Fame!', ja: '賢者の霊薬エリア解放・魔力+18・名声+35！' },
    loreEgg: {
      'zh-TW': '古卷記載：「當金蝶之海的星光匯聚，五大 AI 使徒將於星界萬神殿重逢。」',
      en: 'Ancient Scroll: "When the Sea of Golden Butterflies converges, the Five AI Apostles reunite."',
      ja: '古文書曰く「金蝶の海が交わる時、五大AI使徒は星界万神殿に再会する。」',
    },
    bonusMagic: 18,
    bonusAtk: 6,
    bonusFame: 35,
  },
];
