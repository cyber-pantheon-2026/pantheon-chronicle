import React, { useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Church,
  Coins,
  EyeOff,
  Fish,
  Map as MapIcon,
  Moon,
  Orbit,
  Package,
  RefreshCw,
  ScrollText,
  Shield,
  ShoppingBag,
  Sparkles,
  Store,
  Swords,
  Users,
  Wheat,
} from 'lucide-react';
import { ClassId, DropId, Locale, MaterialId, PartyMember, SaveState, ShopOwnership, ShopType, TownId } from '../types';
import { Translations } from '../i18n';
import {
  COUNTRY_MAP_COST,
  createEmptyShop,
  EQUIP_ITEMS,
  EquipItemDef,
  generateGuildCandidates,
  getDailyNoticeBoard,
  getTownEquipInventory,
  JobDef,
  MATERIAL_BASE_PRICE,
  MONSTER_DROPS,
  RECIPES,
  RecipeDef,
  SHOP_RENT_DEPOSIT,
  TOWNS,
  WORLD_MAP_COST,
} from '../data/gameData';
import { SIDE_QUESTS } from '../data/quests';
import { PlayerStatCard } from './PlayerStatCard';
import { ItemIcon } from './ItemIcon';
import { LandmarkKind, TownLandmarkPanel } from './TownLandmarkPanel';

export type FacilityKind = 'guild' | 'jobs' | 'shop' | 'market' | 'equip' | LandmarkKind;

interface TownFacilityScreenProps {
  kind: FacilityKind;
  t: Translations;
  locale: Locale;
  save: SaveState;
  hopKey: number;
  onTapStandee: () => void;
  onOpenInventory: () => void;
  toast: string | null;
  onBackToMap: () => void;
  onSelectClass: (cls: Exclude<ClassId, 'unassigned'>) => void;
  onHireAlly: (ally: PartyMember) => void;
  onAcceptSideQuest: (questId: string) => void;
  onSellDrop: (dropId: DropId, channel: 'guild' | 'blackmarket') => void;
  onRunJob: (job: JobDef) => void;
  onOpenShop: (type: ShopType, shopName: string, ownership: ShopOwnership) => void;
  onBuyShopLand: () => void;
  onToggleShopClosed: () => void;
  onExpandShopBranch: () => void;
  onJoinMerchantGuild: () => void;
  onRunShopShift: () => void;
  onHireStaff: () => void;
  onCraftRecipe: (recipe: RecipeDef) => void;
  onBuyMaterial: (mat: MaterialId, price: number) => void;
  onBuyCountryMap: () => void;
  onBuyWorldMap: () => void;
  onBuyEquip: (item: EquipItemDef, dynamicPrice: number) => void;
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
}

const MATERIAL_KEYS: MaterialId[] = ['flour', 'coffee', 'berries', 'milk', 'spices'];
const CLASS_KEYS: Exclude<ClassId, 'unassigned'>[] = ['mage', 'swordsman', 'rogue'];
const SHOP_TYPES: ShopType[] = ['cafe', 'bistro', 'bakery'];

export const TownFacilityScreen: React.FC<TownFacilityScreenProps> = ({
  kind,
  t,
  locale,
  save,
  hopKey,
  onTapStandee,
  onOpenInventory,
  toast,
  onBackToMap,
  onSelectClass,
  onHireAlly,
  onAcceptSideQuest,
  onSellDrop,
  onRunJob,
  onOpenShop,
  onBuyShopLand,
  onToggleShopClosed,
  onExpandShopBranch,
  onJoinMerchantGuild,
  onRunShopShift,
  onHireStaff,
  onCraftRecipe,
  onBuyMaterial,
  onBuyCountryMap,
  onBuyWorldMap,
  onBuyEquip,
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
}) => {
  const [candidates, setCandidates] = useState<PartyMember[]>(() => generateGuildCandidates(save.day * 37));
  const [selectedShopType, setSelectedShopType] = useState<ShopType>('cafe');
  const [selectedOwnership, setSelectedOwnership] = useState<ShopOwnership>('rent');
  const [shopNameInput, setShopNameInput] = useState('');
  const [selectedMarketMat, setSelectedMarketMat] = useState<MaterialId>('flour');
  const [selectedEquipId, setSelectedEquipId] = useState<string>(EQUIP_ITEMS[0].id);

  const townDef = TOWNS.find((tw) => tw.id === save.town) || TOWNS[0];
  const localShop = save.shopsByTown?.[save.town] || createEmptyShop();
  const remoteShops = TOWNS.filter((tw) => tw.id !== save.town && save.shopsByTown?.[tw.id]?.opened);
  const dailyNoticeJobs = getDailyNoticeBoard(save.day, save.town);
  const dynamicEquips = getTownEquipInventory(save.day, save.town);

  const staffCost = 140 + localShop.staffCount * 90;
  const branchCost = 360 + localShop.branches * 240;
  const rentCost = localShop.ownership === 'owned' ? 0 : townDef.shopRentDaily * localShop.branches;
  const dailyOpCost = localShop.staffCount * 18 + rentCost;
  const estGrossProfit = Math.max(
    40,
    Math.round(115 * localShop.branches + save.stats.charm * 1.4 + localShop.staffCount * 42 - dailyOpCost)
  );
  const curfewBlocked = save.timeOfDay === 'night' || save.stats.fatigue >= 85;

  const titles: Record<FacilityKind, { title: string; desc: string; icon: React.ReactNode }> = {
    guild: { title: t.townGuildTitle, desc: t.townGuildDesc, icon: <Users size={20} /> },
    jobs: {
      title: `${t.townJobsPin} · Day ${save.day}`,
      desc:
        locale === 'en'
          ? 'Daily rotating notices tailored to this town & nation!'
          : locale === 'ja'
          ? '日付と街・国の特色に応じて毎日入れ替わる依頼掲示板！'
          : '依日期、小鎮／大城市與四國特色每日自動刷新！',
      icon: <Briefcase size={20} />,
    },
    shop: {
      title: localShop.opened ? localShop.name || t.shopTypeNames[localShop.type] : t.townShopTitle,
      desc: t.townShopDesc,
      icon: <Store size={20} />,
    },
    market: {
      title: townDef.isCoastal
        ? locale === 'en' ? 'Harbor Fish Market' : locale === 'ja' ? '海港の魚市場' : '海港漁市與市集'
        : t.townMarketTitle,
      desc: t.townMarketDesc,
      icon: townDef.isCoastal ? <Fish size={20} /> : <ShoppingBag size={20} />,
    },
    equip: {
      title: t.townEquipTitle,
      desc:
        locale === 'en'
          ? 'Dynamic daily prices & rotating local stock (85%–120%)'
          : locale === 'ja'
          ? '日替わり相場（85%〜120%）＆街ごとの在庫ローテーション'
          : '每日動態物價浮動（85%～120%）與城鎮專屬庫存輪換',
      icon: <Shield size={20} />,
    },
    cathedral: {
      title: locale === 'en' ? 'Starlight Cathedral' : locale === 'ja' ? '星輝大聖堂' : '星輝大教堂',
      desc: locale === 'en' ? 'Grand City sacred sanctuary for blessings & charity.' : locale === 'ja' ? '大都市の聖堂。祝福と寄付で名声を獲得。' : '大城市專屬地標：祈福領取當日戰鬥祝福或捐獻名聲。',
      icon: <Church size={20} />,
    },
    library: {
      title: locale === 'en' ? 'Royal Library' : locale === 'ja' ? '王立図書館' : '王立圖書館',
      desc: locale === 'en' ? 'Study arcane grimoires to raise Magic & Charm.' : locale === 'ja' ? '古代魔導書を研鑽して魔力と魅力を大幅強化。' : '大城市專屬地標：研讀魔導典籍大幅提升魔力與魅力。',
      icon: <BookOpen size={20} />,
    },
    portal: {
      title: locale === 'en' ? 'Astral Warp Gate' : locale === 'ja' ? '星界転移陣' : '星界傳送陣',
      desc: locale === 'en' ? 'Instant 0-day safe travel to visited towns.' : locale === 'ja' ? '訪問済みの街へ0日で安全瞬間転移。' : '大城市專屬地標：付費 0 天耗時瞬間傳送至已造訪城鎮。',
      icon: <Orbit size={20} />,
    },
    barracks: {
      title: locale === 'en' ? 'Imperial Barracks' : locale === 'ja' ? '王城兵舎' : '王城軍營',
      desc: locale === 'en' ? 'Garrison combat drills & high-bounty royal orders.' : locale === 'ja' ? '騎士団の軍事訓練と高報酬の討伐軍令。' : '大城市專屬地標：軍事操練提升戰力或接取討伐軍令。',
      icon: <Swords size={20} />,
    },
    fishing: {
      title: locale === 'en' ? 'Coastal Fishing Pier' : locale === 'ja' ? '海辺の釣り場' : '海濱釣魚點',
      desc: locale === 'en' ? 'Coastal town exclusive! Catch fish, pearls & relics.' : locale === 'ja' ? '海沿いの街限定！鮮魚や真珠を釣り上げよう。' : '靠海小鎮專屬地標：揮竿垂釣賺取海產與珍寶！',
      icon: <Fish size={20} />,
    },
    manor: {
      title: locale === 'en' ? 'Suburban Farming Manor' : locale === 'ja' ? '郊外農園荘園' : '鎮郊莊園農地',
      desc: locale === 'en' ? 'Own farmland & hire workers for automatic daily harvests.' : locale === 'ja' ? '農園を購入し農夫を雇って毎朝自動収穫！' : '小鎮專屬置產：買下莊園並配置農夫，每朝自動收成入庫！',
      icon: <Wheat size={20} />,
    },
    general: {
      title: locale === 'en' ? 'General Store' : locale === 'ja' ? '城鎮雑貨屋' : '城鎮雜貨店',
      desc: locale === 'en' ? 'Daily supplies, dungeon reset keys & map scrolls.' : locale === 'ja' ? '旅の補給品・迷宮リセット鍵・地図巻物を販売。' : '販售日常補給靈藥、地牢核心再生之鑰與地圖卷軸。',
      icon: <Package size={20} />,
    },
    blackmarket: {
      title: locale === 'en' ? 'Shady Black Market' : locale === 'ja' ? '裏路地の闇店' : '暗巷黑店',
      desc: locale === 'en' ? 'Contraband deals & +35% drop fencing (at Fame cost).' : locale === 'ja' ? '禁制アイテムと+35%闇買取（名声消費あり）。' : '暗巷違禁特價秘寶與高價銷贓（附帶名聲代價）。',
      icon: <EyeOff size={20} />,
    },
  };
  const header = titles[kind];

  return (
    <section className={`facility-stage time-${save.timeOfDay}`} data-testid={`facility-${kind}-screen`}>
      <div
        className="stage-backdrop-layer is-active"
        style={{ backgroundImage: `url(${townDef.bg})` }}
        aria-hidden="true"
      />
      <div className="time-tint-overlay" aria-hidden="true" />
      <div className="stage-vignette" aria-hidden="true" />

      {/* Top-Left Back to Town Map */}
      <div className="scene-top-bar">
        <button
          type="button"
          className="btn-glass-top"
          data-testid="back-to-town-map-btn"
          onClick={onBackToMap}
        >
          <ArrowLeft size={16} />
          <span>{t.townBackMap}</span>
        </button>

        <div className="glass-pill town-status-pill">
          <strong className="eyebrow-gold">{t.townNames[save.town]}</strong>
          <span>
            {townDef.scale === 'city'
              ? locale === 'en' ? 'Grand City' : locale === 'ja' ? '大都市' : '大城市'
              : locale === 'en' ? 'Small Town' : locale === 'ja' ? '小規模タウン' : '小鎮'}
          </span>
        </div>
      </div>

      {/* 3-Column Layout: Left Player Stat Card + Center Hero Standee + Right Compact Facility Panel */}
      <div className="facility-three-col">
        <PlayerStatCard t={t} locale={locale} save={save} onOpenInventory={onOpenInventory} />

        <div className="facility-center-standee-col">
          <button
            type="button"
            className="standee-tap-btn vn-standee-btn"
            onClick={onTapStandee}
            aria-label={t.apostleNames[save.apostle]}
            data-testid="facility-standee-btn"
          >
            <img
              key={hopKey}
              src={`./assets/standees/${save.apostle}.webp`}
              alt={t.apostleNames[save.apostle]}
              className={`facility-center-standee breathing-standee${hopKey > 0 ? ' standee-hop' : ''}`}
            />
          </button>
        </div>

        <div className="glass-panel facility-main-panel">
          <div className="facility-panel-head">
            <span className="fac-icon">{header.icon}</span>
            <div>
              <h1 className="modal-title">{header.title}</h1>
              <p className="modal-desc" style={{ margin: '0.2rem 0 0' }}>
                {header.desc}
              </p>
            </div>
          </div>

          {curfewBlocked && (kind === 'jobs' || kind === 'shop') && (
            <div className="curfew-banner" style={{ marginBottom: '0.75rem' }}>
              <Moon size={15} />
              <span>
                {locale === 'en'
                  ? 'Nightfall or exhaustion — return Home or stay at an Inn to sleep first!'
                  : locale === 'ja'
                  ? '夜間・疲労限界のため営業不可。自宅または宿屋で就寝してください！'
                  : '夜深或疲勞過高，目前無法營業／打工，請先回自宅或旅館睡覺！'}
              </span>
            </div>
          )}

          {toast && <div className="toast-inline" style={{ marginBottom: '0.75rem' }}>{toast}</div>}

          {/* 1. ADVENTURERS' GUILD */}
          {kind === 'guild' && (
            <>
              <div className="sub-section">
                <div className="sub-head">
                  <strong>{t.guildClassTitle}</strong>
                  <span className="hint-badge">{t.guildSwitchFree}</span>
                </div>
                <div className="class-grid">
                  {CLASS_KEYS.map((cls) => (
                    <button
                      key={cls}
                      type="button"
                      data-testid={`select-class-${cls}`}
                      className={`class-card${save.classId === cls ? ' active' : ''}`}
                      onClick={() => onSelectClass(cls)}
                    >
                      <strong>{t.classNames[cls]}</strong>
                      <span>{save.classId === cls ? t.guildCurrentClass : t.guildSelectClass}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="sub-section">
                <div className="sub-head">
                  <strong style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                    <ScrollText size={15} />
                    {t.guildSideQuestsTitle}
                  </strong>
                </div>
                <div className="recipe-list">
                  {SIDE_QUESTS.map((sq) => {
                    const claimed = save.claimedSideQuests.includes(sq.id);
                    const accepted = save.acceptedSideQuests.includes(sq.id);
                    return (
                      <div key={sq.id} className="recipe-row">
                        <div>
                          <strong>{sq.title[locale]}</strong>
                          <span>
                            {sq.objective[locale]} · +{sq.rewards.gold ?? 0}G
                          </span>
                        </div>
                        <button
                          type="button"
                          className={accepted || claimed ? 'btn-glass-sm' : 'btn-quest-accept'}
                          disabled={accepted || claimed}
                          data-testid={`accept-side-${sq.id}`}
                          onClick={() => onAcceptSideQuest(sq.id)}
                        >
                          {claimed ? (
                            <>
                              <CheckCircle2 size={13} />
                              <span>{t.guildQuestClaimed}</span>
                            </>
                          ) : accepted ? (
                            <span>{t.guildQuestAccepted}</span>
                          ) : (
                            <span>{t.guildAcceptQuest}</span>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Guild Monster Drop Buyback */}
              <div className="sub-section">
                <div className="sub-head">
                  <strong style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                    <Coins size={15} />
                    {locale === 'en' ? 'Guild Drop Buyback' : locale === 'ja' ? 'ギルド魔物素材買取' : '公會魔物掉落物收購'}
                  </strong>
                </div>
                <div className="recipe-list">
                  {MONSTER_DROPS.map((d) => {
                    const qty = save.drops[d.id] ?? 0;
                    return (
                      <div key={d.id} className="recipe-row">
                        <div>
                          <strong>
                            {d.name[locale]} (×{qty})
                          </strong>
                          <span>+{d.guildPrice} G / ea</span>
                        </div>
                        <button
                          type="button"
                          className="btn-gold-sm"
                          disabled={qty <= 0}
                          onClick={() => onSellDrop(d.id, 'guild')}
                        >
                          <span>{locale === 'en' ? 'Sell 1' : locale === 'ja' ? '1個売却' : '販售 1 個'}</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="sub-section">
                <div className="sub-head">
                  <strong>{t.guildRecruitTitle}</strong>
                  <button
                    type="button"
                    className="btn-glass-sm"
                    onClick={() => setCandidates(generateGuildCandidates(Date.now()))}
                  >
                    <RefreshCw size={13} />
                    <span>{t.guildReroll}</span>
                  </button>
                </div>
                <div className="ally-grid">
                  {candidates.map((cand) => {
                    const full = save.party.length >= 2;
                    return (
                      <div key={cand.id} className="ally-card">
                        <div className="ally-top">
                          <span className={`rarity-pill r-${cand.rarity}`}>{cand.rarity}</span>
                          <strong>{cand.name}</strong>
                        </div>
                        <span className="ally-meta">
                          {t.classNames[cand.classId]} · ATK {cand.atk}
                        </span>
                        <button
                          type="button"
                          className="btn-gold-sm"
                          disabled={full}
                          data-testid={`hire-ally-${cand.classId}`}
                          onClick={() => {
                            onHireAlly(cand);
                            setCandidates((prev) => prev.filter((c) => c.id !== cand.id));
                          }}
                        >
                          <span>{full ? t.guildPartyFull : `${t.guildHire} (${cand.hireCost}G)`}</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {/* 2. DAILY ROTATING TOWN NOTICE BOARD */}
          {kind === 'jobs' && (
            <div className="facility-jobs-grid" data-testid="daily-notice-board">
              {dailyNoticeJobs.map((job) => (
                <button
                  key={job.id}
                  type="button"
                  className="facility-job-card"
                  disabled={curfewBlocked}
                  data-testid={`job-${job.id}`}
                  onClick={() => onRunJob(job)}
                >
                  <div className="facility-job-top">
                    <strong>{job.name[locale]}</strong>
                    <span className="job-gold-tag">+{job.gold} G</span>
                  </div>
                  <p>{job.lines[locale][0]}</p>
                  <div className="facility-job-meta">
                    <span>
                      +{job.statGain} {job.statKey.toUpperCase()}
                    </span>
                    <span>
                      {t.statFatigue} +{job.fatigue}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* 3. LOCALIZED MY SHOP (RENT vs BUY LAND) + REMOTE REPORTS */}
          {kind === 'shop' && (
            <>
              {!localShop.opened ? (
                <div className="shop-open-flow">
                  <p className="modal-desc">
                    {locale === 'en'
                      ? `Open a local shop in ${t.townNames[save.town]} — choose Rent (low upfront + daily rent) or Buy Land (high price, 0 rent forever)!`
                      : locale === 'ja'
                      ? `${t.townNames[save.town]} に地元店舗を開業！賃貸（初期安＋日額家賃）か土地買取（高額・家賃0）を選択。`
                      : `在「${t.townNames[save.town]}」開設本地店鋪（限人在本城時親自經營）— 選擇租賃店面或買斷土地！`}
                  </p>
                  <input
                    type="text"
                    className="shop-name-input"
                    value={shopNameInput}
                    maxLength={20}
                    placeholder={
                      locale === 'en' ? 'Custom Shop Name (optional)…' : locale === 'ja' ? '店舗名（任意）…' : '自訂店鋪名稱（選填）…'
                    }
                    onChange={(e) => setShopNameInput(e.target.value)}
                  />
                  <div className="class-grid">
                    {SHOP_TYPES.map((st) => (
                      <button
                        key={st}
                        type="button"
                        className={`class-card${selectedShopType === st ? ' active' : ''}`}
                        onClick={() => setSelectedShopType(st)}
                      >
                        <strong>{t.shopTypeNames[st]}</strong>
                      </button>
                    ))}
                  </div>

                  {/* Rent vs Own Land Toggle */}
                  <div className="shop-top-actions" style={{ marginTop: '0.55rem', marginBottom: '0.65rem' }}>
                    <button
                      type="button"
                      data-testid="shop-mode-rent"
                      className={`class-card${selectedOwnership === 'rent' ? ' active' : ''}`}
                      onClick={() => setSelectedOwnership('rent')}
                    >
                      <strong>{locale === 'en' ? 'Rent Storefront' : locale === 'ja' ? '店舗を賃貸' : '租賃店面'}</strong>
                      <span style={{ fontSize: '0.74rem', color: 'var(--text-2)' }}>
                        {SHOP_RENT_DEPOSIT}G · -{townDef.shopRentDaily}G/{locale === 'en' ? 'day' : '天'}
                      </span>
                    </button>
                    <button
                      type="button"
                      data-testid="shop-mode-own"
                      className={`class-card${selectedOwnership === 'owned' ? ' active' : ''}`}
                      onClick={() => setSelectedOwnership('owned')}
                    >
                      <strong>{locale === 'en' ? 'Buy Land Deed' : locale === 'ja' ? '土地ごと購入' : '買斷店面土地'}</strong>
                      <span style={{ fontSize: '0.74rem', color: '#fde68a' }}>
                        {townDef.shopLandCost}G · {locale === 'en' ? '0 Rent Forever' : locale === 'ja' ? '家賃ずっと0G' : '永遠免每日店租'}
                      </span>
                    </button>
                  </div>

                  <button
                    type="button"
                    className="btn-gold-lg"
                    data-testid="confirm-open-shop-btn"
                    onClick={() => onOpenShop(selectedShopType, shopNameInput.trim(), selectedOwnership)}
                  >
                    <Sparkles size={16} />
                    <span>
                      {selectedOwnership === 'owned'
                        ? `${locale === 'en' ? 'Buy Land & Open' : locale === 'ja' ? '土地購入して開業' : '買斷土地並開業'} (${townDef.shopLandCost}G)`
                        : `${t.shopOpenBtn} (${SHOP_RENT_DEPOSIT}G)`}
                    </span>
                  </button>
                </div>
              ) : (
                <div className="shop-manage-flow">
                  <div className="shop-kpi-grid" data-testid="shop-kpi-grid">
                    <div className="stat-pill">
                      <span>{t.shopStaffCount}</span>
                      <strong>{localShop.staffCount}</strong>
                    </div>
                    <div className="stat-pill">
                      <span>{locale === 'en' ? 'Branches' : locale === 'ja' ? '支店数' : '分店數'}</span>
                      <strong>
                        {localShop.branches} / {townDef.maxBranches}
                      </strong>
                    </div>
                    <div className="stat-pill">
                      <span>{locale === 'en' ? 'Ownership' : locale === 'ja' ? '所有形態' : '產權模式'}</span>
                      <strong>
                        {localShop.ownership === 'owned'
                          ? locale === 'en' ? 'Owned Land' : locale === 'ja' ? '土地所有' : '自有土地 (免租)'
                          : locale === 'en' ? `Rent -${rentCost}G` : locale === 'ja' ? `賃貸 -${rentCost}G` : `租賃 (-${rentCost}G)`}
                      </strong>
                    </div>
                    <div className="stat-pill gold">
                      <span>{locale === 'en' ? 'Est. Profit' : locale === 'ja' ? '予想粗利' : '毛利預估'}</span>
                      <strong>+{estGrossProfit} G</strong>
                    </div>
                    <div className="stat-pill">
                      <span>{locale === 'en' ? 'Shop Fame' : locale === 'ja' ? '店舗名声' : '店鋪名聲'}</span>
                      <strong>{localShop.fame}</strong>
                    </div>
                    <div className="stat-pill">
                      <span>{locale === 'en' ? 'Status' : locale === 'ja' ? '営業状態' : '營業狀態'}</span>
                      <strong>
                        {localShop.closed
                          ? locale === 'en' ? 'Closed' : locale === 'ja' ? '休業中' : '暫時關店'
                          : locale === 'en' ? 'Open' : locale === 'ja' ? '営業中' : '營業中'}
                      </strong>
                    </div>
                  </div>

                  <div className="shop-top-actions">
                    <button
                      type="button"
                      className="btn-gold-lg"
                      disabled={curfewBlocked || localShop.closed}
                      data-testid="run-shop-shift-btn"
                      onClick={onRunShopShift}
                    >
                      <Store size={16} />
                      <span>{t.shopRunShift}</span>
                    </button>
                    <button type="button" className="btn-glass-lg" onClick={onHireStaff}>
                      <Users size={15} />
                      <span>
                        {t.shopHireStaff} ({staffCost}G)
                      </span>
                    </button>
                  </div>

                  <div className="shop-top-actions" style={{ marginTop: '0.5rem' }}>
                    <button
                      type="button"
                      className="btn-glass-sm"
                      disabled={localShop.branches >= townDef.maxBranches}
                      onClick={onExpandShopBranch}
                    >
                      <span>
                        {localShop.branches >= townDef.maxBranches
                          ? locale === 'en' ? 'Max Branches Reached' : locale === 'ja' ? '支店上限達成' : '已達本城分店上限'
                          : `${locale === 'en' ? 'Expand Branch' : locale === 'ja' ? '支店拡張' : '擴張分店'} (${branchCost}G)`}
                      </span>
                    </button>
                    <button type="button" className="btn-glass-sm" onClick={onToggleShopClosed}>
                      <span>
                        {localShop.closed
                          ? locale === 'en' ? 'Reopen Shop' : locale === 'ja' ? '営業再開' : '重新開店'
                          : locale === 'en' ? 'Close Shop' : locale === 'ja' ? '一時閉店' : '暫時關店'}
                      </span>
                    </button>
                  </div>

                  {localShop.ownership === 'rent' && (
                    <button
                      type="button"
                      className="btn-glass-sm"
                      style={{ width: '100%', marginTop: '0.45rem' }}
                      data-testid="buy-shop-land-btn"
                      onClick={onBuyShopLand}
                    >
                      <span>
                        {locale === 'en'
                          ? `Buy Out Storefront Land (${townDef.shopLandCost}G · 0 Daily Rent!)`
                          : locale === 'ja'
                          ? `店舗土地を買取（${townDef.shopLandCost}G・日額家賃0に！）`
                          : `買斷本城店面土地權（${townDef.shopLandCost}G・永遠免每日店租！）`}
                      </span>
                    </button>
                  )}

                  {!localShop.joinedMerchantGuild && (
                    <button
                      type="button"
                      className="btn-quest-accept"
                      style={{ width: '100%', marginTop: '0.55rem' }}
                      data-testid="join-merchant-guild-btn"
                      onClick={onJoinMerchantGuild}
                    >
                      <span>
                        {locale === 'en'
                          ? 'Join Merchants Guild (120G · +15% Revenue)'
                          : locale === 'ja'
                          ? '商業ギルド加盟（120G・売上+15%）'
                          : '加入商業公會（120G・營收 +15% 並解鎖商會委託）'}
                      </span>
                    </button>
                  )}

                  <div className="sub-section">
                    <strong>{t.shopRecipesTitle}</strong>
                    <div className="recipe-list">
                      {RECIPES.map((rec) => {
                        const canCraft =
                          !curfewBlocked &&
                          !localShop.closed &&
                          Object.entries(rec.ingredients).every(
                            ([k, qty]) => (save.materials[k as MaterialId] || 0) >= (qty || 0)
                          );
                        return (
                          <div key={rec.id} className="recipe-row">
                            <div>
                              <strong>{rec.name[locale]}</strong>
                              <span>
                                {Object.entries(rec.ingredients)
                                  .map(([k, q]) => `${t.materialNames[k as MaterialId]}×${q}`)
                                  .join(' + ')}
                                {' · '}+{rec.sellGold}G
                              </span>
                            </div>
                            <button
                              type="button"
                              className="btn-gold-sm"
                              disabled={!canCraft}
                              onClick={() => onCraftRecipe(rec)}
                            >
                              <span>{t.shopCraftBtn}</span>
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* Remote Town Branch Passive Reports (Read-Only when away!) */}
              {remoteShops.length > 0 && (
                <div className="sub-section">
                  <strong style={{ color: '#c4b5fd', fontSize: '0.86rem' }}>
                    {locale === 'en'
                      ? 'Remote Town Shops (View-Only While Away)'
                      : locale === 'ja'
                      ? '他都市の支店レポート（遠隔は閲覧のみ）'
                      : '外地城鎮分店遠端營業報告（須親赴該城才可站櫃檯）'}
                  </strong>
                  <div className="recipe-list">
                    {remoteShops.map((tw) => {
                      const rs = save.shopsByTown[tw.id]!;
                      return (
                        <div key={tw.id} className="recipe-row">
                          <div>
                            <strong>
                              {t.townNames[tw.id]} · {rs.name || t.shopTypeNames[rs.type]}
                            </strong>
                            <span>
                              {rs.ownership === 'owned' ? '自有土地' : `租賃 -${tw.shopRentDaily}G/天`} · 雇員 {rs.staffCount} ·{' '}
                              {rs.closed ? '休業中' : '自動營運中'}
                            </span>
                          </div>
                          <span className="pill-badge">遠端</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}

          {/* 4. GRID MATERIALS MARKET + COUNTRY/WORLD MAPS + BLACK MARKET */}
          {kind === 'market' && (
            <>
              <div className="worldmap-box">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.4rem' }}>
                  <MapIcon size={16} color="#e7c278" />
                  <strong>{locale === 'en' ? 'Cartography & Maps' : locale === 'ja' ? '地図ショップ' : '國家地圖與世界大地圖'}</strong>
                </div>
                {townDef.sellsWorldMap ? (
                  <div className="stack-list">
                    <button
                      type="button"
                      className={save.hasCountryMap ? 'btn-glass-sm' : 'btn-quest-accept'}
                      style={{ width: '100%' }}
                      disabled={save.hasCountryMap}
                      data-testid="buy-country-map-btn"
                      onClick={onBuyCountryMap}
                    >
                      <span>
                        {save.hasCountryMap
                          ? locale === 'en' ? 'Country Map Owned' : locale === 'ja' ? '国地図 所持済み' : '已持有國家地圖'
                          : locale === 'en'
                          ? `Buy Country Map (${COUNTRY_MAP_COST}G)`
                          : locale === 'ja'
                          ? `国地図を購入（${COUNTRY_MAP_COST}G）`
                          : `購買國家區域地圖（${COUNTRY_MAP_COST}G）`}
                      </span>
                    </button>
                    <button
                      type="button"
                      className={save.hasWorldMap ? 'btn-glass-sm' : 'btn-quest-accept'}
                      style={{ width: '100%' }}
                      disabled={save.hasWorldMap}
                      data-testid="buy-world-map-btn"
                      onClick={onBuyWorldMap}
                    >
                      <span>
                        {save.hasWorldMap
                          ? locale === 'en' ? '4-Nation World Map Owned' : locale === 'ja' ? '世界地図 所持済み' : '已持有四國世界大地圖'
                          : locale === 'en'
                          ? `Buy 4-Nation World Map (${WORLD_MAP_COST}G)`
                          : locale === 'ja'
                          ? `四国世界地図を購入（${WORLD_MAP_COST}G）`
                          : `購買四國世界大地圖（${WORLD_MAP_COST}G・大城鎮限定）`}
                      </span>
                    </button>
                  </div>
                ) : (
                  <p className="modal-hint" style={{ margin: 0 }}>
                    {locale === 'en'
                      ? 'Not sold in small towns. Travel to Pantheon Grand Capital (SE) to buy Country & World Maps!'
                      : locale === 'ja'
                      ? '小規模タウンでは未販売。南東の大都市「万神殿の輝耀王都」で購入できます！'
                      : '小鎮無販售地圖，請搭乘跨境商隊前往東南大城鎮「萬神殿輝耀王都」購買！'}
                  </p>
                )}
              </div>

              {/* RPG Grid Store for Materials */}
              <div className="rpg-shop-grid" data-testid="market-grid-store">
                {MATERIAL_KEYS.map((mat) => {
                  const isSpecialty = townDef.specialty === mat;
                  const price = isSpecialty
                    ? Math.round(MATERIAL_BASE_PRICE[mat] * 0.78)
                    : MATERIAL_BASE_PRICE[mat];
                  const active = selectedMarketMat === mat;
                  return (
                    <button
                      key={mat}
                      type="button"
                      data-testid={`market-slot-${mat}`}
                      className={`rpg-grid-slot${active ? ' is-selected' : ''}`}
                      onClick={() => setSelectedMarketMat(mat)}
                      title={t.materialNames[mat]}
                    >
                      <ItemIcon id={mat} size={24} />
                      <span className="slot-price">{price}G</span>
                      <span className="slot-qty">×{save.materials[mat]}</span>
                    </button>
                  );
                })}
              </div>

              {(() => {
                const mat = selectedMarketMat;
                const isSpecialty = townDef.specialty === mat;
                const price = isSpecialty
                  ? Math.round(MATERIAL_BASE_PRICE[mat] * 0.78)
                  : MATERIAL_BASE_PRICE[mat];
                return (
                  <div className="rpg-inspector-card" style={{ marginTop: '0.6rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.6rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                        <ItemIcon id={mat} size={24} />
                        <div>
                          <strong>{t.materialNames[mat]}</strong>
                          <div className="panel-hint" style={{ margin: 0 }}>
                            {t.marketOwned}: ×{save.materials[mat]}
                            {isSpecialty ? ' · 特產折扣' : ''}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn-quest-accept"
                        onClick={() => onBuyMaterial(mat, price)}
                      >
                        <span>
                          {t.marketBuy} ({price}G)
                        </span>
                      </button>
                    </div>
                  </div>
                );
              })()}

              {/* Black Market Drop Selling */}
              <div className="sub-section">
                <strong style={{ color: '#fda4af', fontSize: '0.88rem' }}>
                  {locale === 'en'
                    ? 'Black Market Fence (+35% Gold, -2 Fame)'
                    : locale === 'ja'
                    ? '裏マーケット高価買取（+35%・名声-2）'
                    : '黑市暗巷高價收購（+35% 金幣・名聲 -2）'}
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
            </>
          )}

          {/* 5. DYNAMIC RPG GRID EQUIPMENT & POTIONS STORE */}
          {kind === 'equip' && (
            <>
              <div className="rpg-shop-grid" data-testid="equip-grid-store">
                {dynamicEquips.map(({ item, price, deltaPct }) => {
                  const owned = !item.isPotion && save.ownedItems.includes(item.id);
                  const active = selectedEquipId === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-testid={`equip-slot-${item.id}`}
                      className={`rpg-grid-slot${active ? ' is-selected' : ''}${owned ? ' is-equipped' : ''}`}
                      onClick={() => setSelectedEquipId(item.id)}
                      title={item.name[locale]}
                    >
                      <ItemIcon id={item.id} size={24} />
                      <span className="slot-price">{price}G</span>
                      <span
                        className="slot-qty"
                        style={{
                          color: deltaPct < 0 ? '#6ee7b7' : deltaPct > 0 ? '#fda4af' : '#e2e8f0',
                        }}
                      >
                        {deltaPct < 0 ? `▼${deltaPct}%` : deltaPct > 0 ? `▲+${deltaPct}%` : '0%'}
                      </span>
                      {owned && <span className="slot-eq-tag">✓</span>}
                    </button>
                  );
                })}
              </div>

              {(() => {
                const entry = dynamicEquips.find((e) => e.item.id === selectedEquipId) || dynamicEquips[0];
                const { item, price, deltaPct } = entry;
                const owned = !item.isPotion && save.ownedItems.includes(item.id);
                return (
                  <div className="rpg-inspector-card" style={{ marginTop: '0.7rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.6rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                        <ItemIcon id={item.id} size={28} />
                        <div>
                          <strong>{item.name[locale]}</strong>
                          <div className="panel-hint" style={{ margin: 0 }}>
                            {item.isPotion
                              ? `${t.statPotions}: ×${save.potions}`
                              : `ATK +${item.atkBonus} · DEF +${item.defBonus}`}
                            {' · '}
                            <span style={{ color: deltaPct < 0 ? '#6ee7b7' : deltaPct > 0 ? '#fda4af' : '#e2e8f0' }}>
                              {deltaPct < 0 ? `▼ ${deltaPct}%` : deltaPct > 0 ? `▲ +${deltaPct}%` : '±0%'}
                            </span>
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        className={owned ? 'btn-glass-sm' : 'btn-quest-accept'}
                        disabled={owned}
                        onClick={() => onBuyEquip(item, price)}
                      >
                        <span>{owned ? t.equipOwned : `${t.equipBuy} (${price}G)`}</span>
                      </button>
                    </div>
                  </div>
                );
              })()}
            </>
          )}

          {/* 6. v4 LANDMARKS (Cathedral, Library, Portal, Barracks, Fishing, Manor, General Store, Black Market) */}
          {(kind === 'cathedral' ||
            kind === 'library' ||
            kind === 'portal' ||
            kind === 'barracks' ||
            kind === 'fishing' ||
            kind === 'manor' ||
            kind === 'general' ||
            kind === 'blackmarket') && (
            <TownLandmarkPanel
              kind={kind}
              t={t}
              locale={locale}
              save={save}
              curfewBlocked={curfewBlocked}
              onCathedralPray={onCathedralPray}
              onCathedralDonate={onCathedralDonate}
              onLibraryStudy={onLibraryStudy}
              onPortalWarp={onPortalWarp}
              onBarracksTrain={onBarracksTrain}
              onBarracksBounty={onBarracksBounty}
              onGoFishing={onGoFishing}
              onBuyManor={onBuyManor}
              onSetManorCrop={onSetManorCrop}
              onChangeManorWorkers={onChangeManorWorkers}
              onBuyGeneralItem={onBuyGeneralItem}
              onBuyBlackMarketItem={onBuyBlackMarketItem}
              onSellDrop={onSellDrop}
            />
          )}
        </div>
      </div>
    </section>
  );
};
