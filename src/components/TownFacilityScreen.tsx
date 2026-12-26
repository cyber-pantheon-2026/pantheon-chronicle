import React, { useState } from 'react';
import {
  ArrowLeft,
  Briefcase,
  CheckCircle2,
  RefreshCw,
  ScrollText,
  Shield,
  ShoppingBag,
  Sparkles,
  Store,
  Users,
} from 'lucide-react';
import { ClassId, Locale, MaterialId, PartyMember, SaveState, ShopType } from '../types';
import { Translations } from '../i18n';
import {
  EQUIP_ITEMS,
  EquipItemDef,
  generateGuildCandidates,
  JobDef,
  JOBS,
  MATERIAL_BASE_PRICE,
  RECIPES,
  RecipeDef,
  TOWNS,
} from '../data/gameData';
import { SIDE_QUESTS } from '../data/quests';

export type FacilityKind = 'guild' | 'jobs' | 'shop' | 'market' | 'equip';

interface TownFacilityScreenProps {
  kind: FacilityKind;
  t: Translations;
  locale: Locale;
  save: SaveState;
  hopKey: number;
  onTapStandee: () => void;
  toast: string | null;
  onBackToMap: () => void;
  onSelectClass: (cls: Exclude<ClassId, 'unassigned'>) => void;
  onHireAlly: (ally: PartyMember) => void;
  onAcceptSideQuest: (questId: string) => void;
  onRunJob: (job: JobDef) => void;
  onOpenShop: (type: ShopType) => void;
  onRunShopShift: () => void;
  onHireStaff: () => void;
  onCraftRecipe: (recipe: RecipeDef) => void;
  onBuyMaterial: (mat: MaterialId, price: number) => void;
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
  toast,
  onBackToMap,
  onSelectClass,
  onHireAlly,
  onAcceptSideQuest,
  onRunJob,
  onOpenShop,
  onRunShopShift,
  onHireStaff,
  onCraftRecipe,
  onBuyMaterial,
  onBuyEquip,
}) => {
  const [candidates, setCandidates] = useState<PartyMember[]>(() => generateGuildCandidates(save.day * 37));
  const [selectedShopType, setSelectedShopType] = useState<ShopType>('cafe');

  const townDef = TOWNS.find((tw) => tw.id === save.town) || TOWNS[0];
  const staffCost = 140 + save.shop.staffCount * 90;

  const titles: Record<FacilityKind, { title: string; desc: string; icon: React.ReactNode }> = {
    guild: { title: t.townGuildTitle, desc: t.townGuildDesc, icon: <Users size={20} /> },
    jobs: { title: t.townJobsPin, desc: t.townJobsDesc, icon: <Briefcase size={20} /> },
    shop: {
      title: save.shop.opened ? t.shopTypeNames[save.shop.type] : t.townShopTitle,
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
          <span>
            {t.statGold}: <b>{save.stats.gold} G</b>
          </span>
          <span>
            {t.statFame}: <b>{save.stats.fame}</b>
          </span>
          <span>
            {t.statFatigue}: <b>{save.stats.fatigue}</b>
          </span>
        </div>
      </div>

      {/* Full-Screen 2-Column Editorial Layout: Left Standee + Right Dedicated Facility Content */}
      <div className="facility-body-grid">
        <div className="facility-standee-col">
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
              className={`facility-standee breathing-standee${hopKey > 0 ? ' standee-hop' : ''}`}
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

          {toast && <div className="toast-inline" style={{ marginBottom: '0.8rem' }}>{toast}</div>}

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
                            {sq.objective[locale]} · +{sq.rewards.gold ?? 0}G / +{sq.rewards.fame ?? 0} {t.statFame}
                          </span>
                        </div>
                        <button
                          type="button"
                          className={accepted || claimed ? 'btn-glass-sm' : 'btn-gold-sm'}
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
                          {t.classNames[cand.classId]} · ATK {cand.atk} · HP {cand.hp}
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
                          {full ? t.guildPartyFull : `${t.guildHire} (${cand.hireCost}G)`}
                        </button>
                      </div>
                    );
                  })}
                </div>

                {save.party.length > 0 && (
                  <div className="roster-strip">
                    <span>{t.guildPartyRoster}:</span>
                    {save.party.map((m) => (
                      <span key={m.id} className="roster-chip">
                        {m.name} ({t.classNames[m.classId]})
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {/* 2. TOWN JOB BOARD (moved out of Home!) */}
          {kind === 'jobs' && (
            <div className="facility-jobs-grid">
              {JOBS.map((job) => (
                <button
                  key={job.id}
                  type="button"
                  className="facility-job-card"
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

          {/* 3. MY SHOP */}
          {kind === 'shop' && (
            <>
              {!save.shop.opened ? (
                <div className="shop-open-flow">
                  <p className="modal-desc">
                    {t.shopOpenTitle} — {t.shopOpenCost}
                  </p>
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
                    onClick={() => onOpenShop(selectedShopType)}
                  >
                    <Sparkles size={16} />
                    <span>{t.shopOpenBtn}</span>
                  </button>
                </div>
              ) : (
                <div className="shop-manage-flow">
                  <div className="shop-top-actions">
                    <button
                      type="button"
                      className="btn-gold-lg"
                      data-testid="run-shop-shift-btn"
                      onClick={onRunShopShift}
                    >
                      <Store size={16} />
                      <span>{t.shopRunShift}</span>
                    </button>
                    <button type="button" className="btn-glass-lg" onClick={onHireStaff}>
                      <Users size={15} />
                      <span>
                        {t.shopHireStaff} ({staffCost}G) · {t.shopStaffCount}: {save.shop.staffCount}
                      </span>
                    </button>
                  </div>
                  <p className="modal-hint">
                    {t.shopPassiveNote} (+{save.shop.staffCount * 45}G / day)
                  </p>

                  <div className="sub-section">
                    <strong>{t.shopRecipesTitle}</strong>
                    <div className="recipe-list">
                      {RECIPES.map((rec) => {
                        const canCraft = Object.entries(rec.ingredients).every(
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
                              {t.shopCraftBtn}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {/* 4. CENTRAL MATERIALS MARKET */}
          {kind === 'market' && (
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
                      {t.marketBuy} ({price}G)
                    </button>
                  </div>
                );
              })}
            </div>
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
                      className="btn-gold-sm"
                      disabled={owned}
                      onClick={() => onBuyEquip(item)}
                    >
                      {owned ? t.equipOwned : `${t.equipBuy} (${item.cost}G)`}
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
