import React, { useEffect, useState } from 'react';
import { Backpack, Cloud, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import {
  ActivityTheaterResult,
  ApostleId,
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
  ShopType,
  TIME_ORDER,
  TownId,
} from './types';
import { TRANSLATIONS } from './i18n';
import {
  createInitialSave,
  EquipItemDef,
  HOUSE_TIERS,
  JobDef,
  MONSTER_DROPS,
  RecipeDef,
  TOWNS,
} from './data/gameData';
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
import { InventoryModal } from './components/InventoryModal';
import { CgGalleryModal } from './components/CgGalleryModal';
import { CloudSaveModal } from './components/CloudSaveModal';
import { VnDialogueBox } from './components/VnDialogueBox';

const LOCALE_KEY = 'cp-chronicle-locale';

function advanceTime(save: SaveState): { day: number; timeOfDay: SaveState['timeOfDay']; passiveGold: number } {
  const idx = TIME_ORDER.indexOf(save.timeOfDay);
  if (idx < TIME_ORDER.length - 1) {
    return { day: save.day, timeOfDay: TIME_ORDER[idx + 1], passiveGold: 0 };
  }
  const passiveGold =
    save.shop.opened && !save.shop.closed ? save.shop.staffCount * 45 * save.shop.branches : 0;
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

  const [dungeonRank, setDungeonRank] = useState<DungeonRank>('D');
  const [muted, setMuted] = useState(() => bgm.isMuted());
  const [volume, setVolume] = useState(() => bgm.getVolume());
  const [toast, setToast] = useState<string | null>(null);
  const [theater, setTheater] = useState<ActivityTheaterResult | null>(null);
  const [questsOpen, setQuestsOpen] = useState(false);
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [cgOpen, setCgOpen] = useState(false);
  const [cloudOpen, setCloudOpen] = useState(false);
  const [newGameConfirm, setNewGameConfirm] = useState(false);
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

  const isCurfewBlocked = (s: SaveState) => s.timeOfDay === 'night' || s.stats.fatigue >= 85;

  const handleRunJob = (job: JobDef) => {
    if (!save) return;
    if (isCurfewBlocked(save)) {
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

    setSave({ ...save, day, timeOfDay, stats: nextStats, jobsCompleted: save.jobsCompleted + 1 });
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

  // Sleeping at owned home ALWAYS transitions to next day Morning!
  const handleSleepHome = () => {
    if (!save) return;
    const localTier = save.ownedHouses[save.town] || 1;
    const tierDef = HOUSE_TIERS.find((h) => h.tier === localTier) || HOUSE_TIERS[0];
    const passiveGold =
      save.shop.opened && !save.shop.closed ? save.shop.staffCount * 45 * save.shop.branches : 0;

    setSave({
      ...save,
      day: save.day + 1,
      timeOfDay: 'morning',
      stats: {
        ...save.stats,
        stamina: save.stats.maxStamina,
        fatigue: Math.max(0, save.stats.fatigue - tierDef.sleepFatigueDrop),
        mood: Math.min(100, save.stats.mood + 18),
        gold: save.stats.gold + passiveGold,
      },
    });
    setTheater({
      title: tierDef.name[locale],
      subtitle: t.dayLabel.replace('{d}', String(save.day + 1)),
      lines:
        locale === 'en'
          ? ['Sleeping peacefully until dawn in your residence…', 'Good morning! Refreshed and ready for a brand-new day!']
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

  const handleOpenShop = (type: ShopType, shopName: string) => {
    if (!save) return;
    if (save.stats.gold < 180) {
      showToast(t.notEnoughGold);
      return;
    }
    const firstCg = !save.unlockedCgs.includes('cg_01');
    const unlockedCgs: CgId[] = firstCg ? [...save.unlockedCgs, 'cg_01'] : save.unlockedCgs;
    setSave({
      ...save,
      shop: { ...save.shop, opened: true, closed: false, type, name: shopName || t.shopTypeNames[type] },
      unlockedCgs,
      stats: { ...save.stats, gold: save.stats.gold - 180, fame: save.stats.fame + 10 },
    });
    setTheater({
      title: shopName || t.shopTypeNames[type],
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

  const handleToggleShopClosed = () => {
    if (!save) return;
    setSave({ ...save, shop: { ...save.shop, closed: !save.shop.closed } });
  };

  const handleExpandShopBranch = () => {
    if (!save) return;
    const townDef = TOWNS.find((tw) => tw.id === save.town) || TOWNS[0];
    if (save.shop.branches >= townDef.maxBranches) return;
    const cost = 360 + save.shop.branches * 240;
    if (save.stats.gold < cost) {
      showToast(t.notEnoughGold);
      return;
    }
    setSave({
      ...save,
      shop: { ...save.shop, branches: save.shop.branches + 1, fame: save.shop.fame + 12 },
      stats: { ...save.stats, gold: save.stats.gold - cost, fame: save.stats.fame + 10 },
    });
    showToast(`Branches: ${save.shop.branches + 1}`);
  };

  const handleJoinMerchantGuild = () => {
    if (!save || save.shop.joinedMerchantGuild) return;
    if (save.stats.gold < 120) {
      showToast(t.notEnoughGold);
      return;
    }
    setSave({
      ...save,
      shop: { ...save.shop, joinedMerchantGuild: true, fame: save.shop.fame + 10 },
      stats: { ...save.stats, gold: save.stats.gold - 120, fame: save.stats.fame + 8 },
    });
    showToast(locale === 'en' ? 'Joined Merchants Guild!' : locale === 'ja' ? '商業ギルド加盟完了！' : '已加入商業公會！');
  };

  const handleRunShopShift = () => {
    if (!save || isCurfewBlocked(save)) {
      showToast(t.tooTired);
      return;
    }
    const great = Math.random() < 0.38;
    const guildMult = save.shop.joinedMerchantGuild ? 1.15 : 1.0;
    const opCost = save.shop.staffCount * 18 + save.shop.branches * 25;
    const gross = Math.round(
      (115 * save.shop.branches + save.stats.charm * 1.4 + save.shop.staffCount * 42) *
        (great ? 1.3 : 1) *
        guildMult
    );
    const profit = Math.max(30, gross - opCost);
    const { day, timeOfDay, passiveGold } = advanceTime(save);
    const nextLog = { day: save.day, revenue: gross, cost: opCost, profit, note: save.shop.name || t.shopTypeNames[save.shop.type] };

    setSave({
      ...save,
      day,
      timeOfDay,
      shop: {
        ...save.shop,
        fame: save.shop.fame + 5,
        revenueLogs: [nextLog, ...save.shop.revenueLogs].slice(0, 8),
      },
      stats: {
        ...save.stats,
        gold: save.stats.gold + profit + passiveGold,
        fame: save.stats.fame + 5,
        charm: save.stats.charm + 3,
        fatigue: Math.min(100, save.stats.fatigue + 16),
      },
    });
    setTheater({
      title: t.shopRunShift,
      subtitle: save.shop.name || t.shopTypeNames[save.shop.type],
      lines:
        locale === 'en'
          ? ['Welcoming cheerful townsfolk with warm aromas…', 'The counter stayed busy all shift—registers are ringing!']
          : locale === 'ja'
          ? ['焼きたての香りと笑顔でお客さんをお出迎え中…', '大繁盛のシフト終了、売上も評判も絶好調！']
          : ['伴隨香氣與笑容迎接絡繹不絕的城鎮熟客…', '整場營業人氣滿滿，扣除成本後淨利豐厚！'],
      isGreatSuccess: great,
      deltas: [
        { label: t.statGold, value: `+${profit + passiveGold} G`, positive: true },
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
    const nextLog = { day: save.day, revenue: recipe.sellGold, cost: 0, profit: recipe.sellGold, note: recipe.name[locale] };
    setSave({
      ...save,
      day,
      timeOfDay,
      materials: nextMats,
      shop: {
        ...save.shop,
        fame: save.shop.fame + recipe.fameGain,
        revenueLogs: [nextLog, ...save.shop.revenueLogs].slice(0, 8),
      },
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

  const handleBuyWorldMap = () => {
    if (!save || save.hasWorldMap) return;
    if (save.stats.gold < 320) {
      showToast(t.notEnoughGold);
      return;
    }
    setSave({
      ...save,
      hasWorldMap: true,
      stats: { ...save.stats, gold: save.stats.gold - 320, fame: save.stats.fame + 8 },
    });
    showToast(locale === 'en' ? 'World Map Purchased!' : locale === 'ja' ? '世界地図を入手！' : '已購得世界大地圖！');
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
      const nextEquipped = { ...save.equipped };
      if (item.slot && !nextEquipped[item.slot]) {
        nextEquipped[item.slot] = item.id;
      }
      setSave({
        ...save,
        ownedItems: [...save.ownedItems, item.id],
        equipped: nextEquipped,
        stats: { ...save.stats, gold: save.stats.gold - item.cost },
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
    const fromTown = TOWNS.find((tw) => tw.id === save.town) || TOWNS[0];
    const fare = fromTown.travelFare[dest];
    if (save.stats.gold < fare.cost) {
      showToast(t.notEnoughGold);
      return;
    }
    const roll = Math.random();
    const banditAttack = roll < 0.35;
    const luckyFind = roll >= 0.75;
    const extraGold = banditAttack ? -30 : luckyFind ? 55 : 0;

    setSave({
      ...save,
      town: dest,
      day: save.day + fare.days,
      timeOfDay: 'morning',
      location: 'town_map',
      stats: {
        ...save.stats,
        gold: Math.max(0, save.stats.gold - fare.cost + extraGold),
        fatigue: Math.min(100, save.stats.fatigue + 12),
        fame: save.stats.fame + (banditAttack ? 6 : 2),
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

  const handleDungeonExit = (res: {
    victory: boolean;
    rank: DungeonRank;
    goldEarned: number;
    fameEarned: number;
    expEarned: number;
    potionsUsed: number;
    dropId?: DropId;
    dropQty?: number;
  }) => {
    if (!save) return;
    const { day, timeOfDay, passiveGold } = advanceTime(save);
    const totalExp = save.stats.exp + res.expEarned;
    const levelUp = totalExp >= save.stats.level * 50;
    const unlockCg4 = res.victory && !save.unlockedCgs.includes('cg_04');
    const unlockedCgs: CgId[] = unlockCg4 ? [...save.unlockedCgs, 'cg_04'] : save.unlockedCgs;
    const nextDrops = { ...save.drops };
    if (res.victory && res.dropId && res.dropQty) {
      nextDrops[res.dropId] = (nextDrops[res.dropId] ?? 0) + res.dropQty;
    }
    const nextClearedRanks =
      res.victory && !save.clearedRanks.includes(res.rank)
        ? [...save.clearedRanks, res.rank]
        : save.clearedRanks;

    setSave({
      ...save,
      day,
      timeOfDay,
      location: 'outskirts',
      potions: Math.max(0, save.potions - res.potionsUsed),
      drops: nextDrops,
      dungeonsCleared: save.dungeonsCleared + (res.victory ? 1 : 0),
      clearedRanks: nextClearedRanks,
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
    if (res.victory) {
      const dropObj = res.dropId ? MONSTER_DROPS.find((d) => d.id === res.dropId) : null;
      setTheater({
        title: `${t.dungeonVictoryTitle} (Rank ${res.rank})`,
        subtitle: t.dungeonTitle,
        lines:
          locale === 'en'
            ? ['The dungeon boss dissolves into golden stardust…', 'Victory! Looted rare monster drops and fame!']
            : locale === 'ja'
            ? ['ダンジョンボスが黄金の星屑となって消えていく…', '完全勝利！希少な魔物ドロップと名声を獲得！']
            : ['地牢首領化作漫天金色星塵消散…', '凱旋大捷！獲得稀有魔物掉落物與豐厚賞金！'],
        isGreatSuccess: true,
        deltas: [
          { label: t.statGold, value: `+${res.goldEarned} G`, positive: true },
          { label: t.statFame, value: `+${res.fameEarned}`, positive: true },
          ...(dropObj && res.dropQty ? [{ label: dropObj.name[locale], value: `+${res.dropQty}`, positive: true }] : []),
        ],
        unlockedCg: unlockCg4 ? 'cg_04' : undefined,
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
                data-testid="open-inventory-btn"
                onClick={() => setInventoryOpen(true)}
              >
                <Backpack size={14} />
                <span className="hide-xs">
                  {locale === 'en' ? 'Inventory' : locale === 'ja' ? 'バッグ' : '背包'}
                </span>
              </button>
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
            onSleepHome={handleSleepHome}
            onSleepInn={handleSleepInn}
            onCampOutdoors={handleCampOutdoors}
            onBuyOrUpgradeHouse={handleBuyOrUpgradeHouse}
            onHomeActivity={handleHomeActivity}
            onOpenInventory={() => setInventoryOpen(true)}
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
            onOpenInventory={() => setInventoryOpen(true)}
            toast={toast}
            onBackToMap={() => setScreen('town_map')}
            onSelectClass={handleSelectClass}
            onHireAlly={handleHireAlly}
            onAcceptSideQuest={handleAcceptSideQuest}
            onSellDrop={handleSellDrop}
            onRunJob={handleRunJob}
            onOpenShop={handleOpenShop}
            onToggleShopClosed={handleToggleShopClosed}
            onExpandShopBranch={handleExpandShopBranch}
            onJoinMerchantGuild={handleJoinMerchantGuild}
            onRunShopShift={handleRunShopShift}
            onHireStaff={handleHireStaff}
            onCraftRecipe={handleCraftRecipe}
            onBuyMaterial={handleBuyMaterial}
            onBuyWorldMap={handleBuyWorldMap}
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
            onOpenInventory={() => setInventoryOpen(true)}
            toast={toast}
            onBackToTownMap={() => {
              setSave({ ...save, location: 'town_map' });
              setScreen('town_map');
            }}
            onEnterDungeon={(rank) => {
              setDungeonRank(rank);
              setScreen('dungeon');
            }}
            onExploreWilderness={handleExploreWilderness}
            onCaravanTravel={handleCaravanTravel}
          />
        )}

        {screen === 'dungeon' && save && (
          <Dungeon3D t={t} save={save} rank={dungeonRank} onExit={handleDungeonExit} />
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
          onClaimQuest={handleClaimQuest}
          onAbandonSideQuest={handleAbandonSideQuest}
          onClose={() => setQuestsOpen(false)}
        />
      )}

      {inventoryOpen && save && (
        <InventoryModal
          t={t}
          locale={locale}
          save={save}
          onEquipToggle={handleEquipToggle}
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
