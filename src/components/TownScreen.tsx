import React, { useState } from 'react';
import {
  ArrowLeft,
  Footprints,
  RefreshCw,
  Shield,
  ShoppingBag,
  Sparkles,
  Store,
  Swords,
  Users,
  X,
} from 'lucide-react';
import { ClassId, Locale, MaterialId, PartyMember, SaveState, ShopType } from '../types';
import { Translations } from '../i18n';
import {
  EQUIP_ITEMS,
  EquipItemDef,
  generateGuildCandidates,
  MATERIAL_BASE_PRICE,
  RECIPES,
  RecipeDef,
  TOWNS,
} from '../data/gameData';

type TownModal = null | 'guild' | 'shop' | 'market' | 'equip';

interface TownScreenProps {
  t: Translations;
  locale: Locale;
  save: SaveState;
  toast: string | null;
  onReturnHome: () => void;
  onEnterDungeon: () => void;
  onSelectClass: (cls: Exclude<ClassId, 'unassigned'>) => void;
  onHireAlly: (ally: PartyMember) => void;
  onOpenShop: (type: ShopType) => void;
  onRunShopShift: () => void;
  onHireStaff: () => void;
  onCraftRecipe: (recipe: RecipeDef) => void;
  onBuyMaterial: (mat: MaterialId, price: number) => void;
  onBuyEquip: (item: EquipItemDef) => void;
  onTownStroll: () => void;
}

const MATERIAL_KEYS: MaterialId[] = ['flour', 'coffee', 'berries', 'milk', 'spices'];
const CLASS_KEYS: Exclude<ClassId, 'unassigned'>[] = ['mage', 'swordsman', 'rogue'];
const SHOP_TYPES: ShopType[] = ['cafe', 'bistro', 'bakery'];

export const TownScreen: React.FC<TownScreenProps> = ({
  t,
  locale,
  save,
  toast,
  onReturnHome,
  onEnterDungeon,
  onSelectClass,
  onHireAlly,
  onOpenShop,
  onRunShopShift,
  onHireStaff,
  onCraftRecipe,
  onBuyMaterial,
  onBuyEquip,
  onTownStroll,
}) => {
  const [modal, setModal] = useState<TownModal>(null);
  const [candidates, setCandidates] = useState<PartyMember[]>(() => generateGuildCandidates(save.day * 37));
  const [selectedShopType, setSelectedShopType] = useState<ShopType>('cafe');

  const townDef = TOWNS.find((tw) => tw.id === save.town) || TOWNS[0];
  const staffCost = 140 + save.shop.staffCount * 90;

  return (
    <section className={`scene-stage time-${save.timeOfDay}`} data-testid="town-screen">
      <div
        className="stage-backdrop-layer is-active"
        style={{ backgroundImage: `url(${townDef.bg})` }}
        aria-hidden="true"
      />
      <div className="time-tint-overlay" aria-hidden="true" />
      <div className="stage-vignette" aria-hidden="true" />

      <div className="town-layout">
        {/* Left: Town Banner + Hero Standee */}
        <div className="town-hero-col">
          <div className="glass-panel town-banner-card">
            <span className="eyebrow-gold">{t.townNames[save.town]}</span>
            <p className="town-banner-desc">{townDef.desc[locale]}</p>
            <div className="town-banner-stats">
              <span>{t.statGold}: <b>{save.stats.gold} G</b></span>
              <span>{t.statClass}: <b>{t.classNames[save.classId]}</b></span>
              <span>{t.statFame}: <b>{save.stats.fame}</b></span>
              <span>{t.statFatigue}: <b>{save.stats.fatigue}</b></span>
            </div>
          </div>

          <img
            src={`./assets/standees/${save.apostle}.webp`}
            alt={t.apostleNames[save.apostle]}
            className="town-standee breathing-standee"
          />

          <div className="town-bottom-nav">
            <button
              type="button"
              className="btn-glass-lg"
              data-testid="return-home-btn"
              onClick={onReturnHome}
            >
              <ArrowLeft size={16} />
              <span>{t.townReturnHome}</span>
            </button>
            <button
              type="button"
              className="btn-crimson-lg"
              data-testid="enter-dungeon-btn"
              onClick={onEnterDungeon}
            >
              <Swords size={17} />
              <span>{t.townEnterDungeon}</span>
            </button>
          </div>
        </div>

        {/* Right: Town Plaza Facilities */}
        <div className="town-facilities-grid">
          <button type="button" className="glass-facility-card" data-testid="open-guild-btn" onClick={() => setModal('guild')}>
            <Users size={22} className="fac-icon" />
            <div>
              <strong>{t.townGuildTitle}</strong>
              <span>{t.townGuildDesc}</span>
            </div>
          </button>

          <button type="button" className="glass-facility-card" data-testid="open-shop-btn" onClick={() => setModal('shop')}>
            <Store size={22} className="fac-icon" />
            <div>
              <strong>{t.townShopTitle}</strong>
              <span>{t.townShopDesc}</span>
            </div>
          </button>

          <button type="button" className="glass-facility-card" data-testid="open-market-btn" onClick={() => setModal('market')}>
            <ShoppingBag size={22} className="fac-icon" />
            <div>
              <strong>{t.townMarketTitle}</strong>
              <span>{t.townMarketDesc}</span>
            </div>
          </button>

          <button type="button" className="glass-facility-card" data-testid="open-equip-btn" onClick={() => setModal('equip')}>
            <Shield size={22} className="fac-icon" />
            <div>
              <strong>{t.townEquipTitle}</strong>
              <span>{t.townEquipDesc}</span>
            </div>
          </button>

          <button type="button" className="glass-facility-card is-accent" data-testid="town-stroll-btn" onClick={onTownStroll}>
            <Footprints size={22} className="fac-icon" />
            <div>
              <strong>{t.townEventTitle}</strong>
              <span>{t.townEventDesc}</span>
            </div>
          </button>

          {toast && <div className="toast-inline">{toast}</div>}
        </div>
      </div>

      {/* GUILD MODAL */}
      {modal === 'guild' && (
        <div className="modal-backdrop" data-testid="guild-modal" onClick={() => setModal(null)}>
          <div className="glass-modal wide-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head-row">
              <h2 className="modal-title">{t.townGuildTitle}</h2>
              <button type="button" className="btn-icon-close" onClick={() => setModal(null)}>
                <X size={18} />
              </button>
            </div>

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
          </div>
        </div>
      )}

      {/* MY SHOP MODAL */}
      {modal === 'shop' && (
        <div className="modal-backdrop" data-testid="shop-modal" onClick={() => setModal(null)}>
          <div className="glass-modal wide-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head-row">
              <h2 className="modal-title">
                {save.shop.opened ? t.shopTypeNames[save.shop.type] : t.townShopTitle}
              </h2>
              <button type="button" className="btn-icon-close" onClick={() => setModal(null)}>
                <X size={18} />
              </button>
            </div>

            {!save.shop.opened ? (
              <div className="shop-open-flow">
                <p className="modal-desc">{t.shopOpenTitle} — {t.shopOpenCost}</p>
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
                  onClick={() => {
                    onOpenShop(selectedShopType);
                    setModal(null);
                  }}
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
                    onClick={() => {
                      onRunShopShift();
                      setModal(null);
                    }}
                  >
                    <Store size={16} />
                    <span>{t.shopRunShift}</span>
                  </button>
                  <button
                    type="button"
                    className="btn-glass-lg"
                    onClick={onHireStaff}
                  >
                    <Users size={15} />
                    <span>
                      {t.shopHireStaff} ({staffCost}G) · {t.shopStaffCount}: {save.shop.staffCount}
                    </span>
                  </button>
                </div>
                <p className="modal-hint">{t.shopPassiveNote} (+{save.shop.staffCount * 45}G / day)</p>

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
                            onClick={() => {
                              onCraftRecipe(rec);
                              setModal(null);
                            }}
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
          </div>
        </div>
      )}

      {/* MARKET MODAL */}
      {modal === 'market' && (
        <div className="modal-backdrop" data-testid="market-modal" onClick={() => setModal(null)}>
          <div className="glass-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head-row">
              <h2 className="modal-title">{t.townMarketTitle}</h2>
              <button type="button" className="btn-icon-close" onClick={() => setModal(null)}>
                <X size={18} />
              </button>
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
                      {t.marketBuy} ({price}G)
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* EQUIP MODAL */}
      {modal === 'equip' && (
        <div className="modal-backdrop" data-testid="equip-modal" onClick={() => setModal(null)}>
          <div className="glass-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head-row">
              <h2 className="modal-title">{t.townEquipTitle}</h2>
              <button type="button" className="btn-icon-close" onClick={() => setModal(null)}>
                <X size={18} />
              </button>
            </div>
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
          </div>
        </div>
      )}
    </section>
  );
};
