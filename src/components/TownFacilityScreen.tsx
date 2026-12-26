import React, { useState } from 'react';
import {
  ArrowLeft,
  Briefcase,
  CheckCircle2,
  Coins,
  Map as MapIcon,
  Moon,
  RefreshCw,
  ScrollText,
  Shield,
  ShoppingBag,
  Sparkles,
  Store,
  Users,
} from 'lucide-react';
import { ClassId, DropId, Locale, MaterialId, PartyMember, SaveState, ShopType } from '../types';
import { Translations } from '../i18n';
import {
  EQUIP_ITEMS,
  EquipItemDef,
  generateGuildCandidates,
  JobDef,
  JOBS,
  MATERIAL_BASE_PRICE,
  MONSTER_DROPS,
  RECIPES,
  RecipeDef,
  TOWNS,
} from '../data/gameData';
import { SIDE_QUESTS } from '../data/quests';
import { PlayerStatCard } from './PlayerStatCard';

export type FacilityKind = 'guild' | 'jobs' | 'shop' | 'market' | 'equip';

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
  onOpenShop: (type: ShopType, shopName: string) => void;
  onToggleShopClosed: () => void;
  onExpandShopBranch: () => void;
  onJoinMerchantGuild: () => void;
  onRunShopShift: () => void;
  onHireStaff: () => void;
  onCraftRecipe: (recipe: RecipeDef) => void;
  onBuyMaterial: (mat: MaterialId, price: number) => void;
  onBuyWorldMap: () => void;
  onBuyEquip: (item: EquipItemDef) => void;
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
  onToggleShopClosed,
  onExpandShopBranch,
  onJoinMerchantGuild,
  onRunShopShift,
  onHireStaff,
  onCraftRecipe,
  onBuyMaterial,
  onBuyWorldMap,
  onBuyEquip,
}) => {
  const [candidates, setCandidates] = useState<PartyMember[]>(() => generateGuildCandidates(save.day * 37));
  const [selectedShopType, setSelectedShopType] = useState<ShopType>('cafe');
  const [shopNameInput, setShopNameInput] = useState('');

  const townDef = TOWNS.find((tw) => tw.id === save.town) || TOWNS[0];
  const staffCost = 140 + save.shop.staffCount * 90;
  const branchCost = 360 + save.shop.branches * 240;
  const dailyOpCost = save.shop.staffCount * 18 + save.shop.branches * 25;
  const estGrossProfit = Math.max(
    40,
    Math.round(115 * save.shop.branches + save.stats.charm * 1.4 + save.shop.staffCount * 42 - dailyOpCost)
  );
  const curfewBlocked = save.timeOfDay === 'night' || save.stats.fatigue >= 85;

  const titles: Record<FacilityKind, { title: string; desc: string; icon: React.ReactNode }> = {
    guild: { title: t.townGuildTitle, desc: t.townGuildDesc, icon: <Users size={20} /> },
    jobs: { title: t.townJobsPin, desc: t.townJobsDesc, icon: <Briefcase size={20} /> },
    shop: {
      title: save.shop.opened ? save.shop.name || t.shopTypeNames[save.shop.type] : t.townShopTitle,
      desc: t.townShopDesc,
      icon: <Store size={20} />,
    },
    market: { title: t.townMarketTitle, desc: t.townMarketDesc, icon: <ShoppingBag size={20} /> },
    equip: { title: t.townEquipTitle, desc: t.townEquipDesc, icon: <Shield size={20} /> },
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

          {/* 2. TOWN JOB BOARD */}
          {kind === 'jobs' && (
            <div className="facility-jobs-grid">
              {JOBS.map((job) => (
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

          {/* 3. DEEP MY SHOP + MERCHANTS GUILD */}
          {kind === 'shop' && (
            <>
              {!save.shop.opened ? (
                <div className="shop-open-flow">
                  <p className="modal-desc">
                    {t.shopOpenTitle} — {t.shopOpenCost}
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
                  <button
                    type="button"
                    className="btn-gold-lg"
                    data-testid="confirm-open-shop-btn"
                    onClick={() => onOpenShop(selectedShopType, shopNameInput.trim())}
                  >
                    <Sparkles size={16} />
                    <span>{t.shopOpenBtn}</span>
                  </button>
                </div>
              ) : (
                <div className="shop-manage-flow">
                  {/* Deep Shop KPI Dashboard */}
                  <div className="shop-kpi-grid" data-testid="shop-kpi-grid">
                    <div className="stat-pill">
                      <span>{t.shopStaffCount}</span>
                      <strong>{save.shop.staffCount}</strong>
                    </div>
                    <div className="stat-pill">
                      <span>{locale === 'en' ? 'Branches' : locale === 'ja' ? '支店数' : '分店數'}</span>
                      <strong>
                        {save.shop.branches} / {townDef.maxBranches}
                      </strong>
                    </div>
                    <div className="stat-pill">
                      <span>{locale === 'en' ? 'Daily Cost' : locale === 'ja' ? '維持コスト' : '每日成本'}</span>
                      <strong>-{dailyOpCost} G</strong>
                    </div>
                    <div className="stat-pill gold">
                      <span>{locale === 'en' ? 'Est. Profit' : locale === 'ja' ? '予想粗利' : '毛利預估'}</span>
                      <strong>+{estGrossProfit} G</strong>
                    </div>
                    <div className="stat-pill">
                      <span>{locale === 'en' ? 'Shop Fame' : locale === 'ja' ? '店舗名声' : '店鋪名聲'}</span>
                      <strong>{save.shop.fame}</strong>
                    </div>
                    <div className="stat-pill">
                      <span>{locale === 'en' ? 'Status' : locale === 'ja' ? '営業状態' : '營業狀態'}</span>
                      <strong>
                        {save.shop.closed
                          ? locale === 'en' ? 'Closed' : locale === 'ja' ? '休業中' : '暫時關店'
                          : locale === 'en' ? 'Open' : locale === 'ja' ? '営業中' : '營業中'}
                      </strong>
                    </div>
                  </div>

                  <div className="shop-top-actions">
                    <button
                      type="button"
                      className="btn-gold-lg"
                      disabled={curfewBlocked || save.shop.closed}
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
                      disabled={save.shop.branches >= townDef.maxBranches}
                      onClick={onExpandShopBranch}
                    >
                      <span>
                        {save.shop.branches >= townDef.maxBranches
                          ? locale === 'en' ? 'Max Branches Reached' : locale === 'ja' ? '支店上限達成' : '已達本城分店上限'
                          : `${locale === 'en' ? 'Expand Branch' : locale === 'ja' ? '支店拡張' : '擴張分店'} (${branchCost}G)`}
                      </span>
                    </button>
                    <button type="button" className="btn-glass-sm" onClick={onToggleShopClosed}>
                      <span>
                        {save.shop.closed
                          ? locale === 'en' ? 'Reopen Shop' : locale === 'ja' ? '営業再開' : '重新開店'
                          : locale === 'en' ? 'Close Shop' : locale === 'ja' ? '一時閉店' : '暫時關店'}
                      </span>
                    </button>
                  </div>

                  {!save.shop.joinedMerchantGuild && (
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
                          !save.shop.closed &&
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

                  {save.shop.revenueLogs.length > 0 && (
                    <div className="sub-section">
                      <strong>
                        {locale === 'en' ? 'Past Business Ledger' : locale === 'ja' ? '過去の営業記録' : '過去營業紀錄'}
                      </strong>
                      <div className="recipe-list">
                        {save.shop.revenueLogs.slice(0, 4).map((log, i) => (
                          <div key={i} className="recipe-row">
                            <span>
                              Day {log.day} · {log.note}
                            </span>
                            <strong style={{ color: '#6ee7b7' }}>+{log.profit} G</strong>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {/* 4. CENTRAL MATERIALS MARKET + WORLD MAP + BLACK MARKET */}
          {kind === 'market' && (
            <>
              <div className="worldmap-box">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.35rem' }}>
                  <MapIcon size={16} color="#e7c278" />
                  <strong>{locale === 'en' ? 'World Map' : locale === 'ja' ? '世界地図' : '世界大地圖'}</strong>
                </div>
                {save.hasWorldMap ? (
                  <p className="modal-hint" style={{ margin: 0 }}>
                    {locale === 'en'
                      ? 'Owned! View all routes at the Outskirts Caravan Gate.'
                      : locale === 'ja'
                      ? '所持済み！城門・郊外拠点で世界マップルートを確認できます。'
                      : '已擁有世界大地圖！可於「城門・出城」檢視全大陸航線地圖。'}
                  </p>
                ) : townDef.sellsWorldMap ? (
                  <button
                    type="button"
                    className="btn-quest-accept"
                    style={{ width: '100%' }}
                    data-testid="buy-world-map-btn"
                    onClick={onBuyWorldMap}
                  >
                    <span>
                      {locale === 'en'
                        ? 'Buy Grand World Map (320G)'
                        : locale === 'ja'
                        ? '世界地図を購入（320G）'
                        : '購買世界大地圖（320G・大城市限定）'}
                    </span>
                  </button>
                ) : (
                  <p className="modal-hint" style={{ margin: 0 }}>
                    {locale === 'en'
                      ? 'Not sold in small towns. Travel by Caravan to a Grand City (Dwarven / Beastkin) to buy it!'
                      : locale === 'ja'
                      ? '小さな街では未販売です。馬車で大都市（鍛冶都／商港）へ移動して購入しましょう！'
                      : '起始小鎮無販售世界大地圖，請前往城門搭乘商隊前往大城市（矮人／獸人）購買！'}
                  </p>
                )}
              </div>

              <div className="recipe-list">
                {MATERIAL_KEYS.map((mat) => {
                  const isSpecialty = townDef.specialty === mat;
                  const price = isSpecialty
                    ? Math.round(MATERIAL_BASE_PRICE[mat] * 0.78)
                    : MATERIAL_BASE_PRICE[mat];
                  return (
                    <div key={mat} className="recipe-row">
                      <div>
                        <strong>{t.materialNames[mat]}</strong>
                        <span>
                          {t.marketOwned}: {save.materials[mat]} · {price}G
                        </span>
                      </div>
                      <button
                        type="button"
                        className="btn-gold-sm"
                        onClick={() => onBuyMaterial(mat, price)}
                      >
                        <span>
                          {t.marketBuy} ({price}G)
                        </span>
                      </button>
                    </div>
                  );
                })}
              </div>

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
                        <div>
                          <strong>
                            {d.name[locale]} (×{qty})
                          </strong>
                          <span>+{d.blackMarketPrice} G</span>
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

          {/* 5. EQUIPMENT & POTIONS */}
          {kind === 'equip' && (
            <div className="recipe-list">
              {EQUIP_ITEMS.map((item) => {
                const owned = !item.isPotion && save.ownedItems.includes(item.id);
                return (
                  <div key={item.id} className="recipe-row">
                    <div>
                      <strong>{item.name[locale]}</strong>
                      <span>
                        {item.isPotion
                          ? `${t.statPotions}: ×${save.potions}`
                          : `ATK +${item.atkBonus} · DEF +${item.defBonus}`}
                      </span>
                    </div>
                    <button
                      type="button"
                      className={owned ? 'btn-glass-sm' : 'btn-gold-sm'}
                      disabled={owned}
                      onClick={() => onBuyEquip(item)}
                    >
                      <span>{owned ? t.equipOwned : `${t.equipBuy} (${item.cost}G)`}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
