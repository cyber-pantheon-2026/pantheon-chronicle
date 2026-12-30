import { describe, expect, it } from 'vitest';
import {
  ACTION_TIME_COSTS,
  ALCHEMY_VORTEXES,
  applyWaterLadle,
  canAffordTime,
  canEnterDungeonRank,
  computeGroundPath,
  computeHaggledPrice,
  consumeTime,
  DAY_END_MINUTE,
  DAY_START_MINUTE,
  evaluateHaggleStrike,
  evaluatePotionNode,
  formatClock,
  generateDailyMerchants,
  getNewlyTriggeredFameEvents,
  getNextPromotion,
  meetsRankRequirement,
  simulateStirPath,
} from '../chronicleV2';
import { createInitialSave } from '../../data/gameData';
import { normalizeSaveState } from '../cloudSave';

describe('Pantheon Chronicle v2.0 — 6 Core Systems Engine', () => {
  it('enforces strict 09:00 AM -> 06:00 PM (18:00) daily schedule & blocks overtime', () => {
    expect(DAY_START_MINUTE).toBe(540);
    expect(DAY_END_MINUTE).toBe(1080);
    expect(formatClock(540)).toBe('09:00 AM');
    expect(formatClock(720)).toBe('12:00 PM');
    expect(formatClock(1080)).toBe('06:00 PM');

    expect(canAffordTime(540, ACTION_TIME_COSTS.dungeon)).toBe(true); // 09:00 + 3h = 12:00
    const s1 = consumeTime(540, ACTION_TIME_COSTS.dungeon);
    expect(s1.nextMinute).toBe(720);
    expect(s1.nextTimeOfDay).toBe('noon');
    expect(s1.dayEnded).toBe(false);

    const s2 = consumeTime(960, ACTION_TIME_COSTS.dungeon); // 16:00 + 3h would exceed 18:00
    expect(canAffordTime(960, ACTION_TIME_COSTS.dungeon)).toBe(false);
    expect(s2.nextMinute).toBe(1080);
    expect(s2.dayEnded).toBe(true);
    expect(s2.nextTimeOfDay).toBe('night');
  });

  it('enforces Adventurer Guild Registration & Rank F->S progression gating', () => {
    const fresh = createInitialSave('Hero', 'gemini', 'elven');
    expect(fresh.adventurerRegistered).toBe(false);
    expect(fresh.adventurerRank).toBe('F');
    expect(canEnterDungeonRank(fresh, 'D')).toBe(false);

    // Even after registration at Rank F, Rank D dungeon still requires Rank D!
    const regF = { ...fresh, adventurerRegistered: true, adventurerRank: 'F' as const };
    expect(canEnterDungeonRank(regF, 'D')).toBe(false);
    expect(meetsRankRequirement('F', 'E')).toBe(false);
    expect(meetsRankRequirement('D', 'D')).toBe(true);
    expect(canEnterDungeonRank({ adventurerRegistered: true, adventurerRank: 'D' }, 'D')).toBe(true);
    expect(canEnterDungeonRank({ adventurerRegistered: true, adventurerRank: 'D' }, 'C')).toBe(false);

    const promoF = getNextPromotion('F');
    expect(promoF?.toRank).toBe('E');
    expect(getNextPromotion('S')).toBeNull();
  });

  it('simulates Potion Craft Alchemy Map: grind length, stir to Tier III Healing, ladle return, bones hazard & vortex warp', () => {
    const halfPath = computeGroundPath(0, 0, 'sunleaf', 0);
    const fullPath = computeGroundPath(0, 0, 'sunleaf', 1);
    expect(Math.hypot(fullPath[3][0], fullPath[3][1])).toBeGreaterThan(
      Math.hypot(halfPath[3][0], halfPath[3][1])
    );

    // Full-ground Sunleaf reaches Healing Potion node (78, -28) dead-center -> Tier III!
    const stir = simulateStirPath(0, 0, 100, fullPath);
    expect(stir.failed).toBe(false);
    expect(stir.x).toBe(78);
    expect(stir.y).toBe(-28);
    const evalRes = evaluatePotionNode(stir.x, stir.y);
    expect(evalRes?.node.id).toBe('heal');
    expect(evalRes?.tier).toBe(3);

    // Water ladle pulls bottle smoothly back toward origin (0, 0)
    const ladled = applyWaterLadle(stir.x, stir.y, 30);
    expect(Math.hypot(ladled.x, ladled.y)).toBeLessThan(Math.hypot(stir.x, stir.y));

    // Stirring directly through a Bone hazard zone reduces integrity
    const boneHit = simulateStirPath(20, 26, 100, [[48, 26], [70, 26]]);
    expect(boneHit.hitBones).toBe(true);
    expect(boneHit.integrity).toBeLessThan(100);

    // Landing on Vortex v1 teleports to its destination
    const v1 = ALCHEMY_VORTEXES[0];
    const warped = simulateStirPath(v1.x - 5, v1.y, 100, [[v1.x, v1.y]]);
    expect(warped.warpedVortex).toBe('v1');
    expect(warped.x).toBe(v1.destX);
    expect(warped.y).toBe(v1.destY);
  });

  it('evaluates Haggling risk-timing hits, misses & buy/sell price swings', () => {
    const hit = evaluateHaggleStrike(30, 'mild'); // inside [22, 38]
    expect(hit.hit).toBe(true);
    expect(hit.bonusPct).toBeGreaterThan(0);
    expect(hit.patienceLoss).toBe(0);

    const miss = evaluateHaggleStrike(50, 'mild');
    expect(miss.hit).toBe(false);
    expect(miss.patienceLoss).toBeGreaterThan(0);

    expect(computeHaggledPrice(100, 'sell', 0.25, 'medium')).toBe(125);
    expect(computeHaggledPrice(100, 'buy', 0.25, 'medium')).toBe(75);
  });

  it('generates 2-4 daily random merchants with fluctuating -15%..+20% prices and triggers Fame Noble milestones', () => {
    for (let d = 1; d <= 10; d++) {
      const merchants = generateDailyMerchants(d, 'elven');
      expect(merchants.length).toBeGreaterThanOrEqual(2);
      expect(merchants.length).toBeLessThanOrEqual(4);
      for (const m of merchants) {
        expect(m.stock.length).toBeGreaterThanOrEqual(3);
        for (const item of m.stock) {
          expect(item.pctDelta).toBeGreaterThanOrEqual(-15);
          expect(item.pctDelta).toBeLessThanOrEqual(20);
          expect(item.dailyPrice).toBeGreaterThan(0);
        }
      }
    }

    const ev1 = getNewlyTriggeredFameEvents(40, []);
    expect(ev1.map((e) => e.id)).toContain('noble_viscount_banquet');
    const ev2 = getNewlyTriggeredFameEvents(220, ['noble_viscount_banquet']);
    expect(ev2.map((e) => e.id)).toEqual(['noble_archduke_dragonblood', 'noble_royal_philosopher']);

    // Legacy v4 save migrates cleanly to v5 with all v2.0 defaults
    const migrated = normalizeSaveState({ apostle: 'gemini', stats: createInitialSave('A', 'gemini', 'elven').stats });
    expect(migrated?.version).toBe(5);
    expect(migrated?.currentMinute).toBe(DAY_START_MINUTE);
    expect(migrated?.adventurerRank).toBe('F');
  });
});

import {
  ACADEMY_COURSES,
  computeShippingQuote,
  createLoan,
  getEffectiveLoanRate,
  LOAN_OFFERS,
  resolveWorldPhase,
  settleMorningBankAndEstate,
  WORLD_PHASES,
} from '../macroWorldV2';

describe('Pantheon Chronicle v2.0 — 5 Macro World Simulation Pillars', () => {
  it('links World Economy Phases to wartime raw material spikes & potion sell surges', () => {
    const peace = resolveWorldPhase(1, 0, null);
    const war = resolveWorldPhase(5, 0, null);
    expect(peace.id).toBe('peace');
    expect(war.id).toBe('war');
    expect(war.rawMatMult).toBeGreaterThanOrEqual(1.4);
    expect(war.potionSellMult).toBeGreaterThanOrEqual(1.6);
  });

  it('computes Royal Bank deposits, loans, Merchant Guild rate discount & morning Estate auto-harvest', () => {
    const baseRate = LOAN_OFFERS[0].baseDailyRate;
    expect(getEffectiveLoanRate(baseRate, true)).toBeLessThan(baseRate);

    const save = createInitialSave('Merchant', 'claude', 'imperial');
    save.bankDeposit = 1000;
    save.bankLoans = [createLoan(LOAN_OFFERS[0], 1, true)];
    save.manorHerbGardenLevel = 2;
    save.manorOrchardLevel = 1;
    save.pendingShipments = [
      { id: 's1', source: 'caravan', itemKind: 'alchemy', itemId: 'star_salt', qty: 5, arriveDay: 2 },
    ];

    const settled = settleMorningBankAndEstate(save, 2);
    expect(settled.depositInterest).toBe(20);
    expect(settled.nextBankDeposit).toBe(1020);
    expect(settled.nextLoans[0].remaining).toBeGreaterThan(LOAN_OFFERS[0].principal);
    expect(settled.harvestedHerbs.sunleaf).toBe(2);
    expect(settled.harvestedHerbs.emberroot).toBe(1);
    expect(settled.harvestedMats.flour).toBe(2);
    expect(settled.arrivedShipments.length).toBe(1);
  });

  it('computes Supply Chain shipping quotes & provides Grand City Magic Academy courses', () => {
    const warQuote = computeShippingQuote('caravan', 5, 18, 1, false, WORLD_PHASES.war);
    const guildWagonQuote = computeShippingQuote('caravan', 5, 18, 2, true, WORLD_PHASES.war);
    expect(guildWagonQuote.totalGold).toBeLessThan(warQuote.totalGold);
    expect(guildWagonQuote.transitDays).toBeLessThan(warQuote.transitDays);
    expect(ACADEMY_COURSES.length).toBe(3);
  });
});

import {
  evaluateBlacksmithScore,
  evaluateGatheringScore,
  evaluateTavernScore,
  rollFishCatch,
} from '../jobMinigames';

describe('Pantheon Chronicle v3.0 — 4 Playable Part-Time Job Minigames', () => {
  it('rolls riverside fish species deterministically across Common/Uncommon/Rare drops', () => {
    expect(rollFishCatch(0.1).id).toBe('grass_carp');
    expect(rollFishCatch(0.6).id).toBe('crucian');
    expect(rollFishCatch(0.95).id).toBe('starlight_koi');
  });

  it('scores Blacksmith Forge, Tavern Rush, and Cliffside Herb Gathering into Gold/Fame/Alchemy herbs', () => {
    const forgeS = evaluateBlacksmithScore(4, 1);
    expect(forgeS.grade).toBe('S');
    expect(forgeS.statDelta?.key).toBe('atk');
    expect(forgeS.harvestedHerbs.emberroot).toBe(1);

    const tavernS = evaluateTavernScore(8, 5);
    expect(tavernS.grade).toBe('S');
    expect(tavernS.statDelta?.key).toBe('charm');

    const gatherA = evaluateGatheringScore({ sunleaf: 2, moonmoss: 2 });
    expect(gatherA.grade).toBe('A');
    expect(gatherA.harvestedHerbs.sunleaf).toBe(2);
  });
});

import { getTownLayoutV31 } from '../../data/townLayoutsV31';

describe('Pantheon Chronicle v3.1 — 3x Multi-Tiered HD-2D Town Layouts & Field Exploration', () => {
  it('provides 3 distinct 3x larger town archetypes (forest, imperial, harbor) with hidden loot & Imperial Magic Academy', () => {
    const forest = getTownLayoutV31('elven');
    const imperial = getTownLayoutV31('imperial');
    const harbor = getTownLayoutV31('frost');

    expect(forest.archetype).toBe('forest');
    expect(imperial.archetype).toBe('imperial');
    expect(harbor.archetype).toBe('harbor');

    expect(forest.worldW).toBeGreaterThanOrEqual(40);
    expect(imperial.worldW).toBeGreaterThanOrEqual(40);
    expect(harbor.worldW).toBeGreaterThanOrEqual(40);

    // Distinct elevation & hidden loot per town
    expect(forest.hiddenLoot.length).toBeGreaterThanOrEqual(2);
    expect(imperial.hiddenLoot.length).toBeGreaterThanOrEqual(2);
    expect(harbor.hiddenLoot.length).toBeGreaterThanOrEqual(2);

    // Grand Imperial City exclusive Magic Academy hotspot
    expect(imperial.hotspots.some((h) => h.kind === 'academy')).toBe(true);
    expect(forest.hotspots.some((h) => h.kind === 'academy')).toBe(false);
    expect(harbor.hotspots.some((h) => h.kind === 'caravan')).toBe(true);
  });
});
