import React, { useMemo, useState } from 'react';
import {
  Award,
  Building2,
  Coins,
  Crown,
  GraduationCap,
  Handshake,
  Landmark,
  Lock,
  ShoppingBag,
  Sparkles,
  Truck,
  X,
} from 'lucide-react';
import type {
  AlchemyIngredientId,
  BrewedPotion,
  Locale,
  MaterialId,
  SaveState,
} from '../types';
import {
  ACTION_TIME_COSTS,
  canAffordTime,
  FAME_MILESTONE_EVENTS,
  findMatchingPotionIndex,
  formatClock,
  formatDurationHours,
  generateDailyMerchants,
  getNextPromotion,
  getPotionTierLabel,
  meetsRankRequirement,
  POTION_NODE_MAP,
  TRADE_ROUTES,
  type DailyMerchant,
  type MerchantStockItem,
  type TradeRouteDef,
} from '../engine/chronicleV2';
import {
  ACADEMY_COURSES,
  ALCHEMIST_GUILD_FEE,
  computeShippingQuote,
  getEffectiveLoanRate,
  LOAN_OFFERS,
  MERCHANTS_GUILD_FEE,
  resolveWorldPhase,
  SALES_UNLOCK_TREE,
  type AcademyCourseDef,
  type LoanOfferDef,
  type SalesTreeNodeDef,
} from '../engine/macroWorldV2';

export type V2HubTab = 'merchants' | 'guild' | 'caravan' | 'bank' | 'academy';

interface ChronicleV2HubModalProps {
  locale: Locale;
  save: SaveState;
  initialTab?: V2HubTab;
  onClose: () => void;
  onOpenAlchemy: () => void;
  onStartHaggle: (req: {
    mode: 'buy' | 'sell';
    merchantId: string;
    merchantName: string;
    itemLabel: string;
    basePrice: number;
    onSuccess: (finalPrice: number) => void;
  }) => void;
  onBuyMerchantItem: (merchant: DailyMerchant, item: MerchantStockItem, finalPrice: number) => void;
  onSellPotion: (potion: BrewedPotion, merchantName: string, finalPrice: number) => void;
  onRegisterAdventurer: () => void;
  onTakeRankExam: () => void;
  onJoinGuild: (guild: 'alchemist' | 'merchants') => void;
  onCompleteNobleContract: (eventId: string) => void;
  onRunCaravan: (route: TradeRouteDef) => void;
  onOrderSupply: (source: 'local' | 'manor' | 'caravan', itemKind: 'material' | 'alchemy', itemId: string, qty: number, unitCost: number) => void;
  onUpgradeWagon: () => void;
  onUnlockSalesNode: (node: SalesTreeNodeDef) => void;
  onBankDeposit: (amount: number) => void;
  onBankWithdraw: (amount: number) => void;
  onTakeLoan: (offer: LoanOfferDef) => void;
  onRepayLoan: (loanId: string) => void;
  onUpgradeEstate: (kind: 'herb' | 'orchard') => void;
  onTakeAcademyCourse: (course: AcademyCourseDef) => void;
}

export const ChronicleV2HubModal: React.FC<ChronicleV2HubModalProps> = ({
  locale,
  save,
  initialTab = 'merchants',
  onClose,
  onOpenAlchemy,
  onStartHaggle,
  onBuyMerchantItem,
  onSellPotion,
  onRegisterAdventurer,
  onTakeRankExam,
  onJoinGuild,
  onCompleteNobleContract,
  onRunCaravan,
  onOrderSupply,
  onUpgradeWagon,
  onUnlockSalesNode,
  onBankDeposit,
  onBankWithdraw,
  onTakeLoan,
  onRepayLoan,
  onUpgradeEstate,
  onTakeAcademyCourse,
}) => {
  const [tab, setTab] = useState<V2HubTab>(initialTab);
  const worldPhase = useMemo(
    () => resolveWorldPhase(save.day, save.mainQuestIndex, save.worldPhaseOverride),
    [save.day, save.mainQuestIndex, save.worldPhaseOverride]
  );
  const dailyMerchants = useMemo(
    () => generateDailyMerchants(save.day, save.town),
    [save.day, save.town]
  );
  const nextPromo = getNextPromotion(save.adventurerRank);
  const isGrandCity = save.town === 'imperial';

  const tabs: Array<{ id: V2HubTab; icon: React.ReactNode; label: string }> = [
    { id: 'merchants', icon: <ShoppingBag size={15} />, label: locale === 'en' ? 'Daily Market' : locale === 'ja' ? '日替わり商店街' : '每日商店街' },
    { id: 'guild', icon: <Award size={15} />, label: locale === 'en' ? 'Rank & Nobles' : locale === 'ja' ? 'ギルド・貴族' : '冒險者與貴族' },
    { id: 'caravan', icon: <Truck size={15} />, label: locale === 'en' ? 'Caravan & Tree' : locale === 'ja' ? '交易・物流' : '跑商與供應鏈' },
    { id: 'bank', icon: <Landmark size={15} />, label: locale === 'en' ? 'Bank & Estate' : locale === 'ja' ? '銀行・荘園' : '銀行與莊園' },
    { id: 'academy', icon: <GraduationCap size={15} />, label: locale === 'en' ? 'Magic Academy' : locale === 'ja' ? '魔法学院' : '王都魔法學院' },
  ];

  const herbCost = 280 + save.manorHerbGardenLevel * 260;
  const orchardCost = 240 + save.manorOrchardLevel * 220;
  const wagonCost = 320 * save.logisticsWagonLevel;

  return (
    <div className="modal-backdrop" data-testid="v2-hub-modal">
      <div
        className="glass-panel v2-hub-shell"
        style={{
          maxWidth: 980,
          width: '95vw',
          height: '86vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Top Header + World Economy Gazette Strip */}
        <div className="modal-header-row" style={{ paddingBottom: '0.6rem', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.15rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Sparkles size={18} color="#FACC15" />
              <span>
                {locale === 'en'
                  ? 'Pantheon Grand Ledger & Commerce Hub'
                  : locale === 'ja'
                  ? '万神殿・商業・ギルド統合ハブ'
                  : '星界萬神殿・商道・公會與宏觀中樞'}
              </span>
            </h2>
            <div className="v2-gazette-pill" style={{ borderColor: worldPhase.accent }}>
              <span>{worldPhase.icon} <b>{worldPhase.name[locale]}</b></span>
              <span>· {worldPhase.headline[locale]}</span>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span className="v2-clock-chip">⏰ {formatClock(save.currentMinute)}</span>
            <span className="v2-clock-chip" style={{ color: '#FDE047' }}>💰 {save.stats.gold} G</span>
            <button type="button" className="btn-glass-sm" onClick={onOpenAlchemy}>
              ⚗️ {locale === 'en' ? 'Alchemy Map' : '鍊金地圖'}
            </button>
            <button type="button" className="btn-icon-sm" onClick={onClose} aria-label="Close">
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Fixed Tab Strip */}
        <div className="v2-tab-strip">
          {tabs.map((tb) => (
            <button
              key={tb.id}
              type="button"
              data-testid={`v2-tab-${tb.id}`}
              className={`v2-tab-btn${tab === tb.id ? ' is-active' : ''}`}
              onClick={() => setTab(tb.id)}
            >
              {tb.icon}
              <span>{tb.label}</span>
            </button>
          ))}
        </div>

        {/* Scrollable Fixed-Height Body */}
        <div className="v2-hub-body">
          {/* ── TAB 1: DAILY RANDOM MERCHANTS (2-4/DAY) + FLUCTUATING PRICES + HAGGLING ── */}
          {tab === 'merchants' && (
            <div className="v2-section-stack">
              <div className="v2-info-banner">
                <span>
                  {locale === 'en'
                    ? `Day ${save.day} Visiting Merchants (${dailyMerchants.length} today · refreshes 09:00 AM). Prices reflect daily swings (-15%..+20%) × World Economy (${Math.round(worldPhase.rawMatMult * 100)}%).`
                    : locale === 'ja'
                    ? `Day ${save.day} 来訪商人（本日 ${dailyMerchants.length} 名・毎朝09:00更新）。日替わり価格変動＋世界情勢反映。`
                    : `第 ${save.day} 日商店街（今日來訪 ${dailyMerchants.length} 位隨機商人 · 每日 09:00 AM 刷新）！物價即時連動「每日浮動 -15%~+20% × 世界局勢 ${Math.round(worldPhase.rawMatMult * 100)}%」，每筆買賣皆可點擊「🗣️ 喊價」！`}
                </span>
              </div>

              <div className="v2-card-grid">
                {dailyMerchants.map((m) => {
                  const locked = Boolean(save.dailyMerchantLocked[`${save.day}:${m.id}`]);
                  return (
                    <div key={m.id} className="v2-card" style={{ borderColor: `${m.accent}55` }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                        <div>
                          <strong style={{ fontSize: '0.96rem' }}>{m.avatar} {m.name[locale]}</strong>
                          <div style={{ fontSize: '0.78rem', color: '#94A3B8' }}>{m.title[locale]}</div>
                        </div>
                        {locked && <span className="v2-badge-red">{locale === 'en' ? 'Locked' : '今日拒談'}</span>}
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                        {m.stock.map((item) => {
                          const boughtKey = `${save.day}:${m.id}:${item.itemKey}`;
                          const left = Math.max(0, item.stock - (save.dailyMerchantBought[boughtKey] || 0));
                          const worldAdjusted = Math.max(1, Math.round(item.dailyPrice * worldPhase.rawMatMult));
                          const pctColor = item.pctDelta < 0 ? '#34D399' : item.pctDelta > 0 ? '#F87171' : '#CBD5E1';
                          const pctTag = item.pctDelta < 0 ? `↓${item.pctDelta}%` : item.pctDelta > 0 ? `↑+${item.pctDelta}%` : '0%';
                          return (
                            <div key={item.itemKey} className="v2-item-row">
                              <div>
                                <span>{item.icon} <b>{item.name[locale]}</b></span>
                                <span style={{ fontSize: '0.76rem', color: pctColor, marginLeft: '0.4rem' }}>{pctTag}</span>
                                <span style={{ fontSize: '0.75rem', color: '#94A3B8', marginLeft: '0.4rem' }}>({left})</span>
                              </div>
                              <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
                                <button
                                  type="button"
                                  className="btn-glass-xs"
                                  disabled={left <= 0 || save.stats.gold < worldAdjusted}
                                  onClick={() => onBuyMerchantItem(m, item, worldAdjusted)}
                                >
                                  {worldAdjusted}G
                                </button>
                                <button
                                  type="button"
                                  className="btn-gold-xs"
                                  data-testid={`haggle-buy-${m.id}-${item.itemKey}`}
                                  disabled={locked || left <= 0}
                                  onClick={() =>
                                    onStartHaggle({
                                      mode: 'buy',
                                      merchantId: m.id,
                                      merchantName: m.name[locale],
                                      itemLabel: item.name[locale],
                                      basePrice: worldAdjusted,
                                      onSuccess: (p) => onBuyMerchantItem(m, item, p),
                                    })
                                  }
                                >
                                  <Handshake size={12} /> 喊價
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Sell Brewed Alchemy Potions to Today's Best Buyer */}
              <div className="v2-card">
                <h3 style={{ margin: '0 0 0.5rem', fontSize: '0.96rem' }}>
                  🧪 {locale === 'en' ? 'Sell Brewed Potions' : locale === 'ja' ? '調合薬を売却' : '出售自製鍊金藥水'}
                  <span style={{ fontSize: '0.8rem', color: '#FDE047', marginLeft: '0.5rem' }}>
                    ({worldPhase.icon} {Math.round(worldPhase.potionSellMult * 100)}%)
                  </span>
                </h3>
                {save.brewedPotions.length === 0 ? (
                  <p style={{ margin: 0, fontSize: '0.84rem', color: '#94A3B8' }}>
                    {locale === 'en'
                      ? 'No brewed potions yet. Open the Alchemy Map to craft Tier I–III potions!'
                      : '背包內尚無自製鍊金藥水，快去「鍊金地圖」煉製高價秘藥吧！'}
                  </p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                    {save.brewedPotions.map((pot) => {
                      const def = POTION_NODE_MAP[pot.effectId];
                      const bestM = dailyMerchants[0];
                      const sellBase = Math.round(pot.baseValue * (bestM?.buysPotionsMult || 1.1) * worldPhase.potionSellMult);
                      return (
                        <div key={pot.id} className="v2-item-row">
                          <span>
                            {def.icon} <b>{def.name[locale]}</b>{' '}
                            <span className="v2-badge-gold">{getPotionTierLabel(pot.tier)}</span>
                          </span>
                          <div style={{ display: 'flex', gap: '0.35rem' }}>
                            <button
                              type="button"
                              className="btn-glass-xs"
                              onClick={() => onSellPotion(pot, bestM?.name[locale] || 'Merchant', sellBase)}
                            >
                              +{sellBase}G
                            </button>
                            <button
                              type="button"
                              className="btn-gold-xs"
                              onClick={() =>
                                onStartHaggle({
                                  mode: 'sell',
                                  merchantId: bestM?.id || 'market',
                                  merchantName: bestM?.name[locale] || 'Merchant',
                                  itemLabel: `${def.name[locale]} (${getPotionTierLabel(pot.tier)})`,
                                  basePrice: sellBase,
                                  onSuccess: (p) => onSellPotion(pot, bestM?.name[locale] || 'Merchant', p),
                                })
                              }
                            >
                              <Handshake size={12} /> 喊價抬價
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── TAB 2: ADVENTURER REGISTRATION, RANK F-S, MULTI-GUILDS & NOBLE CONTRACTS ── */}
          {tab === 'guild' && (
            <div className="v2-section-stack">
              <div className="v2-card-grid">
                <div className="v2-card">
                  <h3 style={{ margin: '0 0 0.45rem' }}>🏅 {locale === 'en' ? 'Adventurer Guild & Rank (F→S)' : '冒險家登記與 Rank 等級制度'}</h3>
                  {!save.adventurerRegistered ? (
                    <div>
                      <p style={{ fontSize: '0.85rem', color: '#CBD5E1' }}>
                        {locale === 'en'
                          ? 'Register to receive your official Rank F Adventurer Card and unlock Notice Board bounties & Dungeons!'
                          : '尚未登記為冒險家！先領取「Rank F 冒險者證」，才能接取高階委託、參加晉升考核與攻略地下城！'}
                      </p>
                      <button
                        type="button"
                        className="btn-gold-lg"
                        data-testid="register-adventurer-btn"
                        onClick={onRegisterAdventurer}
                      >
                        📜 {locale === 'en' ? 'Register as Rank F Adventurer (Free)' : '立即辦理冒險家登記（免費・Rank F 起步）'}
                      </button>
                    </div>
                  ) : (
                    <div>
                      <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', marginBottom: '0.6rem' }}>
                        <span className="v2-badge-gold">Rank {save.adventurerRank}</span>
                        <span className="v2-clock-chip">⚔️ {locale === 'en' ? 'Merit' : '公會功績'}: {save.guildMerit}</span>
                        <span className="v2-clock-chip">🌟 {locale === 'en' ? 'Fame' : '名聲'}: {save.stats.fame}</span>
                      </div>
                      {nextPromo ? (
                        <div className="v2-subbox">
                          <div><b>{nextPromo.title[locale]}</b></div>
                          <div style={{ fontSize: '0.8rem', color: '#CBD5E1', margin: '0.2rem 0' }}>{nextPromo.unlocksDesc[locale]}</div>
                          <div style={{ fontSize: '0.78rem', color: '#94A3B8' }}>
                            需求：功績 ≥ {nextPromo.reqMerit} · 名聲 ≥ {nextPromo.reqFame} · 報名費 {nextPromo.feeGold}G
                          </div>
                          <button
                            type="button"
                            className="btn-gold-sm"
                            style={{ marginTop: '0.5rem' }}
                            disabled={
                              save.guildMerit < nextPromo.reqMerit ||
                              save.stats.fame < nextPromo.reqFame ||
                              save.stats.gold < nextPromo.feeGold
                            }
                            onClick={onTakeRankExam}
                          >
                            ⬆️ 挑戰晉升至 Rank {nextPromo.toRank} (+{nextPromo.rewardGold}G)
                          </button>
                        </div>
                      ) : (
                        <div className="v2-badge-gold">👑 已達最高傳奇等級 Rank S！</div>
                      )}
                    </div>
                  )}
                </div>

                {/* Multi-Guild加盟: Merchant's Guild & Alchemist's Guild */}
                <div className="v2-card">
                  <h3 style={{ margin: '0 0 0.45rem' }}>🏛️ {locale === 'en' ? 'Multi-Guild Memberships' : '多重公會加盟制度'}</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                    <div className="v2-subbox">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <b>⚖️ 商會聯盟 (Merchant’s Guild)</b>
                        {save.joinedMerchantsGuild ? (
                          <span className="v2-badge-green">已加盟 ✓</span>
                        ) : (
                          <button
                            type="button"
                            className="btn-gold-xs"
                            disabled={save.stats.gold < MERCHANTS_GUILD_FEE}
                            onClick={() => onJoinGuild('merchants')}
                          >
                            加盟 {MERCHANTS_GUILD_FEE}G
                          </button>
                        )}
                      </div>
                      <small style={{ color: '#94A3B8' }}>王室銀行貸款利率 -25%、商隊物流運費 -30%、開通大宗採購！</small>
                    </div>

                    <div className="v2-subbox">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <b>⚗️ 星界鍊金工會 (Alchemist’s Guild)</b>
                        {save.joinedAlchemistGuild ? (
                          <span className="v2-badge-green">已加盟 ✓</span>
                        ) : (
                          <button
                            type="button"
                            className="btn-gold-xs"
                            disabled={save.stats.gold < ALCHEMIST_GUILD_FEE}
                            onClick={() => onJoinGuild('alchemist')}
                          >
                            加盟 {ALCHEMIST_GUILD_FEE}G
                          </button>
                        )}
                      </div>
                      <small style={{ color: '#94A3B8' }}>鍊金裝瓶精準度判定 +1 Tier 升級寬容、贈送稀有虛空結晶！</small>
                    </div>
                  </div>
                </div>
              </div>

              {/* Noble & Lord Fame Milestone Contracts */}
              <div className="v2-card">
                <h3 style={{ margin: '0 0 0.5rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Crown size={18} color="#FACC15" />
                  <span>{locale === 'en' ? 'Lord & Noble Fame Patronage Contracts' : '領主與貴族關注事件・專屬特約委託'}</span>
                </h3>
                <div className="v2-card-grid">
                  {FAME_MILESTONE_EVENTS.map((ev) => {
                    const unlocked = save.stats.fame >= ev.reqFame;
                    const done = save.completedNobleContracts.includes(ev.id);
                    const hasPotion =
                      ev.reqPotionEffect != null &&
                      findMatchingPotionIndex(save.brewedPotions, ev.reqPotionEffect, ev.reqPotionMinTier || 1) >= 0;
                    return (
                      <div key={ev.id} className="v2-subbox" style={{ opacity: unlocked ? 1 : 0.65 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <b>{ev.nobleName[locale]}</b>
                          <span className={done ? 'v2-badge-green' : unlocked ? 'v2-badge-gold' : 'v2-badge-muted'}>
                            {done ? '已完成 ✓' : unlocked ? '已關注！' : `需名聲 ${ev.reqFame}`}
                          </span>
                        </div>
                        <div style={{ fontSize: '0.84rem', color: '#FDE047', marginTop: '0.2rem' }}>{ev.contractTitle[locale]}</div>
                        <p style={{ fontSize: '0.78rem', color: '#CBD5E1', margin: '0.25rem 0 0.5rem' }}>{ev.contractDesc[locale]}</p>
                        {!done && unlocked && (
                          <button
                            type="button"
                            className="btn-gold-xs"
                            disabled={!hasPotion || !canAffordTime(save.currentMinute, ACTION_TIME_COSTS.noble_contract)}
                            onClick={() => onCompleteNobleContract(ev.id)}
                          >
                            👑 交付特約 (+{ev.rewardGold}G · +{ev.rewardFame} 名聲)
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ── TAB 3: TRADE CARAVAN ROUTES + SUPPLY CHAIN LOGISTICS + SALES UNLOCK TREE ── */}
          {tab === 'caravan' && (
            <div className="v2-section-stack">
              <div className="v2-card">
                <h3 style={{ margin: '0 0 0.5rem' }}>🐪 跨城跑商商道（⏱️ {formatDurationHours(ACTION_TIME_COSTS.caravan)} · 隨機商隊事件／強盜攔截）</h3>
                <div className="v2-card-grid">
                  {TRADE_ROUTES.map((rt) => {
                    const rankOk = meetsRankRequirement(save.adventurerRank, rt.minRank);
                    const timeOk = canAffordTime(save.currentMinute, ACTION_TIME_COSTS.caravan);
                    const goldOk = save.stats.gold >= rt.buyCost;
                    const estRev = Math.round(rt.baseRevenue * worldPhase.foodLuxuryMult);
                    return (
                      <div key={rt.id} className="v2-subbox">
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <b>{rt.goodsName[locale]}</b>
                          <span className="v2-badge-gold">Rank {rt.minRank}+</span>
                        </div>
                        <div style={{ fontSize: '0.8rem', color: '#CBD5E1', margin: '0.25rem 0' }}>
                          本金 {rt.buyCost}G → 預估營收 <b>{estRev}G</b> · 名聲 +{rt.fameGain} · 強盜風險 {rt.riskPct}%
                        </div>
                        <button
                          type="button"
                          className="btn-gold-xs"
                          data-testid={`caravan-run-${rt.id}`}
                          disabled={!rankOk || !timeOk || !goldOk}
                          onClick={() => onRunCaravan(rt)}
                        >
                          🐪 出發跑商 ({rt.buyCost}G · ⏱️2.5h)
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Logistics Supply Chain + Wagon Upgrade */}
              <div className="v2-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <h3 style={{ margin: 0 }}>📦 物流採購供應鏈（馬車 Lv.{save.logisticsWagonLevel} · 運送中 {save.pendingShipments.length} 批）</h3>
                  <button
                    type="button"
                    className="btn-gold-xs"
                    disabled={save.logisticsWagonLevel >= 3 || save.stats.gold < wagonCost}
                    onClick={onUpgradeWagon}
                  >
                    {save.logisticsWagonLevel >= 3 ? '馬車已滿級' : `升級特快馬車 (${wagonCost}G)`}
                  </button>
                </div>
                <div className="v2-card-grid">
                  {(['local', 'caravan'] as const).map((src) => {
                    const q = computeShippingQuote(src, 5, 18, save.logisticsWagonLevel, save.joinedMerchantsGuild, worldPhase);
                    return (
                      <div key={src} className="v2-subbox">
                        <b>{src === 'local' ? '🏪 當地批發即時採購 (晨曦草×5)' : '🚚 跨城商隊大宗採購 (星穹晶鹽×5 · 78折)'}</b>
                        <div style={{ fontSize: '0.8rem', color: '#94A3B8', margin: '0.2rem 0' }}>
                          總價 {q.totalGold}G · 到貨期 {q.transitDays === 0 ? '即時入庫' : `${q.transitDays} 天後 09:00 送達`}
                        </div>
                        <button
                          type="button"
                          className="btn-glass-xs"
                          disabled={save.stats.gold < q.totalGold}
                          onClick={() => onOrderSupply(src, 'alchemy', src === 'local' ? 'sunleaf' : 'star_salt', 5, 18)}
                        >
                          下單採購 ({q.totalGold}G)
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Sales Unlock Tree */}
              <div className="v2-card">
                <h3 style={{ margin: '0 0 0.5rem' }}>🌳 門市販售品項解鎖樹（提升每日門市營收）</h3>
                <div className="v2-card-grid">
                  {SALES_UNLOCK_TREE.map((node) => {
                    const unlocked = save.unlockedSalesNodes.includes(node.id);
                    const reqOk = !node.reqNode || save.unlockedSalesNodes.includes(node.reqNode);
                    return (
                      <div key={node.id} className="v2-subbox">
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <b>{node.icon} {node.name[locale]}</b>
                          <span className={unlocked ? 'v2-badge-green' : 'v2-badge-muted'}>
                            {unlocked ? '已解鎖 ✓' : `Tier ${node.tier}`}
                          </span>
                        </div>
                        <div style={{ fontSize: '0.78rem', color: '#CBD5E1', margin: '0.2rem 0' }}>{node.desc[locale]}</div>
                        {!unlocked && (
                          <button
                            type="button"
                            className="btn-gold-xs"
                            disabled={!reqOk || save.stats.gold < node.unlockCost}
                            onClick={() => onUnlockSalesNode(node)}
                          >
                            解鎖 ({node.unlockCost}G · 日營收 +{node.dailyRevenueBonus}G)
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ── TAB 4: ROYAL BANK (DEPOSITS + LOANS) & ESTATE (HERB GARDEN + ORCHARD) ── */}
          {tab === 'bank' && (
            <div className="v2-section-stack">
              <div className="v2-card-grid">
                <div className="v2-card">
                  <h3 style={{ margin: '0 0 0.5rem' }}>🏦 王室銀行：存款生息 (日息 2%) & 商業借貸</h3>
                  <div className="v2-subbox" style={{ marginBottom: '0.6rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span>活期存款餘額：<b style={{ color: '#34D399' }}>{save.bankDeposit} G</b></span>
                      <div style={{ display: 'flex', gap: '0.35rem' }}>
                        <button type="button" className="btn-glass-xs" disabled={save.stats.gold < 100} onClick={() => onBankDeposit(100)}>存 100G</button>
                        <button type="button" className="btn-glass-xs" disabled={save.bankDeposit < 100} onClick={() => onBankWithdraw(100)}>提 100G</button>
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                    {LOAN_OFFERS.map((offer) => {
                      const rate = getEffectiveLoanRate(offer.baseDailyRate, save.joinedMerchantsGuild);
                      return (
                        <div key={offer.id} className="v2-item-row">
                          <div>
                            <b>{offer.title[locale]}</b>
                            <div style={{ fontSize: '0.75rem', color: '#94A3B8' }}>
                              日利率 {(rate * 100).toFixed(1)}%{save.joinedMerchantsGuild ? ' (商會折扣)' : ''}
                            </div>
                          </div>
                          <button type="button" className="btn-gold-xs" onClick={() => onTakeLoan(offer)}>
                            <Coins size={12} /> 申貸
                          </button>
                        </div>
                      );
                    })}
                  </div>
                  {save.bankLoans.length > 0 && (
                    <div style={{ marginTop: '0.6rem' }}>
                      <small style={{ color: '#F87171' }}>待還款貸款：</small>
                      {save.bankLoans.map((ln) => (
                        <div key={ln.id} className="v2-item-row" style={{ marginTop: '0.3rem' }}>
                          <span>剩餘 <b>{ln.remaining}G</b> (期限 Day {ln.dueDay})</span>
                          <button
                            type="button"
                            className="btn-glass-xs"
                            disabled={save.stats.gold < ln.remaining}
                            onClick={() => onRepayLoan(ln.id)}
                          >
                            一次結清
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="v2-card">
                  <h3 style={{ margin: '0 0 0.5rem' }}>🏡 莊園經營（每日 09:00 AM 自動直供原料抗通膨！）</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                    <div className="v2-subbox">
                      <b>🌿 魔藥草園 (Lv.{save.manorHerbGardenLevel}/3)</b>
                      <div style={{ fontSize: '0.78rem', color: '#CBD5E1', margin: '0.2rem 0' }}>
                        每朝自動收成晨曦草、月光苔（Lv.2 起增產熾焰根與疾風花，Lv.3 產星穹晶鹽）！
                      </div>
                      <button
                        type="button"
                        className="btn-gold-xs"
                        disabled={save.manorHerbGardenLevel >= 3 || save.stats.gold < herbCost}
                        onClick={() => onUpgradeEstate('herb')}
                      >
                        {save.manorHerbGardenLevel >= 3 ? '已達滿級 ✓' : `開墾／升級 (${herbCost}G)`}
                      </button>
                    </div>
                    <div className="v2-subbox">
                      <b>🍎 糧食與星莓果園 (Lv.{save.manorOrchardLevel}/3)</b>
                      <div style={{ fontSize: '0.78rem', color: '#CBD5E1', margin: '0.2rem 0' }}>
                        每朝自動收成麵粉、野莓、鮮奶與咖啡豆，完全無懼戰時原物料暴漲！
                      </div>
                      <button
                        type="button"
                        className="btn-gold-xs"
                        disabled={save.manorOrchardLevel >= 3 || save.stats.gold < orchardCost}
                        onClick={() => onUpgradeEstate('orchard')}
                      >
                        {save.manorOrchardLevel >= 3 ? '已達滿級 ✓' : `開墾／升級 (${orchardCost}G)`}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ── TAB 5: GRAND CITY EXCLUSIVE LANDMARK — MAGIC ACADEMY (IMPERIAL ONLY!) ── */}
          {tab === 'academy' && (
            <div className="v2-section-stack">
              {!isGrandCity ? (
                <div className="v2-card" style={{ textAlign: 'center', padding: '2rem 1rem' }}>
                  <Lock size={36} color="#FACC15" style={{ marginBottom: '0.6rem' }} />
                  <h3 style={{ margin: '0 0 0.4rem' }}>🏛️ 星穹魔法學院（僅限大城市／王都開放！）</h3>
                  <p style={{ color: '#CBD5E1', maxWidth: 520, margin: '0 auto', fontSize: '0.88rem' }}>
                    你目前位於城鎮 <b>{save.town}</b>。請購買地圖並乘馬車或星界傳送門前往大城市 <b>星穹帝都（Imperial）</b>，即可入學進修永久魔導與高階鍊金課程！
                  </p>
                </div>
              ) : (
                <div className="v2-card">
                  <h3 style={{ margin: '0 0 0.5rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <Building2 size={18} color="#C084FC" />
                    <span>🏛️ 星穹帝都・魔法學院（進階修習課程）</span>
                  </h3>
                  <div className="v2-card-grid">
                    {ACADEMY_COURSES.map((c) => {
                      const done = save.academyCoursesCompleted.includes(c.id);
                      const timeOk = canAffordTime(save.currentMinute, c.timeCostMin);
                      return (
                        <div key={c.id} className="v2-subbox">
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <b>{c.icon} {c.name[locale]}</b>
                            {done && <span className="v2-badge-green">已結業 ✓</span>}
                          </div>
                          <div style={{ fontSize: '0.8rem', color: '#CBD5E1', margin: '0.25rem 0' }}>{c.effectDesc[locale]}</div>
                          <div style={{ fontSize: '0.76rem', color: '#A78BFA', fontStyle: 'italic', marginBottom: '0.45rem' }}>
                            {c.loreEgg[locale]}
                          </div>
                          {!done && (
                            <button
                              type="button"
                              className="btn-gold-xs"
                              disabled={!timeOk || save.stats.gold < c.tuitionGold}
                              onClick={() => onTakeAcademyCourse(c)}
                            >
                              報名修課 ({c.tuitionGold}G · ⏱️{formatDurationHours(c.timeCostMin)})
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
