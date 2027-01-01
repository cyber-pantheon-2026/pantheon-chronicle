import React, { useEffect, useState } from 'react';
import { Backpack, Settings, User } from 'lucide-react';
import {
  ActivityTheaterResult,
  AlchemyIngredientId,
  ApostleId,
  BrewedPotion,
  CgId,
  ClassId,
  DropId,
  DungeonRank,
  EquipSlot,
  Locale,
  MaterialId,
  PartyMember,
  SaveState,
  ScreenMode,
  ShopOwnership,
  ShopState,
  ShopType,
  TIME_ORDER,
  TownDungeonInstance,
  TownId,
} from './types';
import {
  ACTION_TIME_COSTS,
  canAffordTime,
  canEnterDungeonRank,
  consumeTime,
  DAY_END_MINUTE,
  DAY_START_MINUTE,
  FAME_MILESTONE_EVENTS,
  findMatchingPotionIndex,
  formatClock,
  formatDurationHours,
  getNewlyTriggeredFameEvents,
  getNextPromotion,
  getPotionTierLabel,
  minuteToTimeOfDay,
  POTION_NODE_MAP,
  type DailyMerchant,
  type MerchantStockItem,
  type TradeRouteDef,
} from './engine/chronicleV2';
import {
  ALCHEMIST_GUILD_FEE,
  computeShippingQuote,
  createLoan,
  MERCHANTS_GUILD_FEE,
  resolveWorldPhase,
  SALES_UNLOCK_TREE,
  settleMorningBankAndEstate,
  type AcademyCourseDef,
  type LoanOfferDef,
  type SalesTreeNodeDef,
} from './engine/macroWorldV2';
import { AlchemyMapModal } from './components/AlchemyMapModal';
import { HaggleModal } from './components/HaggleModal';
import { ChronicleV2HubModal, type V2HubTab } from './components/ChronicleV2HubModal';
import { TownHD2DScreen } from './components/TownHD2DScreen';
import { JobMinigameModal } from './components/JobMinigameModal';
import type { JobMinigameKind, JobMinigameOutcome } from './engine/jobMinigames';
import { TRANSLATIONS } from './i18n';
import {
  COUNTRIES,
  COUNTRY_MAP_COST,
  createEmptyShop,
  createInitialSave,
  EQUIP_ITEMS,
  EquipItemDef,
  getTravelQuote,
  HOUSE_TIERS,
  JobDef,
  MANOR_WORKER_DAILY_WAGE,
  MONSTER_DROPS,
  RecipeDef,
  SHOP_RENT_DEPOSIT,
  TOWNS,
  WORLD_MAP_COST,
} from './data/gameData';
import { QuestDef } from './data/quests';
import { DialogueContext, getDialogueLines } from './data/dialogue';
import { clearLocalSave, loadLocalSave, persistLocalSave } from './engine/cloudSave';
import { bgm } from './engine/audio';
import { CreatorScreen } from './components/CreatorScreen';
import { HomeInterior25D } from './components/HomeInterior25D';
import { FacilityKind, TownFacilityScreen } from './components/TownFacilityScreen';
import { OutskirtsScreen } from './components/OutskirtsScreen';
import { Dungeon3D, DungeonResult } from './components/Dungeon3D';
import { ActivityTheaterModal } from './components/ActivityTheaterModal';
import { QuestLogModal } from './components/QuestLogModal';
import { InventoryModal } from './components/InventoryModal';
import { CgGalleryModal } from './components/CgGalleryModal';
import { CloudSaveModal } from './components/CloudSaveModal';
import { VnDialogueBox } from './components/VnDialogueBox';
import {
  CharacterMenuModal,
  DungeonPortalModal,
  RankDetailModal,
  SettingsModal,
  WorldEventModal,
  WorldMapModal,
} from './components/ChronicleModals';
import { WORLD_SCENES, type WorldSceneId } from './data/worldScenes';

const LOCALE_KEY = 'cp-chronicle-locale';

function settleMorningManors(save: SaveState): { nextMaterials: Record<MaterialId, number>; wageCost: number; harvestSummary: string[] } {
  const nextMaterials = { ...save.materials };
  let wageCost = 0;
  const harvestSummary: string[] = [];
  for (const tw of TOWNS) {
    const m = save.manorsByTown?.[tw.id];
    if (m && m.owned && m.workers > 0) {
      const wage = m.workers * MANOR_WORKER_DAILY_WAGE;
      const qty = m.workers * 2;
      wageCost += wage;
      nextMaterials[m.crop] = (nextMaterials[m.crop] || 0) + qty;
      harvestSummary.push(`${m.crop} +${qty}`);
    }
  }
  return { nextMaterials, wageCost, harvestSummary };
}

function advanceTime(save: SaveState): { day: number; timeOfDay: SaveState['timeOfDay']; passiveGold: number } {
  const idx = TIME_ORDER.indexOf(save.timeOfDay);
  if (idx < TIME_ORDER.length - 1) {
    return { day: save.day, timeOfDay: TIME_ORDER[idx + 1], passiveGold: 0 };
  }
  let passiveGold = 0;
  for (const tw of TOWNS) {
    const st = save.shopsByTown?.[tw.id];
    if (st && st.opened && !st.closed) {
      const rent = st.ownership === 'owned' ? 0 : tw.shopRentDaily * st.branches;
      passiveGold += Math.max(0, st.staffCount * 45 * st.branches - rent);
    }
  }
  return { day: save.day + 1, timeOfDay: 'morning', passiveGold };
}

export default function App() {
  const [locale, setLocale] = useState<Locale>(() => {
    const saved = localStorage.getItem(LOCALE_KEY) as Locale | null;
    return saved === 'en' || saved === 'ja' || saved === 'zh-TW' ? saved : 'zh-TW';
  });

  const [save, setSave] = useState<SaveState | null>(() => loadLocalSave());
  const [screen, setScreen] = useState<ScreenMode>(() => {
    const existing = loadLocalSave();
    return existing ? existing.location : 'creator';
  });

  const [activeDungeon, setActiveDungeon] = useState<TownDungeonInstance | null>(null);
  const [muted, setMuted] = useState(() => bgm.isMuted());
  const [volume, setVolume] = useState(() => bgm.getVolume());
  const [toast, setToast] = useState<string | null>(null);
  const [theater, setTheater] = useState<ActivityTheaterResult | null>(null);
  const [questsOpen, setQuestsOpen] = useState(false);
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [cgOpen, setCgOpen] = useState(false);
  const [cloudOpen, setCloudOpen] = useState(false);
  const [alchemyOpen, setAlchemyOpen] = useState(false);
  const [v2HubTab, setV2HubTab] = useState<V2HubTab | null>(null);
  const [activeJobGame, setActiveJobGame] = useState<JobMinigameKind | null>(null);
  const [haggleReq, setHaggleReq] = useState<{
    mode: 'buy' | 'sell';
    merchantId: string;
    merchantName: string;
    itemLabel: string;
    basePrice: number;
    onSuccess: (finalPrice: number) => void;
  } | null>(null);
  const [newGameConfirm, setNewGameConfirm] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [rankModalOpen, setRankModalOpen] = useState(false);
  const [worldEventModalOpen, setWorldEventModalOpen] = useState(false);
  const [worldMapOpen, setWorldMapOpen] = useState(false);
  const [charMenuTab, setCharMenuTab] = useState<'character' | 'party' | null>(null);
  const [dungeonPortalOpen, setDungeonPortalOpen] = useState(false);
  const [vnOpen, setVnOpen] = useState(false);
  const [activeScene, setActiveScene] = useState<Exclude<WorldSceneId, 'home'>>('starlight_town');
  const [sceneSpawn, setSceneSpawn] = useState<{ x: number; z: number } | null>(null);
  const [pinnedQuestIds, setPinnedQuestIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('cp-chronicle-pinned-quests');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [vnText, setVnText] = useState<string | null>(null);
  const [vnLineIdx, setVnLineIdx] = useState(0);
  const [standeeHopKey, setStandeeHopKey] = useState(0);

  const t = TRANSLATIONS[locale];

  useEffect(() => {
    if (!vnText) return;
    const id = setTimeout(() => setVnText(null), 5500);
    return () => clearTimeout(id);
  }, [vnText, standeeHopKey]);

  useEffect(() => {
    setVnText(null);
  }, [screen]);

  const handleTapStandee = (context: DialogueContext) => {
    if (!save) return;
    const lines = getDialogueLines(save.apostle, context, locale);
    const nextIdx = (vnLineIdx + 1) % lines.length;
    setVnLineIdx(nextIdx);
    setVnText(lines[nextIdx]);
    setStandeeHopKey((k) => k + 1);
  };

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2800);
  };

  useEffect(() => {
    if (save) persistLocalSave(save);
  }, [save]);

  const changeLocale = (next: Locale) => {
    setLocale(next);
    localStorage.setItem(LOCALE_KEY, next);
  };

  useEffect(() => {
    const unlock = () => bgm.unlock();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  useEffect(() => {
    bgm.playTrack(screen === 'dungeon' ? 'battle' : 'town');
  }, [screen]);

  const isAnyModalOpen = Boolean(
    settingsOpen ||
      rankModalOpen ||
      worldEventModalOpen ||
      worldMapOpen ||
      charMenuTab ||
      dungeonPortalOpen ||
      questsOpen ||
      inventoryOpen ||
      cgOpen ||
      cloudOpen ||
      alchemyOpen ||
      v2HubTab ||
      activeJobGame ||
      haggleReq ||
      theater ||
      newGameConfirm ||
      vnOpen
  );

  // Real-Time Advancing Clock: 1 in-game minute = 1 real second while roaming; auto-pauses in ANY modal/menu!
  useEffect(() => {
    const isRoaming = screen === 'town_map' || screen === 'home' || screen === 'outskirts';
    if (!save || !isRoaming || isAnyModalOpen) return;
    const iv = window.setInterval(() => {
      setSave((prev) => {
        if (!prev || prev.currentMinute >= DAY_END_MINUTE) return prev;
        const nextMin = Math.min(DAY_END_MINUTE, prev.currentMinute + 1);
        return {
          ...prev,
          currentMinute: nextMin,
          timeOfDay: minuteToTimeOfDay(nextMin),
        };
      });
    }, 1000);
    return () => window.clearInterval(iv);
  }, [Boolean(save), screen, isAnyModalOpen]);

  // Global RPG menu shortcuts: [C] Character, [P] Party, [B] Inventory, [M] World Map (in home too)
  useEffect(() => {
    if (!save || screen === 'creator' || screen === 'dungeon') return;
    const onKD = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea') return;
      const k = e.key.toLowerCase();
      if (k === 'c') {
        e.preventDefault();
        setCharMenuTab((cur) => (cur === 'character' ? null : 'character'));
      } else if (k === 'p') {
        e.preventDefault();
        setCharMenuTab((cur) => (cur === 'party' ? null : 'party'));
      } else if (k === 'b') {
        e.preventDefault();
        setInventoryOpen((o) => !o);
      } else if (k === 'm' && screen === 'home') {
        e.preventDefault();
        setWorldMapOpen((o) => !o);
      } else if (k === 'escape') {
        setSettingsOpen(false);
        setRankModalOpen(false);
        setWorldEventModalOpen(false);
        setWorldMapOpen(false);
        setCharMenuTab(null);
        setDungeonPortalOpen(false);
      }
    };
    window.addEventListener('keydown', onKD);
    return () => window.removeEventListener('keydown', onKD);
  }, [Boolean(save), screen]);

  const handleTogglePinQuest = (questId: string) => {
    setPinnedQuestIds((prev) => {
      const exists = prev.includes(questId);
      const next = exists ? prev.filter((id) => id !== questId) : [...prev, questId].slice(0, 5);
      try {
        localStorage.setItem('cp-chronicle-pinned-quests', JSON.stringify(next));
      } catch {
        // ignore storage error
      }
      return next;
    });
  };

  const handleEnterDungeonDirect = (dungeon: TownDungeonInstance) => {
    if (!save) return;
    if (dungeon.rank !== 'D' && !canEnterDungeonRank(save, dungeon.rank)) {
      showToast(`🏅 進入 ${dungeon.rank} 級地下城需要冒險家 Rank ${dungeon.rank}！`);
      return;
    }
    const cost = ACTION_TIME_COSTS.dungeon;
    const { nextMinute, nextTimeOfDay } = consumeTime(save.currentMinute, Math.min(cost, Math.max(0, DAY_END_MINUTE - save.currentMinute)));
    setSave({ ...save, currentMinute: nextMinute, timeOfDay: nextTimeOfDay });
    setDungeonPortalOpen(false);
    setActiveDungeon(dungeon);
    setScreen('dungeon');
  };

  const handleHotbarSkill = (slot: 1 | 2 | 3 | 4 | 5) => {
    if (!save) return;
    if (slot === 1) {
      showToast(locale === 'en' ? '✨ [1] Starlight Radar scanning area!' : '✨ [1] 星光探索雷達掃描中！');
    } else if (slot === 2) {
      showToast(locale === 'en' ? '🔮 [2] Arcane Sense pulsed nearby!' : '🔮 [2] 魔導感知：附近隱藏寶物已標記！');
    } else if (slot === 3) {
      showToast(locale === 'en' ? '⚡ [3] Gale Step active (+Speed 8s)!' : '⚡ [3] 疾風步發動！移動速度大幅提升 8 秒！');
    } else if (slot === 4) {
      if (save.stats.stamina >= save.stats.maxStamina) {
        showToast(locale === 'en' ? '💚 HP/Stamina is already full!' : '💚 體力已全滿！');
        return;
      }
      setSave((prev) =>
        prev
          ? {
              ...prev,
              stats: {
                ...prev.stats,
                stamina: Math.min(prev.stats.maxStamina, prev.stats.stamina + 18),
              },
            }
          : prev
      );
      showToast(locale === 'en' ? '💚 [4] Starlight Heal restored +18 HP!' : '💚 [4] 治癒微光發動！回復 +18 HP/體力！');
    } else if (slot === 5) {
      if (save.joinedAlchemistGuild) {
        setAlchemyOpen(true);
      } else {
        setWorldEventModalOpen(true);
      }
    }
  };

  // Playwright QA Debug Helper
  useEffect(() => {
    (window as unknown as Record<string, unknown>).__CHRONICLE_APP_DEBUG__ = {
      getState: () => ({
        screen,
        activeScene,
        currentMinute: save?.currentMinute ?? null,
        isAnyModalOpen,
        adventurerRank: save?.adventurerRank ?? null,
      }),
      switchScene: (next: WorldSceneId, sp?: { x: number; z: number }) => {
        if (next === 'home') {
          setScreen('home');
        } else {
          setActiveScene(next);
          setSceneSpawn(sp ?? WORLD_SCENES[next].defaultSpawn);
          setScreen('town_map');
        }
      },
      openDungeonPortal: () => setDungeonPortalOpen(true),
      openWorldMap: () => setWorldMapOpen(true),
    };
    return () => {
      delete (window as unknown as Record<string, unknown>).__CHRONICLE_APP_DEBUG__;
    };
  }, [screen, activeScene, save?.currentMinute, save?.adventurerRank, isAnyModalOpen]);

  const handleStartNewJourney = (playerName: string, apostle: ApostleId, town: TownId) => {
    const fresh = createInitialSave(playerName, apostle, town);
    setSave(fresh);
    setScreen('home');
  };

  const handleConfirmReset = () => {
    clearLocalSave();
    setSave(null);
    setNewGameConfirm(false);
    setScreen('creator');
  };

  const isCurfewBlocked = (s: SaveState) => s.currentMinute >= 1080 || s.timeOfDay === 'night' || s.stats.fatigue >= 85;

  const checkAndTriggerFameEvents = (nextSave: SaveState): SaveState => {
    const newly = getNewlyTriggeredFameEvents(nextSave.stats.fame, nextSave.triggeredFameEvents);
    if (newly.length === 0) return nextSave;
    const first = newly[0];
    showToast(`👑 ${first.title[locale]}`);
    return {
      ...nextSave,
      triggeredFameEvents: [...nextSave.triggeredFameEvents, ...newly.map((e) => e.id)],
    };
  };

  const handleRunJob = (job: JobDef) => {
    if (!save) return;
    if (isCurfewBlocked(save) || !canAffordTime(save.currentMinute, ACTION_TIME_COSTS.notice_job)) {
      showToast(
        locale === 'en'
          ? `Not enough time before 06:00 PM (needs ${formatDurationHours(ACTION_TIME_COSTS.notice_job)})!`
          : `今日 18:00 前剩餘時間不足（此委託需 ⏱️${formatDurationHours(ACTION_TIME_COSTS.notice_job)}），請先回房睡覺！`
      );
      return;
    }
    const great = Math.random() < 0.32 + save.stats.mood * 0.002;
    const mult = great ? 1.35 : 1.0;
    const goldGain = Math.round(job.gold * mult);
    const statGain = Math.round(job.statGain * mult);
    const { nextMinute, nextTimeOfDay } = consumeTime(save.currentMinute, ACTION_TIME_COSTS.notice_job);

    const nextStats = {
      ...save.stats,
      gold: save.stats.gold + goldGain,
      fatigue: Math.min(100, save.stats.fatigue + job.fatigue),
      stamina: Math.max(10, save.stats.stamina - 12),
      mood: Math.max(0, Math.min(100, save.stats.mood + (great ? 6 : -2))),
      [job.statKey]:
        job.statKey === 'stamina'
          ? Math.min(save.stats.maxStamina, save.stats.stamina + statGain)
          : save.stats[job.statKey] + statGain,
    };

    const updated = checkAndTriggerFameEvents({
      ...save,
      currentMinute: nextMinute,
      timeOfDay: nextTimeOfDay,
      guildMerit: save.guildMerit + (save.adventurerRegistered ? 12 : 0),
      stats: nextStats,
      jobsCompleted: save.jobsCompleted + 1,
    });
    setSave(updated);
    setTheater({
      title: `${job.name[locale]} (⏱️${formatDurationHours(ACTION_TIME_COSTS.notice_job)})`,
      subtitle: `${t.townJobsPin} · ${formatClock(nextMinute)}`,
      lines: job.lines[locale],
      isGreatSuccess: great,
      deltas: [
        { label: t.statGold, value: `+${goldGain} G`, positive: true },
        { label: job.statKey.toUpperCase(), value: `+${statGain}`, positive: true },
        ...(save.adventurerRegistered ? [{ label: 'MERIT', value: '+12', positive: true }] : []),
        { label: t.statFatigue, value: `+${job.fatigue}`, positive: false },
      ],
    });
  };

  // Sleeping at owned home ALWAYS transitions to next day 09:00 AM + settles Bank/Loans, Estate Herb Garden, Shipments & Sales Tree!
  const handleSleepHome = () => {
    if (!save) return;
    const nextDay = save.day + 1;
    const localTier = save.ownedHouses[save.town] || 1;
    const tierDef = HOUSE_TIERS.find((h) => h.tier === localTier) || HOUSE_TIERS[0];
    const { passiveGold } = advanceTime({ ...save, timeOfDay: 'night' });
    const { nextMaterials, wageCost } = settleMorningManors(save);
    const macro = settleMorningBankAndEstate(save, nextDay);
    const worldPhase = resolveWorldPhase(nextDay, save.mainQuestIndex, save.worldPhaseOverride);

    // Add Estate Orchard materials + arrived shipments
    const mergedMaterials = { ...nextMaterials };
    for (const [k, v] of Object.entries(macro.harvestedMats)) {
      if (v) mergedMaterials[k as MaterialId] = (mergedMaterials[k as MaterialId] || 0) + v;
    }
    const mergedHerbs = { ...save.alchemyIngredients };
    for (const [k, v] of Object.entries(macro.harvestedHerbs)) {
      if (v) mergedHerbs[k as AlchemyIngredientId] = (mergedHerbs[k as AlchemyIngredientId] || 0) + v;
    }
    for (const sh of macro.arrivedShipments) {
      if (sh.itemKind === 'alchemy') {
        mergedHerbs[sh.itemId as AlchemyIngredientId] = (mergedHerbs[sh.itemId as AlchemyIngredientId] || 0) + sh.qty;
      } else {
        mergedMaterials[sh.itemId as MaterialId] = (mergedMaterials[sh.itemId as MaterialId] || 0) + sh.qty;
      }
    }

    // Sales Unlock Tree passive daily shop bonus
    const salesBonus = SALES_UNLOCK_TREE.filter((n) => save.unlockedSalesNodes.includes(n.id)).reduce(
      (sum, n) => sum + n.dailyRevenueBonus,
      0
    );
    const totalShopPassive = Math.round((passiveGold + (save.shop.opened ? salesBonus : 0)) * worldPhase.foodLuxuryMult);

    setSave({
      ...save,
      day: nextDay,
      timeOfDay: 'morning',
      currentMinute: DAY_START_MINUTE,
      materials: mergedMaterials,
      alchemyIngredients: mergedHerbs,
      bankDeposit: macro.nextBankDeposit,
      bankLoans: macro.nextLoans,
      pendingShipments: macro.remainingShipments,
      stats: {
        ...save.stats,
        stamina: save.stats.maxStamina,
        fatigue: Math.max(0, save.stats.fatigue - tierDef.sleepFatigueDrop),
        mood: Math.min(100, save.stats.mood + 18),
        fame: Math.max(0, save.stats.fame - macro.overduePenaltyFame),
        gold: Math.max(0, save.stats.gold + totalShopPassive - wageCost),
      },
    });
    if (macro.arrivedShipments.length > 0 || Object.keys(macro.harvestedHerbs).length > 0) {
      showToast(`🌅 09:00 AM 莊園收成與物流包裹已入庫！`);
    }
    setTheater({
      title: `${tierDef.name[locale]} · 09:00 AM`,
      subtitle: `${t.dayLabel.replace('{d}', String(nextDay))} · ${worldPhase.icon} ${worldPhase.name[locale]}`,
      lines:
        locale === 'en'
          ? ['Waking up refreshed at 09:00 AM!', `Daily Gazette: ${worldPhase.headline.en}`]
          : locale === 'ja'
          ? ['自宅のふかふかベッドで翌朝までぐっすり就寝…', 'おはよう！疲れがしっかり抜けて清々しい朝を迎えた！']
          : ['在溫暖的自宅安心沉睡直到隔日清晨…', '早安！體力全滿，疲勞也大幅消散，迎接全新一天！'],
      isGreatSuccess: true,
      deltas: [
        { label: t.statStamina, value: 'MAX', positive: true },
        { label: t.statFatigue, value: `-${tierDef.sleepFatigueDrop}`, positive: true },
        ...(passiveGold > 0 ? [{ label: t.statGold, value: `+${passiveGold} G`, positive: true }] : []),
      ],
    });
  };

  const handleSleepInn = () => {
    if (!save) return;
    const townDef = TOWNS.find((tw) => tw.id === save.town) || TOWNS[0];
    if (save.stats.gold < townDef.innCost) {
      showToast(t.notEnoughGold);
      return;
    }
    const passiveGold =
      save.shop.opened && !save.shop.closed ? save.shop.staffCount * 45 * save.shop.branches : 0;
    setSave({
      ...save,
      day: save.day + 1,
      timeOfDay: 'morning',
      stats: {
        ...save.stats,
        gold: save.stats.gold - townDef.innCost + passiveGold,
        stamina: save.stats.maxStamina,
        fatigue: Math.max(0, save.stats.fatigue - 48),
        mood: Math.min(100, save.stats.mood + 12),
      },
    });
    setTheater({
      title: locale === 'en' ? 'Town Inn Stay' : locale === 'ja' ? '宿屋に宿泊' : '城鎮旅館住宿',
      subtitle: t.townNames[save.town],
      lines:
        locale === 'en'
          ? ['Warm soup and a safe bed at the local inn…', 'Slept soundly until morning!']
          : locale === 'ja'
          ? ['温かいスープと安心のベッドで宿屋に一泊…', '翌朝までぐっすり眠って元気回復！']
          : ['在城鎮旅館享用熱湯並安穩入眠…', '一覺睡到隔日清晨，精神飽滿！'],
      isGreatSuccess: true,
      deltas: [
        { label: t.statGold, value: `-${townDef.innCost} G`, positive: false },
        { label: t.statFatigue, value: '-48', positive: true },
      ],
    });
  };

  // Camping outdoors: FREE, does NOT recover fatigue, 45% Bandit/Monster ambush risk!
  const handleCampOutdoors = () => {
    if (!save) return;
    const ambushed = Math.random() < 0.45;
    const stolen = ambushed ? Math.min(save.stats.gold, 45) : 0;
    setSave({
      ...save,
      day: save.day + 1,
      timeOfDay: 'morning',
      stats: {
        ...save.stats,
        gold: save.stats.gold - stolen,
        stamina: Math.max(25, save.stats.stamina - (ambushed ? 25 : 5)),
        mood: Math.max(0, save.stats.mood - (ambushed ? 18 : 8)),
        // Intentionally does NOT recover fatigue!
      },
    });
    setTheater({
      title: locale === 'en' ? 'Outdoor Camp' : locale === 'ja' ? '野外で野宿' : '野外露宿',
      subtitle: t.townNames[save.town],
      lines: ambushed
        ? locale === 'en'
          ? ['Shadows crept near the campfire at midnight—bandits ambushed you!', 'Escaped by dawn, but lost gold and got zero rest…']
          : locale === 'ja'
          ? ['真夜中の焚き火に盗賊が襲来！必死に応戦して朝を迎えた…', '疲労は全く抜けず、金貨も奪われてしまった…']
          : ['半夜營火旁竟然遭到盜賊與魔物襲擊！', '勉強撐到天亮，疲勞完全沒有恢復還損失了金幣…']
        : locale === 'en'
        ? ['Chilly night air under the stars…', 'Survived until dawn safely, though fatigue did not recover.']
        : locale === 'ja'
        ? ['星空の下で冷え込む野宿の一夜…', '無事朝を迎えたが、疲れはほとんど取れなかった。']
        : ['伴著微涼夜風勉強度過一晚…', '雖然平安迎來清晨，但野外露宿並不會消除疲勞。'],
      isGreatSuccess: false,
      deltas: [
        { label: t.statFatigue, value: '±0', positive: false },
        ...(stolen > 0 ? [{ label: t.statGold, value: `-${stolen} G`, positive: false }] : []),
      ],
    });
  };

  const handleHomeActivity = (kind: 'cook' | 'train' | 'alchemy') => {
    if (!save || isCurfewBlocked(save)) {
      showToast(t.tooTired);
      return;
    }
    const { day, timeOfDay, passiveGold } = advanceTime(save);
    if (kind === 'cook') {
      setSave({
        ...save,
        day,
        timeOfDay,
        stats: {
          ...save.stats,
          gold: save.stats.gold + passiveGold,
          mood: Math.min(100, save.stats.mood + 20),
          charm: save.stats.charm + 6,
          stamina: save.stats.maxStamina,
          fatigue: Math.min(100, save.stats.fatigue + 8),
        },
      });
      setTheater({
        title: locale === 'en' ? 'Home Cooking' : locale === 'ja' ? '自宅キッチン料理' : '居家烹飪做菜',
        subtitle: t.homeTitle,
        lines:
          locale === 'en'
            ? ['Simmering aromatic starlight stew in your own kitchen…', 'Delicious! Mood and Charm soared!']
            : locale === 'ja'
            ? ['自宅キッチンで特製星光シチューをことこと煮込み中…', '絶品！機嫌と魅力が大きくアップした！']
            : ['在專屬廚房裡慢火燉煮香氣四溢的星光料理…', '超級美味！心情大好、魅力也隨之提升！'],
        isGreatSuccess: true,
        deltas: [
          { label: t.statCharm, value: '+6', positive: true },
          { label: t.statMood, value: '+20', positive: true },
        ],
      });
    } else if (kind === 'train') {
      setSave({
        ...save,
        day,
        timeOfDay,
        stats: {
          ...save.stats,
          gold: save.stats.gold + passiveGold,
          atk: save.stats.atk + 3,
          def: save.stats.def + 2,
          fatigue: Math.min(100, save.stats.fatigue + 16),
        },
      });
      setTheater({
        title: locale === 'en' ? 'Private Training Yard' : locale === 'ja' ? '個人訓練場' : '個人訓練場特訓',
        subtitle: t.homeTitle,
        lines:
          locale === 'en'
            ? ['Practicing combat forms in your private courtyard…', 'Attack and Defense grew noticeably stronger!']
            : locale === 'ja'
            ? ['自宅の個人訓練場で連撃と防御の型を反復練習…', 'ATKとDEFが着実に強化された！']
            : ['在自宅專屬訓練場揮汗演練星界戰技…', '基礎攻擊與防禦力紮實成長了！'],
        isGreatSuccess: true,
        deltas: [
          { label: 'ATK', value: '+3', positive: true },
          { label: 'DEF', value: '+2', positive: true },
        ],
      });
    } else {
      setSave({
        ...save,
        day,
        timeOfDay,
        potions: save.potions + 2,
        stats: {
          ...save.stats,
          gold: save.stats.gold + passiveGold,
          magic: save.stats.magic + 5,
          fatigue: Math.min(100, save.stats.fatigue + 12),
        },
      });
      setTheater({
        title: locale === 'en' ? 'Alchemy Lab' : locale === 'ja' ? '錬金術ラボ' : '居家鍊金術實驗室',
        subtitle: t.homeTitle,
        lines:
          locale === 'en'
            ? ['Distilling shimmering starlight elixirs in your private lab…', 'Brewed 2 fresh Starlight HP Potions!']
            : locale === 'ja'
            ? ['自宅の錬金ラボで星露エリクサーを精製中…', '高品質な星露HPポーションを2本完成させた！']
            : ['在專屬鍊金實驗室蒸餾閃耀星露精華…', '成功煉製 2 瓶免費星露回復藥水，魔力也更精進！'],
        isGreatSuccess: true,
        deltas: [
          { label: t.statPotions, value: '+2', positive: true },
          { label: t.statMagic, value: '+5', positive: true },
        ],
      });
    }
  };

  const handleBuyOrUpgradeHouse = () => {
    if (!save) return;
    const localTier = save.ownedHouses[save.town] ?? 0;
    const nextTier = HOUSE_TIERS.find((h) => h.tier === localTier + 1);
    if (!nextTier) return;
    if (save.stats.gold < nextTier.cost) {
      showToast(t.notEnoughGold);
      return;
    }
    const nextHouses = { ...save.ownedHouses, [save.town]: nextTier.tier };
    const highestTier = Math.max(...Object.values(nextHouses));
    const bestTierDef = HOUSE_TIERS.find((h) => h.tier === highestTier) || HOUSE_TIERS[0];
    const newMax = 100 + bestTierDef.maxStaminaBonus;

    setSave({
      ...save,
      houseTier: highestTier,
      ownedHouses: nextHouses,
      stats: {
        ...save.stats,
        gold: save.stats.gold - nextTier.cost,
        maxStamina: newMax,
        stamina: newMax,
        mood: 100,
      },
    });
    showToast(`${nextTier.name[locale]} — ${nextTier.perk[locale]}`);
  };

  const handleSelectClass = (cls: Exclude<ClassId, 'unassigned'>) => {
    if (!save) return;
    const firstTime = !save.unlockedCgs.includes('cg_02');
    const unlockedCgs: CgId[] = firstTime ? [...save.unlockedCgs, 'cg_02'] : save.unlockedCgs;
    setSave({
      ...save,
      classId: cls,
      unlockedCgs,
      stats: {
        ...save.stats,
        atk: Math.max(save.stats.atk, 24),
        fame: save.stats.fame + (firstTime ? 8 : 0),
      },
    });
    if (firstTime) {
      setTheater({
        title: t.classNames[cls],
        subtitle: t.townGuildTitle,
        lines:
          locale === 'en'
            ? ['Signing the Guild Ledger under the golden emblem…', 'You are now officially sworn in as a Guild Adventurer!']
            : locale === 'ja'
            ? ['黄金のギルド紋章のもとで誓約書に署名中…', '正式な冒険者として新たな職業に就いた！']
            : ['在金色公會徽章前簽下職業宣誓書…', '正式成為公會認證冒險者，解鎖專屬技能與紀念 CG！'],
        isGreatSuccess: true,
        deltas: [{ label: t.statFame, value: '+8', positive: true }],
        unlockedCg: 'cg_02',
      });
    } else {
      showToast(`${t.guildCurrentClass}: ${t.classNames[cls]}`);
    }
  };

  const handleAcceptSideQuest = (questId: string) => {
    if (!save || save.acceptedSideQuests.includes(questId)) return;
    setSave({ ...save, acceptedSideQuests: [...save.acceptedSideQuests, questId] });
    showToast(t.guildQuestAccepted);
  };

  const handleSellDrop = (dropId: DropId, channel: 'guild' | 'blackmarket') => {
    if (!save) return;
    const qty = save.drops[dropId] ?? 0;
    if (qty <= 0) return;
    const def = MONSTER_DROPS.find((d) => d.id === dropId);
    if (!def) return;
    const payout = channel === 'blackmarket' ? def.blackMarketPrice : def.guildPrice;
    const fameDelta = channel === 'blackmarket' ? -2 : 1;
    setSave({
      ...save,
      drops: { ...save.drops, [dropId]: qty - 1 },
      stats: {
        ...save.stats,
        gold: save.stats.gold + payout,
        fame: Math.max(0, save.stats.fame + fameDelta),
      },
    });
    showToast(`+${payout} G`);
  };

  const handleClaimQuest = (quest: QuestDef) => {
    if (!save || !quest.isComplete(save)) return;
    const goldGain = quest.rewards.gold ?? 0;
    const fameGain = quest.rewards.fame ?? 0;
    const potionGain = quest.rewards.potions ?? 0;

    if (quest.category === 'main') {
      setSave({
        ...save,
        mainQuestIndex: save.mainQuestIndex + 1,
        potions: save.potions + potionGain,
        stats: {
          ...save.stats,
          gold: save.stats.gold + goldGain,
          fame: save.stats.fame + fameGain,
        },
      });
    } else {
      setSave({
        ...save,
        claimedSideQuests: [...save.claimedSideQuests, quest.id],
        potions: save.potions + potionGain,
        stats: {
          ...save.stats,
          gold: save.stats.gold + goldGain,
          fame: save.stats.fame + fameGain,
        },
      });
    }
    showToast(`${quest.title[locale]} +${goldGain}G`);
  };

  const handleAbandonSideQuest = (questId: string) => {
    if (!save) return;
    setSave({
      ...save,
      acceptedSideQuests: save.acceptedSideQuests.filter((id) => id !== questId),
    });
  };

  const handleHireAlly = (ally: PartyMember) => {
    if (!save || save.party.length >= 2) return;
    if (save.stats.gold < ally.hireCost) {
      showToast(t.notEnoughGold);
      return;
    }
    setSave({
      ...save,
      party: [...save.party, ally],
      stats: { ...save.stats, gold: save.stats.gold - ally.hireCost },
    });
    showToast(`${ally.name} +1`);
  };

  const updateLocalShop = (updater: (curr: ShopState) => ShopState, extra?: Partial<SaveState>) => {
    if (!save) return;
    const curr = save.shopsByTown?.[save.town] || createEmptyShop();
    const nextShop = updater(curr);
    setSave({
      ...save,
      ...extra,
      shop: nextShop,
      shopsByTown: { ...save.shopsByTown, [save.town]: nextShop },
    });
  };

  const handleOpenShop = (type: ShopType, shopName: string, ownership: ShopOwnership) => {
    if (!save) return;
    const townDef = TOWNS.find((tw) => tw.id === save.town) || TOWNS[0];
    const upfrontCost = ownership === 'owned' ? townDef.shopLandCost : SHOP_RENT_DEPOSIT;
    if (save.stats.gold < upfrontCost) {
      showToast(t.notEnoughGold);
      return;
    }
    const firstCg = !save.unlockedCgs.includes('cg_01');
    const unlockedCgs: CgId[] = firstCg ? [...save.unlockedCgs, 'cg_01'] : save.unlockedCgs;
    const openedShop: ShopState = {
      ...createEmptyShop(),
      opened: true,
      closed: false,
      ownership,
      type,
      name: shopName || t.shopTypeNames[type],
    };
    setSave({
      ...save,
      shop: openedShop,
      shopsByTown: { ...save.shopsByTown, [save.town]: openedShop },
      unlockedCgs,
      stats: {
        ...save.stats,
        gold: save.stats.gold - upfrontCost,
        fame: save.stats.fame + (ownership === 'owned' ? 18 : 10),
      },
    });
    setTheater({
      title: shopName || t.shopTypeNames[type],
      subtitle: `${t.townNames[save.town]} · ${ownership === 'owned' ? '自有土地' : '租賃店面'}`,
      lines:
        locale === 'en'
          ? ['Polishing the brass signboard and hanging starlight lanterns…', 'Your local storefront is officially open for business!']
          : locale === 'ja'
          ? ['真鍮の看板を磨き、星光のランタンを掲げて開店準備…', 'この街にあなたのお店が華々しくオープンした！']
          : ['擦亮黃銅招牌並掛起溫暖的星光燈串…', `在「${t.townNames[save.town]}」的本地店鋪盛大開幕啦！`],
      isGreatSuccess: true,
      deltas: [
        { label: t.statGold, value: `-${upfrontCost} G`, positive: false },
        { label: t.statFame, value: `+${ownership === 'owned' ? 18 : 10}`, positive: true },
      ],
      unlockedCg: firstCg ? 'cg_01' : undefined,
    });
  };

  const handleBuyShopLand = () => {
    if (!save) return;
    const townDef = TOWNS.find((tw) => tw.id === save.town) || TOWNS[0];
    const curr = save.shopsByTown?.[save.town];
    if (!curr || !curr.opened || curr.ownership === 'owned') return;
    if (save.stats.gold < townDef.shopLandCost) {
      showToast(t.notEnoughGold);
      return;
    }
    updateLocalShop(
      (s) => ({ ...s, ownership: 'owned', fame: s.fame + 15 }),
      { stats: { ...save.stats, gold: save.stats.gold - townDef.shopLandCost, fame: save.stats.fame + 12 } }
    );
    showToast(locale === 'en' ? 'Land Deed Purchased! 0 Daily Rent!' : locale === 'ja' ? '土地買収完了！家賃0G！' : '已買斷店面土地權！永遠免每日店租！');
  };

  const handleToggleShopClosed = () => {
    updateLocalShop((s) => ({ ...s, closed: !s.closed }));
  };

  const handleExpandShopBranch = () => {
    if (!save) return;
    const townDef = TOWNS.find((tw) => tw.id === save.town) || TOWNS[0];
    const curr = save.shopsByTown?.[save.town] || createEmptyShop();
    if (curr.branches >= townDef.maxBranches) return;
    const cost = 360 + curr.branches * 240;
    if (save.stats.gold < cost) {
      showToast(t.notEnoughGold);
      return;
    }
    updateLocalShop(
      (s) => ({ ...s, branches: s.branches + 1, fame: s.fame + 12 }),
      { stats: { ...save.stats, gold: save.stats.gold - cost, fame: save.stats.fame + 10 } }
    );
    showToast(`Branches: ${curr.branches + 1}`);
  };

  const handleJoinMerchantGuild = () => {
    if (!save) return;
    const curr = save.shopsByTown?.[save.town] || createEmptyShop();
    if (curr.joinedMerchantGuild) return;
    if (save.stats.gold < 120) {
      showToast(t.notEnoughGold);
      return;
    }
    updateLocalShop(
      (s) => ({ ...s, joinedMerchantGuild: true, fame: s.fame + 10 }),
      { stats: { ...save.stats, gold: save.stats.gold - 120, fame: save.stats.fame + 8 } }
    );
    showToast(locale === 'en' ? 'Joined Merchants Guild!' : locale === 'ja' ? '商業ギルド加盟完了！' : '已加入商業公會！');
  };

  const handleRunShopShift = () => {
    if (!save || isCurfewBlocked(save)) {
      showToast(t.tooTired);
      return;
    }
    const townDef = TOWNS.find((tw) => tw.id === save.town) || TOWNS[0];
    const curr = save.shopsByTown?.[save.town] || createEmptyShop();
    const great = Math.random() < 0.38;
    const guildMult = curr.joinedMerchantGuild ? 1.15 : 1.0;
    const rent = curr.ownership === 'owned' ? 0 : townDef.shopRentDaily * curr.branches;
    const opCost = curr.staffCount * 18 + rent;
    const gross = Math.round(
      (115 * curr.branches + save.stats.charm * 1.4 + curr.staffCount * 42) *
        (great ? 1.3 : 1) *
        guildMult
    );
    const profit = Math.max(30, gross - opCost);
    const { day, timeOfDay, passiveGold } = advanceTime(save);
    const nextLog = {
      day: save.day,
      townId: save.town,
      revenue: gross,
      cost: opCost,
      profit,
      note: curr.name || t.shopTypeNames[curr.type],
    };
    const fameGain = curr.ownership === 'owned' ? 7 : 5;

    updateLocalShop(
      (s) => ({
        ...s,
        fame: s.fame + fameGain,
        revenueLogs: [nextLog, ...s.revenueLogs].slice(0, 8),
      }),
      {
        day,
        timeOfDay,
        stats: {
          ...save.stats,
          gold: save.stats.gold + profit + passiveGold,
          fame: save.stats.fame + fameGain,
          charm: save.stats.charm + 3,
          fatigue: Math.min(100, save.stats.fatigue + 16),
        },
      }
    );
    setTheater({
      title: t.shopRunShift,
      subtitle: curr.name || t.shopTypeNames[curr.type],
      lines:
        locale === 'en'
          ? ['Welcoming cheerful townsfolk with warm aromas…', 'The counter stayed busy all shift—registers are ringing!']
          : locale === 'ja'
          ? ['焼きたての香りと笑顔でお客さんをお出迎え中…', '大繁盛のシフト終了、売上も評判も絶好調！']
          : ['伴隨香氣與笑容迎接絡繹不絕的城鎮熟客…', '整場營業人氣滿滿，扣除成本後淨利豐厚！'],
      isGreatSuccess: great,
      deltas: [
        { label: t.statGold, value: `+${profit + passiveGold} G`, positive: true },
        { label: t.statFame, value: `+${fameGain}`, positive: true },
        { label: t.statFatigue, value: '+16', positive: false },
      ],
    });
  };

  const handleHireStaff = () => {
    if (!save) return;
    const curr = save.shopsByTown?.[save.town] || createEmptyShop();
    const cost = 140 + curr.staffCount * 90;
    if (save.stats.gold < cost) {
      showToast(t.notEnoughGold);
      return;
    }
    updateLocalShop(
      (s) => ({ ...s, staffCount: s.staffCount + 1 }),
      { stats: { ...save.stats, gold: save.stats.gold - cost } }
    );
    showToast(`${t.shopStaffCount}: ${curr.staffCount + 1}`);
  };

  const handleCraftRecipe = (recipe: RecipeDef) => {
    if (!save || isCurfewBlocked(save)) {
      showToast(t.tooTired);
      return;
    }
    const nextMats = { ...save.materials };
    for (const [k, qty] of Object.entries(recipe.ingredients)) {
      if ((nextMats[k as MaterialId] || 0) < (qty || 0)) {
        showToast(t.shopNeedMaterials);
        return;
      }
      nextMats[k as MaterialId] -= qty || 0;
    }
    const { day, timeOfDay, passiveGold } = advanceTime(save);
    const nextLog = { day: save.day, townId: save.town, revenue: recipe.sellGold, cost: 0, profit: recipe.sellGold, note: recipe.name[locale] };
    updateLocalShop(
      (s) => ({
        ...s,
        fame: s.fame + recipe.fameGain,
        revenueLogs: [nextLog, ...s.revenueLogs].slice(0, 8),
      }),
      {
        day,
        timeOfDay,
        materials: nextMats,
        stats: {
          ...save.stats,
          gold: save.stats.gold + recipe.sellGold + passiveGold,
          fame: save.stats.fame + recipe.fameGain,
          fatigue: Math.min(100, save.stats.fatigue + 10),
        },
      }
    );
    setTheater({
      title: recipe.name[locale],
      subtitle: t.shopRecipesTitle,
      lines:
        locale === 'en'
          ? ['Measuring fresh market ingredients with precision…', 'Sold out immediately! Guests loved the signature flavor!']
          : locale === 'ja'
          ? ['新鮮な素材を丁寧に計量して看板メニューを調理中…', 'あっという間に完売！お客さんから大絶賛！']
          : ['將新鮮採購的城鎮原物料精心烘焙調味…', '招牌限定料理剛出爐就被搶購一空！'],
      isGreatSuccess: true,
      deltas: [
        { label: t.statGold, value: `+${recipe.sellGold + passiveGold} G`, positive: true },
        { label: t.statFame, value: `+${recipe.fameGain}`, positive: true },
      ],
    });
  };

  const handleBuyMaterial = (mat: MaterialId, price: number) => {
    if (!save) return;
    if (save.stats.gold < price) {
      showToast(t.notEnoughGold);
      return;
    }
    setSave({
      ...save,
      materials: { ...save.materials, [mat]: save.materials[mat] + 1 },
      stats: { ...save.stats, gold: save.stats.gold - price },
    });
  };

  const handleBuyCountryMap = () => {
    if (!save || save.hasCountryMap) return;
    if (save.stats.gold < COUNTRY_MAP_COST) {
      showToast(t.notEnoughGold);
      return;
    }
    setSave({
      ...save,
      hasCountryMap: true,
      stats: { ...save.stats, gold: save.stats.gold - COUNTRY_MAP_COST, fame: save.stats.fame + 4 },
    });
    showToast(locale === 'en' ? 'Country Map Purchased!' : locale === 'ja' ? '国地図を入手！' : '已購得國家區域地圖！');
  };

  const handleBuyWorldMap = () => {
    if (!save || save.hasWorldMap) return;
    if (save.stats.gold < WORLD_MAP_COST) {
      showToast(t.notEnoughGold);
      return;
    }
    setSave({
      ...save,
      hasCountryMap: true,
      hasWorldMap: true,
      stats: { ...save.stats, gold: save.stats.gold - WORLD_MAP_COST, fame: save.stats.fame + 14 },
    });
    showToast(locale === 'en' ? '4-Nation World Map Purchased!' : locale === 'ja' ? '四国世界地図を入手！' : '已購得四國世界大地圖！');
  };

  const handleBuyEquip = (item: EquipItemDef, dynamicPrice: number) => {
    if (!save) return;
    const finalPrice = dynamicPrice ?? item.cost;
    if (save.stats.gold < finalPrice) {
      showToast(t.notEnoughGold);
      return;
    }
    if (item.isPotion) {
      setSave({
        ...save,
        potions: save.potions + 1,
        stats: { ...save.stats, gold: save.stats.gold - finalPrice },
      });
    } else if (!save.ownedItems.includes(item.id)) {
      const nextEquipped = { ...save.equipped };
      if (item.slot && !nextEquipped[item.slot]) {
        nextEquipped[item.slot] = item.id;
      }
      setSave({
        ...save,
        ownedItems: [...save.ownedItems, item.id],
        equipped: nextEquipped,
        stats: { ...save.stats, gold: save.stats.gold - finalPrice },
      });
      showToast(`${item.name[locale]}!`);
    }
  };

  const handleEquipToggle = (itemId: string, slot: EquipSlot) => {
    if (!save) return;
    const isSame = save.equipped[slot] === itemId;
    setSave({
      ...save,
      equipped: { ...save.equipped, [slot]: isSame ? null : itemId },
    });
  };

  const handleTownStroll = () => {
    if (!save) return;
    if (isCurfewBlocked(save)) {
      showToast(
        locale === 'en'
          ? 'Too late or too tired to stroll—head home or rest at an Inn!'
          : locale === 'ja'
          ? '夜更け・疲労のため散策できません。自宅または宿屋で休みましょう！'
          : '夜深了（或疲勞過高），無法繼續漫步，請先回自宅或旅館睡覺！'
      );
      return;
    }
    const { day, timeOfDay, passiveGold } = advanceTime(save);
    const unlockFestival = save.stats.fame + 7 >= 40 && !save.unlockedCgs.includes('cg_03');
    const unlockedCgs: CgId[] = unlockFestival ? [...save.unlockedCgs, 'cg_03'] : save.unlockedCgs;
    setSave({
      ...save,
      day,
      timeOfDay,
      strollsCompleted: save.strollsCompleted + 1,
      unlockedCgs,
      stats: {
        ...save.stats,
        fame: save.stats.fame + 7,
        charm: save.stats.charm + 4,
        mood: Math.min(100, save.stats.mood + 10),
        fatigue: Math.min(100, save.stats.fatigue + 10),
        gold: save.stats.gold + 30 + passiveGold,
      },
    });
    setTheater({
      title: t.townEventTitle,
      subtitle: t.townNames[save.town],
      lines: unlockFestival
        ? locale === 'en'
          ? ['Lanterns illuminate the square as the Starlight Festival begins…', 'Fireworks bloom across the night sky in celebration of your fame!']
          : locale === 'ja'
          ? ['広場に無数のランタンが灯り、星夜祭が幕を開ける…', '名声を祝う大輪の花火が夜空いっぱいに咲いた！']
          : ['廣場點亮萬盞星燈，熱鬧的星夜祭典正式揭幕…', '璀璨煙火在夜空綻放，全城居民為你的名聲歡呼！']
        : locale === 'en'
        ? ['Strolling down cobblestone lanes and chatting with local artisans…', 'Made wonderful new friends across the plaza!']
        : locale === 'ja'
        ? ['石畳の通りをのんびり散策して職人たちとおしゃべり…', '街のみんなと仲良くなって評判が上がった！']
        : ['漫步在石板街道上與攤販工匠熱情寒暄…', '收穫滿滿笑容與城鎮居民的喜愛！'],
      isGreatSuccess: unlockFestival,
      deltas: [
        { label: t.statFame, value: '+7', positive: true },
        { label: t.statCharm, value: '+4', positive: true },
        { label: t.statFatigue, value: '+10', positive: false },
      ],
      unlockedCg: unlockFestival ? 'cg_03' : undefined,
    });
  };

  const handleCaravanTravel = (dest: TownId) => {
    if (!save) return;
    const fare = getTravelQuote(save.town, dest);
    if (save.stats.gold < fare.cost) {
      showToast(t.notEnoughGold);
      return;
    }
    const destTown = TOWNS.find((tw) => tw.id === dest) || TOWNS[0];
    const destCountry = COUNTRIES.find((c) => c.id === destTown.country) || COUNTRIES[0];
    const roll = Math.random();
    const banditAttack = roll < destCountry.ambushChance;
    const luckyFind = roll >= 0.78;
    const extraGold = banditAttack
      ? -Math.round(25 * destCountry.dangerLevel)
      : luckyFind
      ? Math.round(55 * destCountry.rewardMult)
      : 0;
    const destShop = save.shopsByTown?.[dest] || createEmptyShop();

    const nextVisited = save.visitedTowns?.includes(dest)
      ? save.visitedTowns
      : [...(save.visitedTowns || [save.town]), dest];

    setSave({
      ...save,
      town: dest,
      shop: destShop,
      visitedTowns: nextVisited,
      day: save.day + fare.days,
      timeOfDay: 'morning',
      location: 'town_map',
      stats: {
        ...save.stats,
        gold: Math.max(0, save.stats.gold - fare.cost + extraGold),
        fatigue: Math.min(100, save.stats.fatigue + 10 + destCountry.dangerLevel * 2),
        fame: save.stats.fame + (banditAttack ? 6 * destCountry.dangerLevel : 3),
      },
    });
    setScreen('town_map');
    setTheater({
      title: `${t.townNames[dest]}`,
      subtitle: `${fare.days} ${locale === 'en' ? 'Days Caravan' : locale === 'ja' ? '日間の馬車旅' : '天商隊旅程'}`,
      lines: banditAttack
        ? locale === 'en'
          ? ['Highway bandits ambushed the caravan along the canyon pass!', 'You helped repel them and arrived safely at the new town!']
          : locale === 'ja'
          ? ['峡谷の街道で盗賊団が馬車を襲撃！', 'みんなで撃退して無事に新しい街へ到着した！']
          : ['行經峽谷商道時突然遭遇山賊襲擊車隊！', '合力擊退盜賊後平安抵達目的地，還收穫了護衛名聲！']
        : luckyFind
        ? locale === 'en'
          ? ['A traveling bard shared stories and a rare merchant tip on the road…', 'Arrived at the new town with bonus gold!']
          : locale === 'ja'
          ? ['道中で陽気な吟遊詩人と出会い、お得な交易情報を入手…', '臨時収入を手に新しい街へ到着した！']
          : ['旅途中遇見熱心的吟遊詩人與商隊前輩指點…', '收穫意外旅費並順利抵達全新城鎮！']
        : locale === 'en'
        ? ['Rolling smoothly across starlit hills by covered carriage…', 'Welcome to your destination town!']
        : locale === 'ja'
        ? ['星明かりの丘を越えて快適な馬車旅…', '目的地の街へ無事に到着した！']
        : ['乘著篷車悠閒跨越星光丘陵與古道…', '平安抵達全新城鎮，準備展開新篇章！'],
      isGreatSuccess: luckyFind,
      deltas: [
        { label: t.statGold, value: `-${fare.cost} G`, positive: false },
        ...(extraGold !== 0
          ? [{ label: banditAttack ? 'Ambush' : 'Bonus', value: `${extraGold > 0 ? '+' : ''}${extraGold} G`, positive: extraGold > 0 }]
          : []),
      ],
    });
  };

  const handleExploreWilderness = () => {
    if (!save || isCurfewBlocked(save)) {
      showToast(t.tooTired);
      return;
    }
    const { day, timeOfDay, passiveGold } = advanceTime(save);
    setSave({
      ...save,
      day,
      timeOfDay,
      wildernessExplored: save.wildernessExplored + 1,
      materials: { ...save.materials, berries: save.materials.berries + 2, spices: save.materials.spices + 1 },
      stats: {
        ...save.stats,
        gold: save.stats.gold + 60 + passiveGold,
        fame: save.stats.fame + 6,
        fatigue: Math.min(100, save.stats.fatigue + 15),
      },
    });
    setTheater({
      title: t.outskirtsExploreBtn,
      subtitle: t.outskirtsTitle,
      lines:
        locale === 'en'
          ? ['Scouting starlit trails outside the town walls…', 'Gathered rare moon berries and charted enemy patrols!']
          : locale === 'ja'
          ? ['城壁外の星光トレイルを慎重に偵察中…', '希少な月光ベリーを採取し魔物の動きも把握した！']
          : ['沿著城牆外的星光林道謹慎偵察魔物足跡…', '順利採集到稀有月光漿果與香料，實戰直覺大增！'],
      isGreatSuccess: true,
      deltas: [
        { label: t.statGold, value: `+${60 + passiveGold} G`, positive: true },
        { label: t.statFame, value: '+6', positive: true },
        { label: t.materialNames.berries, value: '+2', positive: true },
      ],
    });
  };

  const handleDungeonExit = (res: DungeonResult) => {
    if (!save) return;
    const { day, timeOfDay, passiveGold } = advanceTime(save);
    const isDefeat = res.outcome === 'defeat';
    const isCoreCleared = res.outcome === 'core_destroyed';

    const totalExp = save.stats.exp + (isDefeat ? 0 : res.expEarned);
    const levelUp = totalExp >= save.stats.level * 50;
    const unlockCg4 = isCoreCleared && !save.unlockedCgs.includes('cg_04');
    const unlockedCgs: CgId[] = unlockCg4 ? [...save.unlockedCgs, 'cg_04'] : save.unlockedCgs;

    // Defeat penalty: lose ALL monster drops & halve current gold! Safe retreat keeps all loot!
    const nextDrops = isDefeat
      ? { slime_gel: 0, shadow_core: 0, golem_shard: 0, wyvern_scale: 0, astral_feather: 0 }
      : { ...save.drops };
    if (!isDefeat && res.dropId && res.dropQty) {
      nextDrops[res.dropId] = (nextDrops[res.dropId] ?? 0) + res.dropQty;
    }

    const nextGold = isDefeat
      ? Math.floor(save.stats.gold * 0.5)
      : save.stats.gold + res.goldEarned + passiveGold;

    const nextClearedRanks =
      isCoreCleared && !save.clearedRanks.includes(res.rank)
        ? [...save.clearedRanks, res.rank]
        : save.clearedRanks;

    // 5-day cooldown ONLY on this specific town dungeon when its Core is destroyed!
    const nextTownDungeons = { ...save.townDungeons };
    if (isCoreCleared) {
      nextTownDungeons[save.town] = (save.townDungeons[save.town] || []).map((d) =>
        d.id === res.dungeonId ? { ...d, cooldownUntilDay: day + 5 } : d
      );
    }

    setSave({
      ...save,
      day,
      timeOfDay,
      location: 'outskirts',
      potions: Math.max(0, save.potions - res.potionsUsed),
      drops: nextDrops,
      townDungeons: nextTownDungeons,
      dungeonsCleared: save.dungeonsCleared + (isCoreCleared ? 1 : 0),
      clearedRanks: nextClearedRanks,
      unlockedCgs,
      stats: {
        ...save.stats,
        gold: nextGold,
        fame: save.stats.fame + (isDefeat ? 0 : res.fameEarned),
        exp: levelUp ? totalExp - save.stats.level * 50 : totalExp,
        level: levelUp ? save.stats.level + 1 : save.stats.level,
        atk: levelUp ? save.stats.atk + 4 : save.stats.atk,
        fatigue: Math.min(100, save.stats.fatigue + (isDefeat ? 28 : 16)),
      },
    });
    setActiveDungeon(null);
    setScreen('outskirts');
    if (isCoreCleared) {
      const dropObj = res.dropId ? MONSTER_DROPS.find((d) => d.id === res.dropId) : null;
      setTheater({
        title: `${res.dungeonName} (Rank ${res.rank})`,
        subtitle: locale === 'en' ? 'Dungeon Core Destroyed · 5d Cooldown' : locale === 'ja' ? 'コア破壊完了・5日クールダウン' : '地牢核心已破壞・5 天再生冷卻',
        lines:
          locale === 'en'
            ? ['The Dungeon Core shatters into brilliant golden stardust…', 'Victory! Looted rare monster drops and fame!']
            : locale === 'ja'
            ? ['ダンジョンコアが眩い星屑となって砕け散った…', '完全制覇！希少な魔物ドロップと名声を獲得！']
            : ['地牢核心化作漫天金色星塵碎裂消散…', '凱旋大捷！獲得稀有魔物掉落物與豐厚賞金！'],
        isGreatSuccess: true,
        deltas: [
          { label: t.statGold, value: `+${res.goldEarned} G`, positive: true },
          { label: t.statFame, value: `+${res.fameEarned}`, positive: true },
          ...(dropObj && res.dropQty ? [{ label: dropObj.name[locale], value: `+${res.dropQty}`, positive: true }] : []),
        ],
        unlockedCg: unlockCg4 ? 'cg_04' : undefined,
      });
    } else if (isDefeat) {
      showToast(locale === 'en' ? 'Defeated! Drops lost & gold halved.' : locale === 'ja' ? '陣亡：ドロップ喪失・所持金半減！' : '陣亡！魔物掉落物全失且金幣減半！');
    } else {
      showToast(locale === 'en' ? `Retreated safely (+${res.goldEarned}G)` : locale === 'ja' ? `安全撤退（+${res.goldEarned}G）` : `安全撤退帶回戰利品（+${res.goldEarned}G）`);
    }
  };

  // ── v4 Landmark Handlers (Cathedral, Library, Portal, Barracks, Fishing, Manor, General, Black Market) ──

  const handleCathedralPray = () => {
    if (!save || isCurfewBlocked(save)) {
      showToast(t.tooTired);
      return;
    }
    const { day, timeOfDay, passiveGold } = advanceTime(save);
    setSave({
      ...save,
      day,
      timeOfDay,
      dailyBlessingDay: day,
      stats: {
        ...save.stats,
        gold: save.stats.gold + passiveGold,
        mood: Math.min(100, save.stats.mood + 22),
        fatigue: Math.max(0, save.stats.fatigue - 18),
      },
    });
    showToast(locale === 'en' ? 'Blessed! +8 ATK / +6 DEF today!' : locale === 'ja' ? '祝福獲得！本日 ATK+8 / DEF+6！' : '獲得星輝戰鬥祝福（今日 ATK+8 / DEF+6）！');
  };

  const handleCathedralDonate = () => {
    if (!save) return;
    if (save.stats.gold < 80) {
      showToast(t.notEnoughGold);
      return;
    }
    setSave({
      ...save,
      stats: { ...save.stats, gold: save.stats.gold - 80, fame: save.stats.fame + 14, mood: Math.min(100, save.stats.mood + 8) },
    });
    showToast(`${t.statFame} +14`);
  };

  const handleLibraryStudy = () => {
    if (!save || isCurfewBlocked(save)) {
      showToast(t.tooTired);
      return;
    }
    if (save.stats.gold < 30) {
      showToast(t.notEnoughGold);
      return;
    }
    const { day, timeOfDay, passiveGold } = advanceTime(save);
    setSave({
      ...save,
      day,
      timeOfDay,
      stats: {
        ...save.stats,
        gold: save.stats.gold - 30 + passiveGold,
        magic: save.stats.magic + 10,
        charm: save.stats.charm + 6,
        fame: save.stats.fame + 4,
        fatigue: Math.min(100, save.stats.fatigue + 12),
      },
    });
    showToast(`${t.statMagic} +10 · ${t.statCharm} +6`);
  };

  const handlePortalWarp = (dest: TownId) => {
    if (!save) return;
    if (save.stats.gold < 75) {
      showToast(t.notEnoughGold);
      return;
    }
    const destShop = save.shopsByTown?.[dest] || createEmptyShop();
    setSave({
      ...save,
      town: dest,
      shop: destShop,
      location: 'town_map',
      stats: { ...save.stats, gold: save.stats.gold - 75 },
    });
    setScreen('town_map');
    showToast(`🌀 ${t.townNames[dest]}`);
  };

  const handleBarracksTrain = () => {
    if (!save || isCurfewBlocked(save)) {
      showToast(t.tooTired);
      return;
    }
    const { day, timeOfDay, passiveGold } = advanceTime(save);
    setSave({
      ...save,
      day,
      timeOfDay,
      stats: {
        ...save.stats,
        gold: save.stats.gold + passiveGold,
        atk: save.stats.atk + 4,
        def: save.stats.def + 3,
        maxStamina: save.stats.maxStamina + 5,
        fatigue: Math.min(100, save.stats.fatigue + 20),
      },
    });
    showToast('ATK +4 · DEF +3');
  };

  const handleBarracksBounty = () => {
    if (!save || isCurfewBlocked(save)) {
      showToast(t.tooTired);
      return;
    }
    const { day, timeOfDay, passiveGold } = advanceTime(save);
    setSave({
      ...save,
      day,
      timeOfDay,
      stats: {
        ...save.stats,
        gold: save.stats.gold + 210 + passiveGold,
        fame: save.stats.fame + 14,
        fatigue: Math.min(100, save.stats.fatigue + 26),
      },
    });
    showToast('+210 G · +14 Fame');
  };

  const handleGoFishing = () => {
    if (!save || isCurfewBlocked(save)) {
      showToast(t.tooTired);
      return;
    }
    const roll = Math.random();
    const isRare = roll > 0.72;
    const goldGain = isRare ? 145 : 75;
    const { day, timeOfDay, passiveGold } = advanceTime(save);
    setSave({
      ...save,
      day,
      timeOfDay,
      fishCatchCount: (save.fishCatchCount || 0) + 1,
      materials: { ...save.materials, spices: save.materials.spices + (isRare ? 2 : 1) },
      stats: {
        ...save.stats,
        gold: save.stats.gold + goldGain + passiveGold,
        mood: Math.min(100, save.stats.mood + 8),
        fatigue: Math.min(100, save.stats.fatigue + 10),
      },
    });
    showToast(
      isRare
        ? locale === 'en' ? `Rare Deep-Sea Pearl! +${goldGain}G` : locale === 'ja' ? `深海真珠を釣り上げた！+${goldGain}G` : `釣獲深海珍珠與星光海魚！+${goldGain}G`
        : locale === 'en' ? `Fresh Starlight Fish! +${goldGain}G` : locale === 'ja' ? `新鮮な星光魚を釣った！+${goldGain}G` : `釣獲新鮮星光海魚！+${goldGain}G`
    );
  };

  const handleBuyManor = () => {
    if (!save) return;
    const townDef = TOWNS.find((tw) => tw.id === save.town) || TOWNS[0];
    if (townDef.manorCost <= 0 || save.manorsByTown?.[save.town]?.owned) return;
    if (save.stats.gold < townDef.manorCost) {
      showToast(t.notEnoughGold);
      return;
    }
    setSave({
      ...save,
      manorsByTown: {
        ...save.manorsByTown,
        [save.town]: { owned: true, crop: townDef.specialty, workers: 1 },
      },
      stats: { ...save.stats, gold: save.stats.gold - townDef.manorCost, fame: save.stats.fame + 16 },
    });
    showToast(locale === 'en' ? 'Suburban Manor Purchased!' : locale === 'ja' ? '郊外荘園を購入しました！' : '已買下鎮郊莊園農地！');
  };

  const handleSetManorCrop = (crop: MaterialId) => {
    if (!save || !save.manorsByTown?.[save.town]?.owned) return;
    setSave({
      ...save,
      manorsByTown: {
        ...save.manorsByTown,
        [save.town]: { ...save.manorsByTown[save.town]!, crop },
      },
    });
  };

  const handleChangeManorWorkers = (delta: number) => {
    if (!save || !save.manorsByTown?.[save.town]?.owned) return;
    const curr = save.manorsByTown[save.town]!;
    const nextW = Math.max(0, Math.min(6, curr.workers + delta));
    setSave({
      ...save,
      manorsByTown: {
        ...save.manorsByTown,
        [save.town]: { ...curr, workers: nextW },
      },
    });
  };

  const handleBuyGeneralItem = (
    itemId: 'hp_potion' | 'potion_elixir' | 'key_dungeon' | 'country_map' | 'world_map',
    price: number
  ) => {
    if (!save) return;
    if (save.stats.gold < price) {
      showToast(t.notEnoughGold);
      return;
    }
    if (itemId === 'hp_potion') {
      setSave({ ...save, potions: save.potions + 1, stats: { ...save.stats, gold: save.stats.gold - price } });
      showToast(`${t.statPotions} +1`);
    } else if (itemId === 'potion_elixir') {
      setSave({
        ...save,
        potions: save.potions + 2,
        stats: { ...save.stats, gold: save.stats.gold - price, mood: Math.min(100, save.stats.mood + 8) },
      });
      showToast(`${t.statPotions} +2`);
    } else if (itemId === 'key_dungeon') {
      const resetLocal = (save.townDungeons[save.town] || []).map((d) => ({ ...d, cooldownUntilDay: 0 }));
      setSave({
        ...save,
        townDungeons: { ...save.townDungeons, [save.town]: resetLocal },
        stats: { ...save.stats, gold: save.stats.gold - price },
      });
      showToast(locale === 'en' ? 'Local Dungeon Cooldowns Reset!' : locale === 'ja' ? '地元ダンジョンのクールダウン解除！' : '已解除本城鎮所有地牢 5 天冷卻！');
    } else if (itemId === 'country_map') {
      handleBuyCountryMap();
    } else if (itemId === 'world_map') {
      handleBuyWorldMap();
    }
  };

  const handleBuyBlackMarketItem = (
    itemId: 'potion_elixir' | 'key_dungeon' | 'shadow_blade' | 'world_map',
    price: number
  ) => {
    if (!save) return;
    if (save.stats.gold < price) {
      showToast(t.notEnoughGold);
      return;
    }
    if (itemId === 'potion_elixir') {
      setSave({
        ...save,
        potions: save.potions + 3,
        stats: { ...save.stats, gold: save.stats.gold - price, fame: Math.max(0, save.stats.fame - 2) },
      });
      showToast(`${t.statPotions} +3 (Fame -2)`);
    } else if (itemId === 'key_dungeon') {
      const resetLocal = (save.townDungeons[save.town] || []).map((d) => ({ ...d, cooldownUntilDay: 0 }));
      setSave({
        ...save,
        townDungeons: { ...save.townDungeons, [save.town]: resetLocal },
        stats: { ...save.stats, gold: save.stats.gold - price, fame: Math.max(0, save.stats.fame - 2) },
      });
      showToast('Dungeon Cooldowns Reset! (Fame -2)');
    } else if (itemId === 'shadow_blade') {
      setSave({
        ...save,
        stats: {
          ...save.stats,
          gold: save.stats.gold - price,
          atk: save.stats.atk + 6,
          magic: save.stats.magic + 4,
          fame: Math.max(0, save.stats.fame - 4),
        },
      });
      showToast('ATK +6 · Magic +4 (Fame -4)');
    } else if (itemId === 'world_map') {
      setSave({
        ...save,
        hasCountryMap: true,
        hasWorldMap: true,
        stats: { ...save.stats, gold: save.stats.gold - price, fame: Math.max(0, save.stats.fame - 5) },
      });
      showToast('World Map Acquired via Black Market! (Fame -5)');
    }
  };

  const facilityMap: Partial<Record<ScreenMode, FacilityKind>> = {
    facility_guild: 'guild',
    facility_jobs: 'jobs',
    facility_shop: 'shop',
    facility_market: 'market',
    facility_equip: 'equip',
    facility_cathedral: 'cathedral',
    facility_library: 'library',
    facility_portal: 'portal',
    facility_barracks: 'barracks',
    facility_fishing: 'fishing',
    facility_manor: 'manor',
    facility_general: 'general',
    facility_blackmarket: 'blackmarket',
  };
  const activeFacility = facilityMap[screen] || null;

  return (
    <div className="app-root">
      <header className="top-bar">
        {/* TOP-LEFT BAR: NO game title/logo! Ticking Day/Time + clickable Rank + clickable World Event! */}
        <div className="top-bar-left">
          {save && screen !== 'creator' && (() => {
            const wp = resolveWorldPhase(save.day, save.mainQuestIndex, save.worldPhaseOverride);
            return (
              <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', alignItems: 'center' }}>
                <span className="day-pill" data-testid="clock-pill">
                  {t.dayLabel.replace('{d}', String(save.day))} · ⏰ {formatClock(save.currentMinute)}
                </span>
                <button
                  type="button"
                  className="day-pill day-pill-clickable"
                  data-testid="rank-pill-btn"
                  style={{ borderColor: 'rgba(250,204,21,0.55)', color: '#FDE047' }}
                  onClick={() => setRankModalOpen(true)}
                  title={locale === 'en' ? 'View Adventurer Rank Details' : '點擊檢視冒險家階級與晉升條件'}
                >
                  {save.adventurerRegistered ? `🏅 Rank ${save.adventurerRank}` : '📜 Rank F (未登記)'}
                </button>
                <button
                  type="button"
                  className="day-pill day-pill-clickable"
                  data-testid="world-event-pill-btn"
                  style={{ borderColor: wp.accent }}
                  onClick={() => setWorldEventModalOpen(true)}
                  title={locale === 'en' ? 'View World Events & Economy' : '點擊檢視世界局勢與物價倍率'}
                >
                  {wp.icon} {wp.name[locale]}
                </button>
              </div>
            );
          })()}
        </div>

        {/* TOP-RIGHT BAR: Removed Alchemy & Commerce shortcuts! Clean Character + Bag + Single Gear Settings Icon! */}
        <div className="top-bar-right">
          {save && screen !== 'creator' && (
            <>
              <button
                type="button"
                className="btn-glass-icon rpg-top-icon-btn"
                data-testid="open-char-menu-btn"
                title={locale === 'en' ? 'Character & Party [C/P]' : '角色與隊伍 [C/P]'}
                aria-label="Character Menu"
                onClick={() => setCharMenuTab('character')}
              >
                <User size={16} />
              </button>
              <button
                type="button"
                className="btn-glass-icon rpg-top-icon-btn"
                data-testid="open-inventory-btn"
                title={locale === 'en' ? 'Inventory [B]' : '背包與裝備 [B]'}
                aria-label="Inventory"
                onClick={() => setInventoryOpen(true)}
              >
                <Backpack size={16} />
              </button>
            </>
          )}

          <button
            type="button"
            className="btn-glass-icon rpg-top-icon-btn rpg-gear-btn"
            data-testid="open-settings-btn"
            title={locale === 'en' ? 'Settings (Audio / Save / Language)' : '系統設定（音量・雲端存檔・語言・重開）'}
            aria-label="Settings"
            onClick={() => setSettingsOpen(true)}
          >
            <Settings size={17} />
          </button>
        </div>
      </header>

      <main className="main-stage">
        {screen === 'creator' && (
          <CreatorScreen t={t} locale={locale} onStart={handleStartNewJourney} />
        )}

        {screen === 'home' && save && (
          <HomeInterior25D
            t={t}
            locale={locale}
            save={save}
            toast={toast}
            onGoTown={() => {
              // ALWAYS spawn right outside Home Cottage front door!
              setActiveScene('starlight_town');
              setSceneSpawn({ x: -11.5, z: -8.0 });
              setSave({ ...save, location: 'town_map' });
              setScreen('town_map');
            }}
            onSleepHome={handleSleepHome}
            onOpenAlchemy={() => setAlchemyOpen(true)}
            onOpenInventory={() => setInventoryOpen(true)}
            onOpenQuests={() => setQuestsOpen(true)}
            onOpenCg={() => setCgOpen(true)}
            onBuyOrUpgradeHouse={handleBuyOrUpgradeHouse}
          />
        )}

        {screen === 'town_map' && save && (
          <TownHD2DScreen
            t={t}
            locale={locale}
            save={save}
            sceneId={activeScene}
            spawnOverride={sceneSpawn}
            paused={isAnyModalOpen}
            pinnedQuestIds={pinnedQuestIds}
            toast={toast}
            onReturnHome={() => {
              setSceneSpawn({ x: -11.5, z: -8.0 });
              setSave({ ...save, location: 'home' });
              setScreen('home');
            }}
            onSwitchScene={(nextScene, nextSpawn) => {
              if (nextScene === 'home') {
                setSceneSpawn({ x: -11.5, z: -8.0 });
                setSave({ ...save, location: 'home' });
                setScreen('home');
              } else {
                setActiveScene(nextScene);
                setSceneSpawn(nextSpawn ?? WORLD_SCENES[nextScene].defaultSpawn);
                showToast(`🗺️ 抵達【${WORLD_SCENES[nextScene].name[locale]}】`);
              }
            }}
            onRecordExitSpawn={(sp) => {
              setSceneSpawn(sp);
            }}
            onOpenQuests={() => setQuestsOpen(true)}
            onOpenWorldMap={() => setWorldMapOpen(true)}
            onOpenDungeonPortal={() => setDungeonPortalOpen(true)}
            onOpenAlchemy={() => setAlchemyOpen(true)}
            onOpenV2Hub={(tab) => setV2HubTab(tab)}
            onOpenJobMinigame={(kind) => {
              const cost = kind === 'fishing' || kind === 'gathering' ? 60 : 90;
              if (!canAffordTime(save.currentMinute, cost)) {
                showToast(`⏰ 今日 18:00 前剩餘時間不足（需 ⏱️${formatDurationHours(cost)}），請先回自宅睡覺！`);
                return;
              }
              setActiveJobGame(kind);
            }}
            onCollectHiddenLoot={(gold, herb, label) => {
              setSave((prev) => {
                if (!prev) return prev;
                const nextIng = { ...prev.alchemyIngredients };
                if (herb) {
                  nextIng[herb] = (nextIng[herb] || 0) + 1;
                }
                return {
                  ...prev,
                  alchemyIngredients: nextIng,
                  stats: {
                    ...prev.stats,
                    gold: prev.stats.gold + gold,
                  },
                };
              });
              showToast(`✨ 探索發現【${label}】！獲得 +${gold} G${herb ? ' & 稀有藥草 +1' : ''}`);
            }}
            onUseHotbarSkill={handleHotbarSkill}
            onVnOpenChange={setVnOpen}
          />
        )}

        {activeFacility && save && (
          <TownFacilityScreen
            kind={activeFacility}
            t={t}
            locale={locale}
            save={save}
            hopKey={standeeHopKey}
            onTapStandee={() =>
              handleTapStandee(
                activeFacility === 'guild' ||
                  activeFacility === 'jobs' ||
                  activeFacility === 'shop' ||
                  activeFacility === 'market' ||
                  activeFacility === 'equip'
                  ? activeFacility
                  : 'town_map'
              )
            }
            onOpenInventory={() => setInventoryOpen(true)}
            toast={toast}
            onBackToMap={() => setScreen('town_map')}
            onSelectClass={handleSelectClass}
            onHireAlly={handleHireAlly}
            onAcceptSideQuest={handleAcceptSideQuest}
            onSellDrop={handleSellDrop}
            onRunJob={handleRunJob}
            onOpenShop={handleOpenShop}
            onBuyShopLand={handleBuyShopLand}
            onToggleShopClosed={handleToggleShopClosed}
            onExpandShopBranch={handleExpandShopBranch}
            onJoinMerchantGuild={handleJoinMerchantGuild}
            onRunShopShift={handleRunShopShift}
            onHireStaff={handleHireStaff}
            onCraftRecipe={handleCraftRecipe}
            onBuyMaterial={handleBuyMaterial}
            onBuyCountryMap={handleBuyCountryMap}
            onBuyWorldMap={handleBuyWorldMap}
            onBuyEquip={handleBuyEquip}
            onCathedralPray={handleCathedralPray}
            onCathedralDonate={handleCathedralDonate}
            onLibraryStudy={handleLibraryStudy}
            onPortalWarp={handlePortalWarp}
            onBarracksTrain={handleBarracksTrain}
            onBarracksBounty={handleBarracksBounty}
            onGoFishing={handleGoFishing}
            onBuyManor={handleBuyManor}
            onSetManorCrop={handleSetManorCrop}
            onChangeManorWorkers={handleChangeManorWorkers}
            onBuyGeneralItem={handleBuyGeneralItem}
            onBuyBlackMarketItem={handleBuyBlackMarketItem}
          />
        )}

        {screen === 'outskirts' && save && (
          <OutskirtsScreen
            t={t}
            locale={locale}
            save={save}
            hopKey={standeeHopKey}
            onTapStandee={() => handleTapStandee('outskirts')}
            onOpenInventory={() => setInventoryOpen(true)}
            toast={toast}
            onBackToTownMap={() => {
              setSave({ ...save, location: 'town_map' });
              setScreen('town_map');
            }}
            onEnterDungeon={handleEnterDungeonDirect}
            onExploreWilderness={handleExploreWilderness}
            onTravelToTown={handleCaravanTravel}
          />
        )}

        {screen === 'dungeon' && save && activeDungeon && (
          <Dungeon3D
            t={t}
            locale={locale}
            save={save}
            dungeonInstance={activeDungeon}
            onExit={handleDungeonExit}
          />
        )}
      </main>

      {vnText && save && screen !== 'creator' && screen !== 'dungeon' && !theater && (
        <VnDialogueBox
          t={t}
          locale={locale}
          apostle={save.apostle}
          text={vnText}
          align={screen === 'town_map' ? 'left' : 'center'}
          onDismiss={() => setVnText(null)}
        />
      )}

      {theater && save && (
        <ActivityTheaterModal
          t={t}
          locale={locale}
          apostle={save.apostle}
          result={theater}
          onFinish={() => setTheater(null)}
        />
      )}

      {questsOpen && save && (
        <QuestLogModal
          t={t}
          locale={locale}
          save={save}
          pinnedQuestIds={pinnedQuestIds}
          onTogglePinQuest={handleTogglePinQuest}
          onClaimQuest={handleClaimQuest}
          onAbandonSideQuest={handleAbandonSideQuest}
          onClose={() => setQuestsOpen(false)}
        />
      )}

      {rankModalOpen && save && (
        <RankDetailModal
          locale={locale}
          save={save}
          onClose={() => setRankModalOpen(false)}
        />
      )}

      {worldEventModalOpen && save && (
        <WorldEventModal
          locale={locale}
          save={save}
          onClose={() => setWorldEventModalOpen(false)}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          t={t}
          locale={locale}
          muted={muted}
          volume={volume}
          hasSave={Boolean(save && screen !== 'creator')}
          onToggleMute={() => {
            const next = !muted;
            setMuted(next);
            bgm.setMuted(next);
          }}
          onChangeVolume={(v) => {
            setVolume(v);
            if (muted && v > 0) {
              setMuted(false);
              bgm.setMuted(false);
            }
            bgm.setVolume(v);
          }}
          onChangeLocale={changeLocale}
          onOpenCloud={() => setCloudOpen(true)}
          onRequestReset={() => setNewGameConfirm(true)}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {dungeonPortalOpen && save && (
        <DungeonPortalModal
          locale={locale}
          save={save}
          onEnterDungeon={handleEnterDungeonDirect}
          onClose={() => setDungeonPortalOpen(false)}
        />
      )}

      {worldMapOpen && save && (
        <WorldMapModal
          locale={locale}
          currentScene={screen === 'home' ? 'home' : activeScene}
          onClose={() => setWorldMapOpen(false)}
        />
      )}

      {charMenuTab && save && (
        <CharacterMenuModal
          t={t}
          locale={locale}
          save={save}
          initialTab={charMenuTab}
          onOpenInventory={() => setInventoryOpen(true)}
          onOpenAlchemy={save.joinedAlchemistGuild ? () => setAlchemyOpen(true) : undefined}
          onClose={() => setCharMenuTab(null)}
        />
      )}

      {inventoryOpen && save && (
        <InventoryModal
          t={t}
          locale={locale}
          save={save}
          onEquip={(itemId) => {
            const def = EQUIP_ITEMS.find((e) => e.id === itemId);
            if (def?.slot) handleEquipToggle(itemId, def.slot);
          }}
          onUnequip={(slot) => {
            const eqId = save.equipped[slot];
            if (eqId) handleEquipToggle(eqId, slot);
          }}
          onClose={() => setInventoryOpen(false)}
        />
      )}

      {cgOpen && save && (
        <CgGalleryModal
          t={t}
          locale={locale}
          unlockedCgs={save.unlockedCgs}
          onClose={() => setCgOpen(false)}
        />
      )}

      {cloudOpen && save && (
        <CloudSaveModal
          t={t}
          locale={locale}
          save={save}
          onImport={(imported) => {
            setSave(imported);
            setScreen(imported.location);
          }}
          onClose={() => setCloudOpen(false)}
        />
      )}

      {alchemyOpen && save && (
        <AlchemyMapModal
          locale={locale}
          save={save}
          onClose={() => setAlchemyOpen(false)}
          onCompleteBrew={({ consumedIngredients, newlyExplored, potion, failed }) => {
            const nextIng = { ...save.alchemyIngredients };
            for (const [k, qty] of Object.entries(consumedIngredients)) {
              if (qty) nextIng[k as AlchemyIngredientId] = Math.max(0, (nextIng[k as AlchemyIngredientId] || 0) - qty);
            }
            const { nextMinute, nextTimeOfDay } = consumeTime(save.currentMinute, ACTION_TIME_COSTS.alchemy);
            const nextPotions = potion ? [...save.brewedPotions, potion] : save.brewedPotions;
            const fameGain = potion ? (potion.tier === 3 ? 10 : potion.tier === 2 ? 6 : 3) : 0;
            const updated = checkAndTriggerFameEvents({
              ...save,
              currentMinute: nextMinute,
              timeOfDay: nextTimeOfDay,
              alchemyIngredients: nextIng,
              alchemyExplored: newlyExplored,
              brewedPotions: nextPotions,
              potions: potion?.effectId === 'heal' ? save.potions + 1 : save.potions,
              stats: { ...save.stats, fame: save.stats.fame + fameGain },
            });
            setSave(updated);
            setAlchemyOpen(false);
            if (potion) {
              const def = POTION_NODE_MAP[potion.effectId];
              showToast(`⚗️ 煉製成功！${def.icon} ${def.name[locale]} (${getPotionTierLabel(potion.tier)})`);
            } else if (failed) {
              showToast('☠️ 觸及骷髏區，藥水煉製失敗！');
            }
          }}
        />
      )}

      {v2HubTab && save && (
        <ChronicleV2HubModal
          locale={locale}
          save={save}
          initialTab={v2HubTab}
          onClose={() => setV2HubTab(null)}
          onOpenAlchemy={() => {
            setV2HubTab(null);
            setAlchemyOpen(true);
          }}
          onStartHaggle={(req) => setHaggleReq(req)}
          onBuyMerchantItem={(merchant: DailyMerchant, item: MerchantStockItem, finalPrice: number) => {
            if (save.stats.gold < finalPrice) {
              showToast(t.notEnoughGold);
              return;
            }
            const boughtKey = `${save.day}:${merchant.id}:${item.itemKey}`;
            const nextMaterials = { ...save.materials };
            const nextHerbs = { ...save.alchemyIngredients };
            if (item.kind === 'alchemy' && item.alchemyId) {
              nextHerbs[item.alchemyId] = (nextHerbs[item.alchemyId] || 0) + 1;
            } else if (item.materialId) {
              nextMaterials[item.materialId] = (nextMaterials[item.materialId] || 0) + 1;
            }
            setSave({
              ...save,
              materials: nextMaterials,
              alchemyIngredients: nextHerbs,
              dailyMerchantBought: {
                ...save.dailyMerchantBought,
                [boughtKey]: (save.dailyMerchantBought[boughtKey] || 0) + 1,
              },
              stats: { ...save.stats, gold: save.stats.gold - finalPrice },
            });
            showToast(`🛒 購得 ${item.icon} ${item.name[locale]} (-${finalPrice}G)`);
          }}
          onSellPotion={(potion: BrewedPotion, merchantName: string, finalPrice: number) => {
            const updated = checkAndTriggerFameEvents({
              ...save,
              brewedPotions: save.brewedPotions.filter((p) => p.id !== potion.id),
              stats: { ...save.stats, gold: save.stats.gold + finalPrice, fame: save.stats.fame + 4 },
            });
            setSave(updated);
            showToast(`💰 售出藥水給 ${merchantName} (+${finalPrice}G)`);
          }}
          onRegisterAdventurer={() => {
            setSave({ ...save, adventurerRegistered: true, adventurerRank: 'F', guildMerit: save.guildMerit + 10 });
            showToast('📜 冒險家登記完成！已領取 Rank F 冒險者證 (+10 功績)');
          }}
          onTakeRankExam={() => {
            const promo = getNextPromotion(save.adventurerRank);
            if (!promo) return;
            const updated = checkAndTriggerFameEvents({
              ...save,
              adventurerRank: promo.toRank,
              stats: {
                ...save.stats,
                gold: save.stats.gold - promo.feeGold + promo.rewardGold,
                fame: save.stats.fame + 15,
              },
            });
            setSave(updated);
            showToast(`🏅 恭喜晉升冒險家 Rank ${promo.toRank}！(+${promo.rewardGold}G)`);
          }}
          onJoinGuild={(g) => {
            const fee = g === 'alchemist' ? ALCHEMIST_GUILD_FEE : MERCHANTS_GUILD_FEE;
            if (save.stats.gold < fee) return;
            setSave({
              ...save,
              joinedAlchemistGuild: g === 'alchemist' ? true : save.joinedAlchemistGuild,
              joinedMerchantsGuild: g === 'merchants' ? true : save.joinedMerchantsGuild,
              alchemyIngredients:
                g === 'alchemist'
                  ? { ...save.alchemyIngredients, voidcrystal: (save.alchemyIngredients.voidcrystal || 0) + 2 }
                  : save.alchemyIngredients,
              stats: { ...save.stats, gold: save.stats.gold - fee, fame: save.stats.fame + 12 },
            });
            showToast(g === 'alchemist' ? '⚗️ 已加盟星界鍊金工會（贈送虛空結晶×2）！' : '⚖️ 已加盟商會聯盟（享貸款與運費折扣）！');
          }}
          onCompleteNobleContract={(eventId) => {
            const ev = FAME_MILESTONE_EVENTS.find((e) => e.id === eventId);
            if (!ev || !ev.reqPotionEffect) return;
            const idx = findMatchingPotionIndex(save.brewedPotions, ev.reqPotionEffect, ev.reqPotionMinTier || 1);
            if (idx < 0) return;
            const nextPots = [...save.brewedPotions];
            nextPots.splice(idx, 1);
            const { nextMinute, nextTimeOfDay } = consumeTime(save.currentMinute, ACTION_TIME_COSTS.noble_contract);
            const updated = checkAndTriggerFameEvents({
              ...save,
              currentMinute: nextMinute,
              timeOfDay: nextTimeOfDay,
              brewedPotions: nextPots,
              guildMerit: save.guildMerit + ev.rewardMerit,
              completedNobleContracts: [...save.completedNobleContracts, ev.id],
              stats: {
                ...save.stats,
                gold: save.stats.gold + ev.rewardGold,
                fame: save.stats.fame + ev.rewardFame,
              },
            });
            setSave(updated);
            showToast(`👑 貴族特約完成！+${ev.rewardGold}G · +${ev.rewardFame} 名聲`);
          }}
          onRunCaravan={(route: TradeRouteDef) => {
            if (save.stats.gold < route.buyCost || !canAffordTime(save.currentMinute, ACTION_TIME_COSTS.caravan)) return;
            const wp = resolveWorldPhase(save.day, save.mainQuestIndex, save.worldPhaseOverride);
            const { nextMinute, nextTimeOfDay } = consumeTime(save.currentMinute, ACTION_TIME_COSTS.caravan);
            const ambush = Math.random() * 100 < route.riskPct;
            const wonAmbush = !ambush || save.stats.atk >= 22;
            const rev = wonAmbush ? Math.round(route.baseRevenue * wp.foodLuxuryMult) : Math.round(route.buyCost * 0.6);
            const bonusHerb = Math.random() < 0.45 ? 1 : 0;
            const updated = checkAndTriggerFameEvents({
              ...save,
              currentMinute: nextMinute,
              timeOfDay: nextTimeOfDay,
              caravanRunsCompleted: save.caravanRunsCompleted + 1,
              guildMerit: save.guildMerit + (save.adventurerRegistered ? 15 : 0),
              alchemyIngredients: {
                ...save.alchemyIngredients,
                windbloom: (save.alchemyIngredients.windbloom || 0) + bonusHerb,
              },
              stats: {
                ...save.stats,
                gold: save.stats.gold - route.buyCost + rev,
                fame: save.stats.fame + (wonAmbush ? route.fameGain : 2),
              },
            });
            setSave(updated);
            setV2HubTab(null);
            setTheater({
              title: route.goodsName[locale],
              subtitle: `🐪 跑商結算 · ${formatClock(nextMinute)}`,
              lines: ambush
                ? wonAmbush
                  ? ['途中遭遇強盜攔截！你憑藉戰力成功擊退盜匪並平安送達貨物！']
                  : ['途中遭遇強盜攔截，損失了部分貨物…（提升 ATK 可擊退強盜）']
                : ['商隊一路順風抵達鄰鎮！特產大賣並順路採集到稀有草藥！'],
              isGreatSuccess: wonAmbush && !ambush,
              deltas: [
                { label: 'NET GOLD', value: `${rev - route.buyCost >= 0 ? '+' : ''}${rev - route.buyCost} G`, positive: rev >= route.buyCost },
                { label: 'FAME', value: `+${wonAmbush ? route.fameGain : 2}`, positive: true },
              ],
            });
          }}
          onOrderSupply={(source, itemKind, itemId, qty, unitCost) => {
            const wp = resolveWorldPhase(save.day, save.mainQuestIndex, save.worldPhaseOverride);
            const q = computeShippingQuote(source, qty, unitCost, save.logisticsWagonLevel, save.joinedMerchantsGuild, wp);
            if (save.stats.gold < q.totalGold) return;
            if (q.transitDays === 0) {
              setSave({
                ...save,
                alchemyIngredients:
                  itemKind === 'alchemy'
                    ? { ...save.alchemyIngredients, [itemId]: (save.alchemyIngredients[itemId as AlchemyIngredientId] || 0) + qty }
                    : save.alchemyIngredients,
                stats: { ...save.stats, gold: save.stats.gold - q.totalGold },
              });
              showToast(`📦 當地批發即時入庫 ×${qty} (-${q.totalGold}G)`);
            } else {
              setSave({
                ...save,
                pendingShipments: [
                  ...save.pendingShipments,
                  {
                    id: `ship_${Date.now()}`,
                    source,
                    itemKind,
                    itemId,
                    qty,
                    arriveDay: save.day + q.transitDays,
                  },
                ],
                stats: { ...save.stats, gold: save.stats.gold - q.totalGold },
              });
              showToast(`🚚 跨城物流已發車！預計 Day ${save.day + q.transitDays} 09:00 送達`);
            }
          }}
          onUpgradeWagon={() => {
            const cost = 320 * save.logisticsWagonLevel;
            if (save.stats.gold < cost || save.logisticsWagonLevel >= 3) return;
            setSave({
              ...save,
              logisticsWagonLevel: save.logisticsWagonLevel + 1,
              stats: { ...save.stats, gold: save.stats.gold - cost },
            });
            showToast(`🐎 特快馬車升級至 Lv.${save.logisticsWagonLevel + 1}！`);
          }}
          onUnlockSalesNode={(node: SalesTreeNodeDef) => {
            if (save.stats.gold < node.unlockCost || save.unlockedSalesNodes.includes(node.id)) return;
            setSave({
              ...save,
              unlockedSalesNodes: [...save.unlockedSalesNodes, node.id],
              stats: { ...save.stats, gold: save.stats.gold - node.unlockCost, fame: save.stats.fame + 8 },
            });
            showToast(`🌳 解鎖販售品項：${node.name[locale]}！`);
          }}
          onBankDeposit={(amt) => {
            if (save.stats.gold < amt) return;
            setSave({ ...save, bankDeposit: save.bankDeposit + amt, stats: { ...save.stats, gold: save.stats.gold - amt } });
            showToast(`🏦 存入王室銀行 ${amt}G（日息 2%）`);
          }}
          onBankWithdraw={(amt) => {
            if (save.bankDeposit < amt) return;
            setSave({ ...save, bankDeposit: save.bankDeposit - amt, stats: { ...save.stats, gold: save.stats.gold + amt } });
            showToast(`🏦 提領 ${amt}G`);
          }}
          onTakeLoan={(offer: LoanOfferDef) => {
            const loan = createLoan(offer, save.day, save.joinedMerchantsGuild);
            setSave({
              ...save,
              bankLoans: [...save.bankLoans, loan],
              stats: { ...save.stats, gold: save.stats.gold + offer.principal },
            });
            showToast(`💰 已核貸 ${offer.principal}G（期限 Day ${loan.dueDay}）`);
          }}
          onRepayLoan={(loanId) => {
            const ln = save.bankLoans.find((l) => l.id === loanId);
            if (!ln || save.stats.gold < ln.remaining) return;
            setSave({
              ...save,
              bankLoans: save.bankLoans.filter((l) => l.id !== loanId),
              stats: { ...save.stats, gold: save.stats.gold - ln.remaining, fame: save.stats.fame + 5 },
            });
            showToast(`✅ 貸款已結清！信用名聲 +5`);
          }}
          onUpgradeEstate={(kind) => {
            const cost = kind === 'herb' ? 280 + save.manorHerbGardenLevel * 260 : 240 + save.manorOrchardLevel * 220;
            if (save.stats.gold < cost) return;
            setSave({
              ...save,
              manorHerbGardenLevel: kind === 'herb' ? Math.min(3, save.manorHerbGardenLevel + 1) : save.manorHerbGardenLevel,
              manorOrchardLevel: kind === 'orchard' ? Math.min(3, save.manorOrchardLevel + 1) : save.manorOrchardLevel,
              stats: { ...save.stats, gold: save.stats.gold - cost },
            });
            showToast(`🏡 莊園設施升級成功！隔日 09:00 AM 自動豐收直供！`);
          }}
          onTakeAcademyCourse={(course: AcademyCourseDef) => {
            if (save.stats.gold < course.tuitionGold || !canAffordTime(save.currentMinute, course.timeCostMin)) return;
            const { nextMinute, nextTimeOfDay } = consumeTime(save.currentMinute, course.timeCostMin);
            const extraExplored: Array<[number, number]> =
              course.id === 'course_alchemy_precision'
                ? [[130, 104]]
                : course.id === 'course_pantheon_chronicle'
                ? [[-148, -64], [130, 104]]
                : [];
            const updated = checkAndTriggerFameEvents({
              ...save,
              currentMinute: nextMinute,
              timeOfDay: nextTimeOfDay,
              academyCoursesCompleted: [...save.academyCoursesCompleted, course.id],
              alchemyExplored: [...save.alchemyExplored, ...extraExplored],
              stats: {
                ...save.stats,
                gold: save.stats.gold - course.tuitionGold,
                magic: save.stats.magic + course.bonusMagic,
                atk: save.stats.atk + course.bonusAtk,
                fame: save.stats.fame + course.bonusFame,
              },
            });
            setSave(updated);
            showToast(`🎓 修畢「${course.name[locale]}」！`);
          }}
        />
      )}

      {activeJobGame && save && (
        <JobMinigameModal
          kind={activeJobGame}
          locale={locale}
          onClose={() => setActiveJobGame(null)}
          onComplete={(outcome: JobMinigameOutcome) => {
            const { nextMinute, nextTimeOfDay } = consumeTime(save.currentMinute, outcome.timeCostMin);
            const nextHerbs = { ...save.alchemyIngredients };
            for (const [k, qty] of Object.entries(outcome.harvestedHerbs)) {
              if (qty) nextHerbs[k as AlchemyIngredientId] = (nextHerbs[k as AlchemyIngredientId] || 0) + qty;
            }
            const nextStats = {
              ...save.stats,
              gold: save.stats.gold + outcome.goldEarned,
              fame: save.stats.fame + outcome.fameEarned,
              fatigue: Math.min(100, save.stats.fatigue + 12),
              ...(outcome.statDelta
                ? { [outcome.statDelta.key]: save.stats[outcome.statDelta.key] + outcome.statDelta.amount }
                : {}),
            };
            const updated = checkAndTriggerFameEvents({
              ...save,
              currentMinute: nextMinute,
              timeOfDay: nextTimeOfDay,
              alchemyIngredients: nextHerbs,
              guildMerit: save.guildMerit + (save.adventurerRegistered ? outcome.meritEarned : 0),
              jobsCompleted: save.jobsCompleted + 1,
              fishCatchCount: outcome.kind === 'fishing' ? save.fishCatchCount + 1 : save.fishCatchCount,
              stats: nextStats,
            });
            setSave(updated);
            setActiveJobGame(null);
            showToast(outcome.summary[locale]);
          }}
        />
      )}

      {haggleReq && save && (
        <HaggleModal
          locale={locale}
          mode={haggleReq.mode}
          itemLabel={haggleReq.itemLabel}
          merchantName={haggleReq.merchantName}
          basePrice={haggleReq.basePrice}
          onConfirm={(finalPrice) => {
            const fn = haggleReq.onSuccess;
            setHaggleReq(null);
            fn(finalPrice);
          }}
          onFailed={() => {
            const lockKey = `${save.day}:${haggleReq.merchantId}`;
            setSave({
              ...save,
              dailyMerchantLocked: { ...save.dailyMerchantLocked, [lockKey]: true },
            });
            setHaggleReq(null);
            showToast('💢 商人耐心歸零，今日拒絕再與你議價！');
          }}
          onCancel={() => setHaggleReq(null)}
        />
      )}

      {newGameConfirm && (
        <div className="modal-backdrop" data-testid="new-game-confirm-modal" onClick={() => setNewGameConfirm(false)}>
          <div className="glass-modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title">{t.newGameConfirmTitle}</h2>
            <p className="modal-desc">{t.newGameConfirmBody}</p>
            <div className="confirm-row">
              <button type="button" className="btn-glass-lg" onClick={() => setNewGameConfirm(false)}>
                {t.cancel}
              </button>
              <button
                type="button"
                className="btn-crimson-lg"
                data-testid="confirm-new-game-btn"
                onClick={handleConfirmReset}
              >
                {t.confirm}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
