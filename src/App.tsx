import React, { useEffect, useState } from 'react';
import { Cloud, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import {
  ActivityTheaterResult,
  ApostleId,
  CgId,
  ClassId,
  Locale,
  MaterialId,
  PartyMember,
  SaveState,
  ScreenMode,
  ShopType,
  TIME_ORDER,
  TownId,
} from './types';
import { TRANSLATIONS } from './i18n';
import { createInitialSave, EquipItemDef, HOUSE_TIERS, JobDef, RecipeDef } from './data/gameData';
import { QuestDef } from './data/quests';
import { DialogueContext, getDialogueLines } from './data/dialogue';
import { clearLocalSave, loadLocalSave, persistLocalSave } from './engine/cloudSave';
import { bgm } from './engine/audio';
import { CreatorScreen } from './components/CreatorScreen';
import { HomeScreen } from './components/HomeScreen';
import { TownMapScreen } from './components/TownMapScreen';
import { FacilityKind, TownFacilityScreen } from './components/TownFacilityScreen';
import { OutskirtsScreen } from './components/OutskirtsScreen';
import { Dungeon3D } from './components/Dungeon3D';
import { ActivityTheaterModal } from './components/ActivityTheaterModal';
import { QuestLogModal } from './components/QuestLogModal';
import { CgGalleryModal } from './components/CgGalleryModal';
import { CloudSaveModal } from './components/CloudSaveModal';
import { VnDialogueBox } from './components/VnDialogueBox';

const LOCALE_KEY = 'cp-chronicle-locale';

function advanceTime(save: SaveState): { day: number; timeOfDay: SaveState['timeOfDay']; passiveGold: number } {
  const idx = TIME_ORDER.indexOf(save.timeOfDay);
  if (idx < TIME_ORDER.length - 1) {
    return { day: save.day, timeOfDay: TIME_ORDER[idx + 1], passiveGold: 0 };
  }
  const passiveGold = save.shop.opened ? save.shop.staffCount * 45 : 0;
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

  const [muted, setMuted] = useState(() => bgm.isMuted());
  const [volume, setVolume] = useState(() => bgm.getVolume());
  const [toast, setToast] = useState<string | null>(null);
  const [theater, setTheater] = useState<ActivityTheaterResult | null>(null);
  const [questsOpen, setQuestsOpen] = useState(false);
  const [cgOpen, setCgOpen] = useState(false);
  const [cloudOpen, setCloudOpen] = useState(false);
  const [newGameConfirm, setNewGameConfirm] = useState(false);
  const [vnText, setVnText] = useState<string | null>(null);
  const [vnLineIdx, setVnLineIdx] = useState(0);
  const [standeeHopKey, setStandeeHopKey] = useState(0);

  const t = TRANSLATIONS[locale];

  // Auto-dismiss VN dialogue after 5.5s of inactivity
  useEffect(() => {
    if (!vnText) return;
    const id = setTimeout(() => setVnText(null), 5500);
    return () => clearTimeout(id);
  }, [vnText, standeeHopKey]);

  // Clear stale VN dialogue on scene transition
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

  const handleRunJob = (job: JobDef) => {
    if (!save) return;
    if (save.stats.fatigue >= 90) {
      showToast(t.tooTired);
      return;
    }
    const great = Math.random() < 0.32 + save.stats.mood * 0.002;
    const mult = great ? 1.35 : 1.0;
    const goldGain = Math.round(job.gold * mult);
    const statGain = Math.round(job.statGain * mult);
    const { day, timeOfDay, passiveGold } = advanceTime(save);

    const nextStats = {
      ...save.stats,
      gold: save.stats.gold + goldGain + passiveGold,
      fatigue: Math.min(100, save.stats.fatigue + job.fatigue),
      stamina: Math.max(10, save.stats.stamina - 12),
      mood: Math.max(0, Math.min(100, save.stats.mood + (great ? 6 : -2))),
      [job.statKey]:
        job.statKey === 'stamina'
          ? Math.min(save.stats.maxStamina, save.stats.stamina + statGain)
          : save.stats[job.statKey] + statGain,
    };

    setSave({
      ...save,
      day,
      timeOfDay,
      stats: nextStats,
      jobsCompleted: save.jobsCompleted + 1,
    });

    setTheater({
      title: job.name[locale],
      subtitle: t.townJobsPin,
      lines: job.lines[locale],
      isGreatSuccess: great,
      deltas: [
        { label: t.statGold, value: `+${goldGain + passiveGold} G`, positive: true },
        { label: job.statKey.toUpperCase(), value: `+${statGain}`, positive: true },
        { label: t.statFatigue, value: `+${job.fatigue}`, positive: false },
      ],
    });
  };

  const handleRest = () => {
    if (!save) return;
    const { day, timeOfDay, passiveGold } = advanceTime(save);
    const fatigueDrop = 32 + save.houseTier * 6;
    setSave({
      ...save,
      day,
      timeOfDay,
      stats: {
        ...save.stats,
        stamina: save.stats.maxStamina,
        fatigue: Math.max(0, save.stats.fatigue - fatigueDrop),
        mood: Math.min(100, save.stats.mood + 18),
        gold: save.stats.gold + passiveGold,
      },
    });
    setTheater({
      title: t.homeRestBtn,
      subtitle: t.homeTitle,
      lines:
        locale === 'en'
          ? ['Steeping fragrant starlight tea by the sunlit window…', 'Refreshed and full of energy for the next adventure!']
          : locale === 'ja'
          ? ['窓辺で香り高い星光ティーをゆっくり淹れています…', '疲れがすっきり抜けて元気いっぱいになった！']
          : ['在窗邊泡上一壺溫熱的星光紅茶，享受片刻悠閒…', '疲勞一掃而空，精神與心情都煥然一新了！'],
      isGreatSuccess: true,
      deltas: [
        { label: t.statStamina, value: 'MAX', positive: true },
        { label: t.statFatigue, value: `-${fatigueDrop}`, positive: true },
        { label: t.statMood, value: '+18', positive: true },
      ],
    });
  };

  const handleUpgradeHouse = () => {
    if (!save) return;
    const nextTier = HOUSE_TIERS.find((h) => h.tier === save.houseTier + 1);
    if (!nextTier) return;
    if (save.stats.gold < nextTier.cost) {
      showToast(t.notEnoughGold);
      return;
    }
    const newMax = 100 + nextTier.maxStaminaBonus;
    setSave({
      ...save,
      houseTier: nextTier.tier,
      stats: {
        ...save.stats,
        gold: save.stats.gold - nextTier.cost,
        maxStamina: newMax,
        stamina: newMax,
        mood: 100,
      },
    });
    showToast(`${t.homeUpgradeHouse}: ${nextTier.name[locale]}!`);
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

  const handleOpenShop = (type: ShopType) => {
    if (!save) return;
    if (save.stats.gold < 180) {
      showToast(t.notEnoughGold);
      return;
    }
    const firstCg = !save.unlockedCgs.includes('cg_01');
    const unlockedCgs: CgId[] = firstCg ? [...save.unlockedCgs, 'cg_01'] : save.unlockedCgs;
    setSave({
      ...save,
      shop: { ...save.shop, opened: true, type },
      unlockedCgs,
      stats: { ...save.stats, gold: save.stats.gold - 180, fame: save.stats.fame + 10 },
    });
    setTheater({
      title: t.shopTypeNames[type],
      subtitle: t.townShopTitle,
      lines:
        locale === 'en'
          ? ['Polishing the brass signboard and hanging starlight lanterns…', 'Your very own shop is officially open for business!']
          : locale === 'ja'
          ? ['真鍮の看板を磨き、星光のランタンを掲げて開店準備…', 'ついにあなただけのお店が華々しくオープンした！']
          : ['擦亮黃銅招牌並掛起溫暖的星光燈串…', '屬於你的第一間城鎮店鋪盛大開幕啦！'],
      isGreatSuccess: true,
      deltas: [{ label: t.statFame, value: '+10', positive: true }],
      unlockedCg: firstCg ? 'cg_01' : undefined,
    });
  };

  const handleRunShopShift = () => {
    if (!save) return;
    if (save.stats.fatigue >= 90) {
      showToast(t.tooTired);
      return;
    }
    const great = Math.random() < 0.38;
    const rev = Math.round((115 + save.stats.charm * 1.4 + save.shop.staffCount * 35) * (great ? 1.3 : 1));
    const { day, timeOfDay, passiveGold } = advanceTime(save);
    setSave({
      ...save,
      day,
      timeOfDay,
      stats: {
        ...save.stats,
        gold: save.stats.gold + rev + passiveGold,
        fame: save.stats.fame + 5,
        charm: save.stats.charm + 3,
        fatigue: Math.min(100, save.stats.fatigue + 16),
      },
    });
    setTheater({
      title: t.shopRunShift,
      subtitle: t.shopTypeNames[save.shop.type],
      lines:
        locale === 'en'
          ? ['Welcoming cheerful townsfolk with warm aromas…', 'The counter stayed busy all shift—registers are ringing!']
          : locale === 'ja'
          ? ['焼きたての香りと笑顔でお客さんをお出迎え中…', '大繁盛のシフト終了、売上も評判も絶好調！']
          : ['伴隨香氣與笑容迎接絡繹不絕的城鎮熟客…', '整場營業人氣滿滿，口碑與營收雙雙創新高！'],
      isGreatSuccess: great,
      deltas: [
        { label: t.statGold, value: `+${rev + passiveGold} G`, positive: true },
        { label: t.statFame, value: '+5', positive: true },
        { label: t.statFatigue, value: '+16', positive: false },
      ],
    });
  };

  const handleHireStaff = () => {
    if (!save) return;
    const cost = 140 + save.shop.staffCount * 90;
    if (save.stats.gold < cost) {
      showToast(t.notEnoughGold);
      return;
    }
    setSave({
      ...save,
      shop: { ...save.shop, staffCount: save.shop.staffCount + 1 },
      stats: { ...save.stats, gold: save.stats.gold - cost },
    });
    showToast(`${t.shopStaffCount}: ${save.shop.staffCount + 1}`);
  };

  const handleCraftRecipe = (recipe: RecipeDef) => {
    if (!save) return;
    const nextMats = { ...save.materials };
    for (const [k, qty] of Object.entries(recipe.ingredients)) {
      if ((nextMats[k as MaterialId] || 0) < (qty || 0)) {
        showToast(t.shopNeedMaterials);
        return;
      }
      nextMats[k as MaterialId] -= qty || 0;
    }
    const { day, timeOfDay, passiveGold } = advanceTime(save);
    setSave({
      ...save,
      day,
      timeOfDay,
      materials: nextMats,
      stats: {
        ...save.stats,
        gold: save.stats.gold + recipe.sellGold + passiveGold,
        fame: save.stats.fame + recipe.fameGain,
        fatigue: Math.min(100, save.stats.fatigue + 10),
      },
    });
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

  const handleBuyEquip = (item: EquipItemDef) => {
    if (!save) return;
    if (save.stats.gold < item.cost) {
      showToast(t.notEnoughGold);
      return;
    }
    if (item.isPotion) {
      setSave({
        ...save,
        potions: save.potions + 1,
        stats: { ...save.stats, gold: save.stats.gold - item.cost },
      });
    } else if (!save.ownedItems.includes(item.id)) {
      setSave({
        ...save,
        ownedItems: [...save.ownedItems, item.id],
        stats: {
          ...save.stats,
          gold: save.stats.gold - item.cost,
          atk: save.stats.atk + item.atkBonus,
          def: save.stats.def + item.defBonus,
        },
      });
    }
  };

  const handleTownStroll = () => {
    if (!save) return;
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
        { label: t.statMood, value: '+10', positive: true },
      ],
      unlockedCg: unlockFestival ? 'cg_03' : undefined,
    });
  };

  const handleExploreWilderness = () => {
    if (!save) return;
    if (save.stats.fatigue >= 90) {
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

  const handleDungeonExit = (res: {
    victory: boolean;
    goldEarned: number;
    fameEarned: number;
    expEarned: number;
    potionsUsed: number;
  }) => {
    if (!save) return;
    const { day, timeOfDay, passiveGold } = advanceTime(save);
    const totalExp = save.stats.exp + res.expEarned;
    const levelUp = totalExp >= save.stats.level * 50;
    const unlockCg4 = res.victory && !save.unlockedCgs.includes('cg_04');
    const unlockedCgs: CgId[] = unlockCg4 ? [...save.unlockedCgs, 'cg_04'] : save.unlockedCgs;

    setSave({
      ...save,
      day,
      timeOfDay,
      location: 'outskirts',
      potions: Math.max(0, save.potions - res.potionsUsed),
      dungeonsCleared: save.dungeonsCleared + (res.victory ? 1 : 0),
      unlockedCgs,
      stats: {
        ...save.stats,
        gold: save.stats.gold + res.goldEarned + passiveGold,
        fame: save.stats.fame + res.fameEarned,
        exp: levelUp ? totalExp - save.stats.level * 50 : totalExp,
        level: levelUp ? save.stats.level + 1 : save.stats.level,
        atk: levelUp ? save.stats.atk + 4 : save.stats.atk,
        fatigue: Math.min(100, save.stats.fatigue + 18),
      },
    });
    setScreen('outskirts');
    if (unlockCg4) {
      setTheater({
        title: t.dungeonVictoryTitle,
        subtitle: t.dungeonTitle,
        lines:
          locale === 'en'
            ? ['The Shadow Cloister boss dissolves into golden stardust…', 'Victory! New Milestone CG unlocked!']
            : locale === 'ja'
            ? ['影の回廊のボスが黄金の星屑となって消えていく…', '見事な完全勝利！記念イベントCGが解放された！']
            : ['暗影回廊的首領化作漫天金色星塵消散…', '凱旋大捷！解鎖地下城勝利紀念 CG！'],
        isGreatSuccess: true,
        deltas: [
          { label: t.statGold, value: `+${res.goldEarned} G`, positive: true },
          { label: t.statFame, value: `+${res.fameEarned}`, positive: true },
        ],
        unlockedCg: 'cg_04',
      });
    }
  };

  const facilityMap: Partial<Record<ScreenMode, FacilityKind>> = {
    facility_guild: 'guild',
    facility_jobs: 'jobs',
    facility_shop: 'shop',
    facility_market: 'market',
    facility_equip: 'equip',
  };
  const activeFacility = facilityMap[screen] || null;

  return (
    <div className="app-root">
      <header className="top-bar">
        <div className="top-bar-left">
          <img src="./assets/ui/cp_boot_logo.png" alt="" className="brand-crest" />
          <div className="brand-titles">
            <strong>{t.gameTitle}</strong>
            {save && screen !== 'creator' && (
              <span className="day-pill">
                {t.dayLabel.replace('{d}', String(save.day))} · {t.timeNames[save.timeOfDay]}
              </span>
            )}
          </div>
        </div>

        <div className="top-bar-right">
          <div className="audio-controls">
            <button
              type="button"
              className="btn-glass-icon"
              aria-label={muted ? t.bgmUnmute : t.bgmMute}
              onClick={() => {
                const next = !muted;
                setMuted(next);
                bgm.setMuted(next);
              }}
            >
              {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={muted ? 0 : volume}
              className="vol-slider"
              aria-label="BGM Volume"
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                setVolume(v);
                if (muted && v > 0) {
                  setMuted(false);
                  bgm.setMuted(false);
                }
                bgm.setVolume(v);
              }}
            />
          </div>

          {save && screen !== 'creator' && (
            <>
              <button
                type="button"
                className="btn-glass-sm"
                data-testid="open-cloud-btn"
                onClick={() => setCloudOpen(true)}
              >
                <Cloud size={14} />
                <span className="hide-xs">{t.cloudSave}</span>
              </button>
              <button
                type="button"
                className="btn-glass-sm"
                data-testid="new-game-btn"
                onClick={() => setNewGameConfirm(true)}
              >
                <RotateCcw size={14} />
                <span className="hide-xs">{t.newGame}</span>
              </button>
            </>
          )}

          <div className="lang-group" role="group" aria-label="Language">
            {(['zh-TW', 'en', 'ja'] as Locale[]).map((l) => (
              <button
                key={l}
                type="button"
                className={locale === l ? 'active' : ''}
                onClick={() => changeLocale(l)}
              >
                {l === 'zh-TW' ? '繁' : l === 'en' ? 'EN' : '日'}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="main-stage">
        {screen === 'creator' && (
          <CreatorScreen t={t} locale={locale} onStart={handleStartNewJourney} />
        )}

        {screen === 'home' && save && (
          <HomeScreen
            t={t}
            locale={locale}
            save={save}
            hopKey={standeeHopKey}
            onTapStandee={() => handleTapStandee('home')}
            onRest={handleRest}
            onUpgradeHouse={handleUpgradeHouse}
            onOpenQuests={() => setQuestsOpen(true)}
            onOpenCg={() => setCgOpen(true)}
            onGoTown={() => {
              setSave({ ...save, location: 'town_map' });
              setScreen('town_map');
            }}
            toast={toast}
          />
        )}

        {screen === 'town_map' && save && (
          <TownMapScreen
            t={t}
            locale={locale}
            save={save}
            hopKey={standeeHopKey}
            onTapStandee={() => handleTapStandee('town_map')}
            toast={toast}
            onReturnHome={() => {
              setSave({ ...save, location: 'home' });
              setScreen('home');
            }}
            onOpenQuests={() => setQuestsOpen(true)}
            onNavigate={(next) => {
              if (next === 'outskirts') {
                setSave({ ...save, location: 'outskirts' });
              }
              setScreen(next);
            }}
            onTownStroll={handleTownStroll}
          />
        )}

        {activeFacility && save && (
          <TownFacilityScreen
            kind={activeFacility}
            t={t}
            locale={locale}
            save={save}
            hopKey={standeeHopKey}
            onTapStandee={() => handleTapStandee(activeFacility)}
            toast={toast}
            onBackToMap={() => setScreen('town_map')}
            onSelectClass={handleSelectClass}
            onHireAlly={handleHireAlly}
            onAcceptSideQuest={handleAcceptSideQuest}
            onRunJob={handleRunJob}
            onOpenShop={handleOpenShop}
            onRunShopShift={handleRunShopShift}
            onHireStaff={handleHireStaff}
            onCraftRecipe={handleCraftRecipe}
            onBuyMaterial={handleBuyMaterial}
            onBuyEquip={handleBuyEquip}
          />
        )}

        {screen === 'outskirts' && save && (
          <OutskirtsScreen
            t={t}
            locale={locale}
            save={save}
            hopKey={standeeHopKey}
            onTapStandee={() => handleTapStandee('outskirts')}
            toast={toast}
            onBackToTownMap={() => {
              setSave({ ...save, location: 'town_map' });
              setScreen('town_map');
            }}
            onEnterDungeon={() => setScreen('dungeon')}
            onExploreWilderness={handleExploreWilderness}
          />
        )}

        {screen === 'dungeon' && save && (
          <Dungeon3D t={t} save={save} onExit={handleDungeonExit} />
        )}
      </main>

      {vnText && save && screen !== 'creator' && screen !== 'dungeon' && !theater && (
        <VnDialogueBox
          t={t}
          locale={locale}
          apostle={save.apostle}
          text={vnText}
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
          onClaimQuest={handleClaimQuest}
          onAbandonSideQuest={handleAbandonSideQuest}
          onClose={() => setQuestsOpen(false)}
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
          save={save}
          onImport={(imported) => {
            setSave(imported);
            setScreen(imported.location);
          }}
          onClose={() => setCloudOpen(false)}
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
