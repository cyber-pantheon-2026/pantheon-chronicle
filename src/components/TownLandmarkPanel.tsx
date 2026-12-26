import React, { useState } from 'react';
import {
  BookOpen,
  Church,
  Coins,
  EyeOff,
  Fish,
  Minus,
  Orbit,
  Plus,
  Sparkles,
  Swords,
  Wheat,
} from 'lucide-react';
import { DropId, Locale, MaterialId, SaveState, TownId } from '../types';
import { Translations } from '../i18n';
import {
  COUNTRY_MAP_COST,
  MANOR_WORKER_DAILY_WAGE,
  MONSTER_DROPS,
  TOWNS,
  WORLD_MAP_COST,
} from '../data/gameData';
import { ItemIcon } from './ItemIcon';

export type LandmarkKind =
  | 'cathedral'
  | 'library'
  | 'portal'
  | 'barracks'
  | 'fishing'
  | 'manor'
  | 'general'
  | 'blackmarket';

interface TownLandmarkPanelProps {
  kind: LandmarkKind;
  t: Translations;
  locale: Locale;
  save: SaveState;
  curfewBlocked: boolean;
  onCathedralPray: () => void;
  onCathedralDonate: () => void;
  onLibraryStudy: () => void;
  onPortalWarp: (dest: TownId) => void;
  onBarracksTrain: () => void;
  onBarracksBounty: () => void;
  onGoFishing: () => void;
  onBuyManor: () => void;
  onSetManorCrop: (crop: MaterialId) => void;
  onChangeManorWorkers: (delta: number) => void;
  onBuyGeneralItem: (itemId: 'hp_potion' | 'potion_elixir' | 'key_dungeon' | 'country_map' | 'world_map', price: number) => void;
  onBuyBlackMarketItem: (itemId: 'potion_elixir' | 'key_dungeon' | 'shadow_blade' | 'world_map', price: number) => void;
  onSellDrop: (dropId: DropId, channel: 'guild' | 'blackmarket') => void;
}

const MANOR_CROPS: MaterialId[] = ['flour', 'coffee', 'berries', 'spices'];

export const TownLandmarkPanel: React.FC<TownLandmarkPanelProps> = ({
  kind,
  t,
  locale,
  save,
  curfewBlocked,
  onCathedralPray,
  onCathedralDonate,
  onLibraryStudy,
  onPortalWarp,
  onBarracksTrain,
  onBarracksBounty,
  onGoFishing,
  onBuyManor,
  onSetManorCrop,
  onChangeManorWorkers,
  onBuyGeneralItem,
  onBuyBlackMarketItem,
  onSellDrop,
}) => {
  const townDef = TOWNS.find((tw) => tw.id === save.town) || TOWNS[0];
  const manor = save.manorsByTown?.[save.town];
  const isBlessedToday = save.dailyBlessingDay === save.day;

  const [selectedGeneralId, setSelectedGeneralId] = useState<string>('hp_potion');
  const [selectedShadyId, setSelectedShadyId] = useState<string>('potion_elixir');

  // 1. STARLIGHT CATHEDRAL (Grand City)
  if (kind === 'cathedral') {
    return (
      <div className="stack-list" data-testid="landmark-cathedral">
        <div className="rpg-inspector-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
            <Church size={18} color="#fde68a" />
            <strong>
              {locale === 'en' ? 'Daily Starlight Blessing' : locale === 'ja' ? '星輝の祝福' : '星輝祈福與當日戰鬥祝福'}
            </strong>
          </div>
          <p className="panel-hint" style={{ margin: '0 0 0.65rem' }}>
            {isBlessedToday
              ? locale === 'en'
                ? 'Active Today: +8 ATK & +6 DEF in dungeons!'
                : locale === 'ja'
                ? '本日の祝福発動中（ATK+8・DEF+6）！'
                : '今日戰鬥祝福生效中（地牢 ATK +8 / DEF +6）！'
              : locale === 'en'
              ? 'Pray to restore Mood, ease Fatigue, and receive +8 ATK / +6 DEF combat blessing for today.'
              : locale === 'ja'
              ? '祈りを捧げて機嫌回復・疲労軽減＋本日の戦闘祝福（ATK+8/DEF+6）を授かります。'
              : '向星輝聖壇祈福，恢復心情、減輕疲勞並獲得當日戰鬥祝福（ATK +8 / DEF +6）！'}
          </p>
          <div className="shop-top-actions">
            <button
              type="button"
              className="btn-gold-lg"
              data-testid="cathedral-pray-btn"
              disabled={curfewBlocked}
              onClick={onCathedralPray}
            >
              <Sparkles size={15} />
              <span>{locale === 'en' ? 'Pray for Blessing (Free)' : locale === 'ja' ? '祈福する（無料）' : '虔誠祈福（免費）'}</span>
            </button>
            <button
              type="button"
              className="btn-glass-lg"
              data-testid="cathedral-donate-btn"
              onClick={onCathedralDonate}
            >
              <Coins size={15} />
              <span>{locale === 'en' ? 'Donate 80G (+14 Fame)' : locale === 'ja' ? '寄付 80G（名声+14）' : '捐獻香油錢 80G（名聲+14）'}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 2. ROYAL LIBRARY (Grand City)
  if (kind === 'library') {
    return (
      <div className="stack-list" data-testid="landmark-library">
        <div className="rpg-inspector-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.4rem' }}>
            <BookOpen size={18} color="#93c5fd" />
            <strong>{locale === 'en' ? 'Royal Arcane Archives' : locale === 'ja' ? '王立魔導書庫' : '王立星界魔導典籍'}</strong>
          </div>
          <p className="panel-hint" style={{ margin: '0 0 0.7rem' }}>
            {locale === 'en'
              ? 'Study ancient tomes to sharply boost Magic (+10) & Charm (+6), plus discover dungeon & commerce lore.'
              : locale === 'ja'
              ? '古代魔導書を研鑽し、魔力+10・魅力+6と貴重な商談・迷宮知見を得ます。'
              : '研讀王立圖書館珍藏魔導古籍，大幅提升魔力（+10）與魅力（+6），並累積名聲與地牢見聞！'}
          </p>
          <button
            type="button"
            className="btn-gold-lg"
            data-testid="library-study-btn"
            disabled={curfewBlocked}
            onClick={onLibraryStudy}
          >
            <BookOpen size={16} />
            <span>{locale === 'en' ? 'Study Arcane Tomes (30G)' : locale === 'ja' ? '魔導典籍を研鑽（30G）' : '研讀魔導典籍（入館費 30G）'}</span>
          </button>
        </div>
      </div>
    );
  }

  // 3. ASTRAL WARP PORTAL (Grand City)
  if (kind === 'portal') {
    const warpTargets = TOWNS.filter((tw) => tw.id !== save.town && save.visitedTowns?.includes(tw.id));
    return (
      <div className="stack-list" data-testid="landmark-portal">
        <p className="panel-hint" style={{ margin: 0 }}>
          {locale === 'en'
            ? 'Pay 75G to warp instantly to any previously visited town — 0 travel days, 0 bandit risk!'
            : locale === 'ja'
            ? '75Gで訪問済みの街へ瞬間転移（日数消費0・盗賊リスク0）！'
            : '支付 75G 啟動星界傳送陣，0 天耗時、0 盜賊風險瞬間直達已造訪城鎮！'}
        </p>
        {warpTargets.length === 0 ? (
          <div className="rpg-inspector-card">
            <p className="panel-hint" style={{ margin: 0 }}>
              {locale === 'en' ? 'Visit more towns by caravan to register warp beacons!' : locale === 'ja' ? '馬車で他の街を訪れると転移先が登録されます！' : '請先透過商隊造訪其他城鎮以登錄傳送座標！'}
            </p>
          </div>
        ) : (
          warpTargets.map((tw) => (
            <div key={tw.id} className="recipe-row">
              <div>
                <strong>{t.townNames[tw.id]}</strong>
                <span>0 {locale === 'en' ? 'days · Safe Instant Warp' : locale === 'ja' ? '日・安全瞬間転移' : '天耗時・安全瞬移'}</span>
              </div>
              <button
                type="button"
                className="btn-quest-accept"
                data-testid={`portal-warp-${tw.id}`}
                onClick={() => onPortalWarp(tw.id)}
              >
                <span>
                  <Orbit size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                  75 G
                </span>
              </button>
            </div>
          ))
        )}
      </div>
    );
  }

  // 4. IMPERIAL BARRACKS (Grand City)
  if (kind === 'barracks') {
    return (
      <div className="stack-list" data-testid="landmark-barracks">
        <div className="rpg-inspector-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.4rem' }}>
            <Swords size={18} color="#fda4af" />
            <strong>{locale === 'en' ? 'Royal Garrison Drills & Bounties' : locale === 'ja' ? '王城兵舎・軍事訓練＆軍令' : '王城軍營操練與高賞金軍令'}</strong>
          </div>
          <div className="shop-top-actions">
            <button
              type="button"
              className="btn-gold-lg"
              data-testid="barracks-train-btn"
              disabled={curfewBlocked}
              onClick={onBarracksTrain}
            >
              <Swords size={15} />
              <span>{locale === 'en' ? 'Combat Drill (+ATK/DEF)' : locale === 'ja' ? '軍事操練（ATK/DEF強化）' : '軍事操練（ATK+4 / DEF+3）'}</span>
            </button>
            <button
              type="button"
              className="btn-glass-lg"
              data-testid="barracks-bounty-btn"
              disabled={curfewBlocked}
              onClick={onBarracksBounty}
            >
              <Coins size={15} />
              <span>{locale === 'en' ? 'Imperial Bounty (+210G)' : locale === 'ja' ? '討伐軍令（+210G）' : '接取討伐軍令（+210G）'}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 5. COASTAL FISHING PIER (Coastal Towns: beastkin, frost)
  if (kind === 'fishing') {
    return (
      <div className="stack-list" data-testid="landmark-fishing">
        <div className="rpg-inspector-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.4rem' }}>
            <Fish size={18} color="#38bdf8" />
            <strong>
              {locale === 'en'
                ? `Coastal Fishing Pier (Catches: ${save.fishCatchCount})`
                : locale === 'ja'
                ? `海辺の釣り場（釣果：${save.fishCatchCount}回）`
                : `海濱釣魚點（累計漁獲：${save.fishCatchCount} 次）`}
            </strong>
          </div>
          <p className="panel-hint" style={{ margin: '0 0 0.7rem' }}>
            {locale === 'en'
              ? 'Cast your line for starlight fish, deep-sea pearls, or sunken relics — sell on the spot for gold or stock fresh ingredients!'
              : locale === 'ja'
              ? '星光魚や深海真珠、沈没船の遺物を釣り上げよう！その場で換金や食材補充ができます。'
              : '揮竿垂釣隨機捕獲星光海魚、深海珍珠或沉船古物，直接現場變賣賺金幣或補充稀有食材！'}
          </p>
          <button
            type="button"
            className="btn-gold-lg"
            data-testid="fishing-cast-btn"
            disabled={curfewBlocked}
            onClick={onGoFishing}
          >
            <Fish size={16} />
            <span>{locale === 'en' ? 'Cast Fishing Line' : locale === 'ja' ? '釣り糸を垂らす' : '揮竿垂釣（消耗 1 時段）'}</span>
          </button>
        </div>
      </div>
    );
  }

  // 6. SUBURBAN FARMING MANOR (Small Towns)
  if (kind === 'manor') {
    if (!manor?.owned) {
      return (
        <div className="rpg-inspector-card" data-testid="landmark-manor-buy">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.4rem' }}>
            <Wheat size={18} color="#fde68a" />
            <strong>
              {locale === 'en' ? 'Suburban Farming Manor' : locale === 'ja' ? '郊外の農園荘園' : `買下「${t.townNames[save.town]}」鎮郊莊園`}
            </strong>
          </div>
          <p className="panel-hint" style={{ margin: '0 0 0.75rem' }}>
            {locale === 'en'
              ? 'Purchase your own estate to grow crops (Flour, Coffee, Berries, Spices). Farmhands harvest automatically every morning into your inventory!'
              : locale === 'ja'
              ? '農園を購入して作物を栽培！農夫を雇うと毎朝自動で収穫し、原材料バッグへ直接入庫します。'
              : '高價買下鎮郊莊園並配置農夫員工，每天清晨自動收成指定原物料直接入庫，從此不必天天跑市場補貨！'}
          </p>
          <button
            type="button"
            className="btn-gold-lg"
            data-testid="buy-manor-btn"
            onClick={onBuyManor}
          >
            <Wheat size={16} />
            <span>
              {locale === 'en'
                ? `Buy Manor Estate (${townDef.manorCost}G)`
                : locale === 'ja'
                ? `荘園を購入（${townDef.manorCost}G）`
                : `買下鎮郊莊園（${townDef.manorCost}G）`}
            </span>
          </button>
        </div>
      );
    }

    const dailyWage = manor.workers * MANOR_WORKER_DAILY_WAGE;
    const dailyYield = manor.workers * 2;
    return (
      <div className="stack-list" data-testid="landmark-manor-manage">
        <div className="shop-kpi-grid">
          <div className="stat-pill">
            <span>{locale === 'en' ? 'Farmhands' : locale === 'ja' ? '農夫人数' : '農夫員工'}</span>
            <strong>{manor.workers} / 6</strong>
          </div>
          <div className="stat-pill">
            <span>{locale === 'en' ? 'Daily Wages' : locale === 'ja' ? '日額人件費' : '每日薪資'}</span>
            <strong style={{ color: '#fda4af' }}>-{dailyWage} G</strong>
          </div>
          <div className="stat-pill gold">
            <span>{locale === 'en' ? 'Daily Harvest' : locale === 'ja' ? '毎朝の収穫' : '每日清晨入庫'}</span>
            <strong>
              {t.materialNames[manor.crop]} ×{dailyYield}
            </strong>
          </div>
          <div className="stat-pill">
            <span>{locale === 'en' ? 'Active Crop' : locale === 'ja' ? '栽培作物' : '目前種植'}</span>
            <strong>{t.materialNames[manor.crop]}</strong>
          </div>
        </div>

        <div className="shop-top-actions">
          <button
            type="button"
            className="btn-glass-sm"
            data-testid="manor-worker-minus"
            disabled={manor.workers <= 0}
            onClick={() => onChangeManorWorkers(-1)}
          >
            <Minus size={14} />
            <span>{locale === 'en' ? 'Reduce Staff' : locale === 'ja' ? '人員を減らす' : '減少農夫'}</span>
          </button>
          <button
            type="button"
            className="btn-quest-accept"
            data-testid="manor-worker-plus"
            disabled={manor.workers >= 6}
            onClick={() => onChangeManorWorkers(1)}
          >
            <Plus size={14} />
            <span>{locale === 'en' ? 'Hire Farmhand (26G/d)' : locale === 'ja' ? '農夫を追加 (26G/日)' : '增聘農夫 (26G/天)'}</span>
          </button>
        </div>

        <div className="rpg-shop-grid" style={{ marginTop: '0.5rem' }}>
          {MANOR_CROPS.map((crop) => (
            <button
              key={crop}
              type="button"
              data-testid={`manor-crop-${crop}`}
              className={`rpg-grid-slot${manor.crop === crop ? ' is-selected' : ''}`}
              onClick={() => onSetManorCrop(crop)}
              title={t.materialNames[crop]}
            >
              <ItemIcon id={crop} size={24} />
              {manor.crop === crop && <span className="slot-eq-tag">✓</span>}
            </button>
          ))}
        </div>
      </div>
    );
  }

  // 7. GENERAL STORE (Grid Store for Travel Supplies, Dungeon Keys & Map Scrolls)
  if (kind === 'general') {
    const generalItems: Array<{
      id: 'hp_potion' | 'potion_elixir' | 'key_dungeon' | 'country_map' | 'world_map';
      name: string;
      price: number;
      desc: string;
      owned?: boolean;
    }> = [
      {
        id: 'hp_potion',
        name: t.statPotions,
        price: 35,
        desc: locale === 'en' ? 'Restores 45% HP in dungeons.' : locale === 'ja' ? 'ダンジョンでHP45%回復。' : '地下城按 R 鍵恢復 45% HP。',
      },
      {
        id: 'potion_elixir',
        name: locale === 'en' ? 'Starlight Elixir (+2 Potions)' : locale === 'ja' ? '星露エリクサー（薬×2）' : '星露高階靈藥組（藥水×2）',
        price: 62,
        desc: locale === 'en' ? 'Bundle of 2 dungeon recovery potions + Mood +8.' : locale === 'ja' ? '回復薬2本＋機嫌+8の旅用セット。' : '一次補充 2 瓶地下城回復藥水並恢復心情 +8！',
      },
      {
        id: 'key_dungeon',
        name: locale === 'en' ? 'Dungeon Reset Key' : locale === 'ja' ? '迷宮リセット鍵' : '地牢核心再生之鑰',
        price: 110,
        desc: locale === 'en' ? 'Instantly resets all 5-day dungeon core cooldowns in this town!' : locale === 'ja' ? 'この街のダンジョン5日クールダウンを即時解除！' : '立即解除本城鎮所有地牢核心的 5 天冷卻！',
      },
      ...(townDef.sellsCountryMap
        ? [
            {
              id: 'country_map' as const,
              name: locale === 'en' ? 'Country Route Scroll' : locale === 'ja' ? '国地図の巻物' : '國家區域地圖卷軸',
              price: COUNTRY_MAP_COST,
              desc: locale === 'en' ? 'Regional caravan route chart.' : locale === 'ja' ? '国内商隊ルート図。' : '大城鎮專售：標記國內與邊境商隊路線。',
              owned: save.hasCountryMap,
            },
            {
              id: 'world_map' as const,
              name: locale === 'en' ? '4-Nation World Map Scroll' : locale === 'ja' ? '四国世界地図の巻物' : '四國世界大地圖卷軸',
              price: WORLD_MAP_COST,
              desc: locale === 'en' ? 'Unlocks the full interactive 4-nation World Map!' : locale === 'ja' ? '四国全体のインタラクティブ世界地図を解放！' : '大城鎮專售：解鎖完整四象限四國視覺大地圖！',
              owned: save.hasWorldMap,
            },
          ]
        : []),
    ];
    const active = generalItems.find((g) => g.id === selectedGeneralId) || generalItems[0];

    return (
      <div className="stack-list" data-testid="landmark-general-store">
        <div className="rpg-shop-grid">
          {generalItems.map((it) => (
            <button
              key={it.id}
              type="button"
              data-testid={`general-slot-${it.id}`}
              className={`rpg-grid-slot${active.id === it.id ? ' is-selected' : ''}${it.owned ? ' is-equipped' : ''}`}
              onClick={() => setSelectedGeneralId(it.id)}
              title={it.name}
            >
              <ItemIcon id={it.id} size={24} />
              <span className="slot-price">{it.price}G</span>
              {it.owned && <span className="slot-eq-tag">✓</span>}
            </button>
          ))}
        </div>

        <div className="rpg-inspector-card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.6rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <ItemIcon id={active.id} size={28} />
              <div>
                <strong>{active.name}</strong>
                <div className="panel-hint" style={{ margin: 0 }}>{active.desc}</div>
              </div>
            </div>
            <button
              type="button"
              className={active.owned ? 'btn-glass-sm' : 'btn-quest-accept'}
              disabled={active.owned}
              onClick={() => onBuyGeneralItem(active.id, active.price)}
            >
              <span>{active.owned ? t.equipOwned : `${t.marketBuy} (${active.price}G)`}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 8. SHADY BLACK MARKET (Contraband Grid Store + High-Price Monster Drop Fencing)
  const shadyDiscount = ((save.day * 17 + save.town.length * 13) % 30) - 18; // -18% .. +11%
  const shadyItems: Array<{
    id: 'potion_elixir' | 'key_dungeon' | 'shadow_blade' | 'world_map';
    iconId: string;
    name: string;
    price: number;
    desc: string;
    owned?: boolean;
  }> = [
    {
      id: 'potion_elixir',
      iconId: 'potion_elixir',
      name: locale === 'en' ? 'Smuggled Elixir ×3 (-2 Fame)' : locale === 'ja' ? '密輸エリクサー×3（名声-2）' : '走私高階靈藥 ×3（名聲-2）',
      price: Math.round(78 * (1 + shadyDiscount / 100)),
      desc: locale === 'en' ? 'Cheaper bulk potions via shady alleyways.' : locale === 'ja' ? '裏ルートで格安購入できる回復薬3本セット。' : '暗巷低價批發 3 瓶回復藥水，但會損失 2 點名聲。',
    },
    {
      id: 'key_dungeon',
      iconId: 'key_dungeon',
      name: locale === 'en' ? 'Skeleton Master Key (-2 Fame)' : locale === 'ja' ? '禁断の迷宮合鍵（名声-2）' : '禁忌地牢萬能鑰匙（名聲-2）',
      price: Math.round(85 * (1 + shadyDiscount / 100)),
      desc: locale === 'en' ? 'Resets all local dungeon cooldowns at a shady discount.' : locale === 'ja' ? '地元ダンジョンのクールダウンを格安で即時リセット。' : '暗市特價立刻重置本城地牢 5 天冷卻！',
    },
    {
      id: 'shadow_blade',
      iconId: 'dragon_lance',
      name: locale === 'en' ? 'Contraband Shadow Relic (-4 Fame)' : locale === 'ja' ? '禁制の暗影武具（名声-4）' : '違禁暗影秘寶（ATK+6・名聲-4）',
      price: Math.round(290 * (1 + shadyDiscount / 100)),
      desc: locale === 'en' ? 'Permanently boosts base ATK +6 & Magic +4!' : locale === 'ja' ? '基礎ATK+6・魔力+4を恒久強化！' : '永久提升基礎攻擊力 +6 與魔力 +4（暗市限定違禁強化）！',
    },
    {
      id: 'world_map',
      iconId: 'world_map',
      name: locale === 'en' ? 'Stolen World Map (-5 Fame)' : locale === 'ja' ? '盗難世界地図（名声-5）' : '暗市神秘世界地圖（名聲-5）',
      price: Math.round(520 * (1 + shadyDiscount / 100)),
      desc: locale === 'en' ? 'Discounted 4-Nation World Map from underground brokers!' : locale === 'ja' ? '裏ブローカーから割引価格で世界地図を入手！' : '比大城鎮市集便宜的世界大地圖，但須付出名聲代價！',
      owned: save.hasWorldMap,
    },
  ];
  const activeShady = shadyItems.find((s) => s.id === selectedShadyId) || shadyItems[0];

  return (
    <div className="stack-list" data-testid="landmark-blackmarket">
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: '#fda4af', fontSize: '0.84rem' }}>
        <EyeOff size={15} />
        <strong>
          {locale === 'en'
            ? `Shady Alleyway Deals (${shadyDiscount >= 0 ? `+${shadyDiscount}%` : `${shadyDiscount}%`} today)`
            : locale === 'ja'
            ? `裏路地の闇取引（本日の相場 ${shadyDiscount >= 0 ? `+${shadyDiscount}%` : `${shadyDiscount}%`}）`
            : `暗巷違禁品拍賣（今日浮動 ${shadyDiscount >= 0 ? `▲ +${shadyDiscount}%` : `▼ ${shadyDiscount}%`}）`}
        </strong>
      </div>

      <div className="rpg-shop-grid">
        {shadyItems.map((it) => (
          <button
            key={it.id}
            type="button"
            data-testid={`shady-slot-${it.id}`}
            className={`rpg-grid-slot${activeShady.id === it.id ? ' is-selected' : ''}${it.owned ? ' is-equipped' : ''}`}
            onClick={() => setSelectedShadyId(it.id)}
            title={it.name}
          >
            <ItemIcon id={it.iconId} size={24} />
            <span className="slot-price">{it.price}G</span>
            {it.owned && <span className="slot-eq-tag">✓</span>}
          </button>
        ))}
      </div>

      <div className="rpg-inspector-card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.6rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <ItemIcon id={activeShady.iconId} size={28} />
            <div>
              <strong>{activeShady.name}</strong>
              <div className="panel-hint" style={{ margin: 0 }}>{activeShady.desc}</div>
            </div>
          </div>
          <button
            type="button"
            className={activeShady.owned ? 'btn-glass-sm' : 'btn-quest-accept'}
            disabled={activeShady.owned}
            onClick={() => onBuyBlackMarketItem(activeShady.id, activeShady.price)}
          >
            <span>{activeShady.owned ? t.equipOwned : `${t.marketBuy} (${activeShady.price}G)`}</span>
          </button>
        </div>
      </div>

      <div className="sub-section">
        <strong style={{ color: '#fda4af', fontSize: '0.86rem' }}>
          {locale === 'en' ? 'Fence Monster Drops (+35% Gold, -2 Fame)' : locale === 'ja' ? '魔物ドロップ闇買取（+35%・名声-2）' : '暗市高價銷贓魔物掉落物（+35% 金幣・名聲 -2）'}
        </strong>
        <div className="recipe-list">
          {MONSTER_DROPS.map((d) => {
            const qty = save.drops[d.id] ?? 0;
            return (
              <div key={d.id} className="recipe-row">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <ItemIcon id={d.id} size={18} />
                  <div>
                    <strong>
                      {d.name[locale]} (×{qty})
                    </strong>
                    <span>+{d.blackMarketPrice} G</span>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-glass-sm"
                  disabled={qty <= 0}
                  onClick={() => onSellDrop(d.id, 'blackmarket')}
                >
                  <span>{locale === 'en' ? 'Fence 1' : locale === 'ja' ? '闇市売却' : '黑市脫手'}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
