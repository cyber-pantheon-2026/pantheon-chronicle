import React, { useState } from 'react';
import { Backpack, Shield, Store, User, X } from 'lucide-react';
import { EquipSlot, Locale, MaterialId, SaveState } from '../types';
import { Translations } from '../i18n';
import { EQUIP_ITEMS, getEffectiveCombatStats, HOUSE_TIERS, MONSTER_DROPS, TOWNS } from '../data/gameData';

interface InventoryModalProps {
  t: Translations;
  locale: Locale;
  save: SaveState;
  onEquipToggle: (itemId: string, slot: EquipSlot) => void;
  onClose: () => void;
}

const SLOTS: EquipSlot[] = ['weapon', 'armor', 'accessory'];
const MATERIALS: MaterialId[] = ['flour', 'coffee', 'berries', 'milk', 'spices'];

export const InventoryModal: React.FC<InventoryModalProps> = ({
  t,
  locale,
  save,
  onEquipToggle,
  onClose,
}) => {
  const [tab, setTab] = useState<'gear' | 'bag' | 'estate'>('gear');
  const { totalAtk, totalDef, gearAtk, gearDef } = getEffectiveCombatStats(save);

  const slotLabel = (slot: EquipSlot) => {
    if (locale === 'en') return slot === 'weapon' ? 'Weapon' : slot === 'armor' ? 'Armor' : 'Accessory';
    if (locale === 'ja') return slot === 'weapon' ? '武器' : slot === 'armor' ? '防具・布鎧' : '装飾品';
    return slot === 'weapon' ? '武器' : slot === 'armor' ? '布甲防具' : '飾品';
  };

  return (
    <div className="modal-backdrop" data-testid="inventory-modal" onClick={onClose}>
      <div className="glass-modal quest-rpg-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head-row">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Backpack size={20} color="#e7c278" />
            <h2 className="modal-title">
              {locale === 'en'
                ? 'Character, Gear & Inventory'
                : locale === 'ja'
                ? 'キャラクター・装備・バッグ'
                : '角色詳情・裝備穿脫與背包'}
            </h2>
          </div>
          <button type="button" className="btn-icon-close" onClick={onClose} aria-label={t.close}>
            <X size={18} />
          </button>
        </div>

        <div className="quest-tabs">
          <button
            type="button"
            className={`quest-tab-btn${tab === 'gear' ? ' active' : ''}`}
            data-testid="inv-tab-gear"
            onClick={() => setTab('gear')}
          >
            <Shield size={14} />
            <span>{locale === 'en' ? 'Character & Gear' : locale === 'ja' ? '能力と装備' : '角色數值與裝備'}</span>
          </button>
          <button
            type="button"
            className={`quest-tab-btn${tab === 'bag' ? ' active' : ''}`}
            data-testid="inv-tab-bag"
            onClick={() => setTab('bag')}
          >
            <Backpack size={14} />
            <span>{locale === 'en' ? 'Materials & Drops' : locale === 'ja' ? '素材・ドロップ' : '道具與魔物掉落物'}</span>
          </button>
          <button
            type="button"
            className={`quest-tab-btn${tab === 'estate' ? ' active' : ''}`}
            data-testid="inv-tab-estate"
            onClick={() => setTab('estate')}
          >
            <Store size={14} />
            <span>{locale === 'en' ? 'Shop & Houses' : locale === 'ja' ? '店舗・所有住居' : '店鋪與房產總覽'}</span>
          </button>
        </div>

        {tab === 'gear' && (
          <div className="inv-grid">
            <div className="inv-profile-box">
              <div className="stat-card-head">
                <img src={`./assets/portraits/${save.apostle}.webp`} alt="" className="stat-avatar" />
                <div>
                  <strong className="stat-player-name">{save.playerName}</strong>
                  <span className="stat-sub">
                    Lv.{save.stats.level} · {t.classNames[save.classId]} · EXP {save.stats.exp}/{save.stats.level * 50}
                  </span>
                </div>
              </div>
              <div className="stat-grid-pills">
                <div className="stat-pill">
                  <span>ATK</span>
                  <strong>
                    {totalAtk} (+{gearAtk})
                  </strong>
                </div>
                <div className="stat-pill">
                  <span>DEF</span>
                  <strong>
                    {totalDef} (+{gearDef})
                  </strong>
                </div>
                <div className="stat-pill">
                  <span>{t.statMagic}</span>
                  <strong>{save.stats.magic}</strong>
                </div>
                <div className="stat-pill">
                  <span>{t.statCharm}</span>
                  <strong>{save.stats.charm}</strong>
                </div>
                <div className="stat-pill">
                  <span>{t.statFame}</span>
                  <strong>{save.stats.fame}</strong>
                </div>
                <div className="stat-pill gold">
                  <span>{t.statGold}</span>
                  <strong>{save.stats.gold} G</strong>
                </div>
              </div>

              <div className="sub-section">
                <strong style={{ fontSize: '0.86rem', color: '#f6e1ad' }}>
                  {locale === 'en' ? 'Active Equipment Slots' : locale === 'ja' ? '現在の装備スロット' : '目前穿戴欄位'}
                </strong>
                <div className="recipe-list">
                  {SLOTS.map((slot) => {
                    const eqId = save.equipped[slot];
                    const item = eqId ? EQUIP_ITEMS.find((e) => e.id === eqId) : null;
                    return (
                      <div key={slot} className="recipe-row">
                        <div>
                          <strong>
                            {slotLabel(slot)}：{item ? item.name[locale] : locale === 'en' ? 'Empty' : locale === 'ja' ? '未装備' : '空'}
                          </strong>
                          {item && <span>ATK +{item.atkBonus} · DEF +{item.defBonus}</span>}
                        </div>
                        {item && (
                          <button
                            type="button"
                            className="btn-glass-sm"
                            onClick={() => onEquipToggle(item.id, slot)}
                          >
                            {locale === 'en' ? 'Unequip' : locale === 'ja' ? '外す' : '卸下'}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="inv-owned-box">
              <strong style={{ fontSize: '0.9rem', color: '#f6e1ad' }}>
                {locale === 'en' ? 'Owned Gear (Tap to Equip/Swap)' : locale === 'ja' ? '所持装備（クリックで着脱）' : '已擁有裝備（點擊穿戴／替換）'}
              </strong>
              <div className="recipe-list">
                {save.ownedItems.length === 0 ? (
                  <p className="modal-hint">
                    {locale === 'en'
                      ? 'No gear purchased yet. Visit the Town Equipment Shop!'
                      : locale === 'ja'
                      ? 'まだ装備を所持していません。街の装備店で購入しましょう。'
                      : '尚未購入裝備，請前往城鎮「裝備與藥水店」鍛造！'}
                  </p>
                ) : (
                  save.ownedItems.map((id) => {
                    const item = EQUIP_ITEMS.find((e) => e.id === id);
                    if (!item || !item.slot) return null;
                    const isEquipped = save.equipped[item.slot] === item.id;
                    return (
                      <div key={id} className="recipe-row">
                        <div>
                          <strong>
                            {item.name[locale]} ({slotLabel(item.slot)})
                          </strong>
                          <span>
                            ATK +{item.atkBonus} · DEF +{item.defBonus}
                          </span>
                        </div>
                        <button
                          type="button"
                          className={isEquipped ? 'btn-glass-sm' : 'btn-gold-sm'}
                          data-testid={`toggle-equip-${id}`}
                          onClick={() => onEquipToggle(item.id, item.slot!)}
                        >
                          <span>
                            {isEquipped
                              ? locale === 'en' ? 'Equipped' : locale === 'ja' ? '装備中' : '卸下'
                              : locale === 'en' ? 'Equip' : locale === 'ja' ? '装備する' : '穿戴'}
                          </span>
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}

        {tab === 'bag' && (
          <div className="inv-grid">
            <div>
              <strong style={{ fontSize: '0.88rem', color: '#f6e1ad' }}>
                {locale === 'en' ? 'Consumables & Materials' : locale === 'ja' ? '消費アイテム・素材' : '消耗品與原物料'}
              </strong>
              <div className="recipe-list">
                <div className="recipe-row">
                  <strong>{t.statPotions}</strong>
                  <span>×{save.potions}</span>
                </div>
                <div className="recipe-row">
                  <strong>{locale === 'en' ? 'World Map' : locale === 'ja' ? '世界地図' : '世界大地圖'}</strong>
                  <span>
                    {save.hasWorldMap
                      ? locale === 'en' ? 'Owned' : locale === 'ja' ? '所持済み' : '已擁有'
                      : locale === 'en' ? 'Not Owned' : locale === 'ja' ? '未所持' : '尚未購買'}
                  </span>
                </div>
                {MATERIALS.map((mat) => (
                  <div key={mat} className="recipe-row">
                    <strong>{t.materialNames[mat]}</strong>
                    <span>×{save.materials[mat]}</span>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <strong style={{ fontSize: '0.88rem', color: '#f6e1ad' }}>
                {locale === 'en' ? 'Monster Drops (Sell at Guild or Black Market)' : locale === 'ja' ? '魔物ドロップ（ギルド／闇市で売却可能）' : '魔物掉落物（可於公會或黑市變現）'}
              </strong>
              <div className="recipe-list">
                {MONSTER_DROPS.map((d) => (
                  <div key={d.id} className="recipe-row">
                    <div>
                      <strong>{d.name[locale]}</strong>
                      <span>
                        Guild {d.guildPrice}G / Black Market {d.blackMarketPrice}G
                      </span>
                    </div>
                    <strong>×{save.drops[d.id] ?? 0}</strong>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'estate' && (
          <div className="inv-grid">
            <div>
              <strong style={{ fontSize: '0.88rem', color: '#f6e1ad' }}>
                <User size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                {locale === 'en' ? 'Owned Houses Across Towns' : locale === 'ja' ? '各地の所有住居' : '各城鎮名下房產'}
              </strong>
              <div className="recipe-list">
                {TOWNS.map((tw) => {
                  const tier = save.ownedHouses[tw.id] ?? 0;
                  const house = HOUSE_TIERS.find((h) => h.tier === tier);
                  return (
                    <div key={tw.id} className="recipe-row">
                      <div>
                        <strong>{t.townNames[tw.id]}</strong>
                        <span>{house ? house.perk[locale] : locale === 'en' ? 'No house owned' : locale === 'ja' ? '未所有' : '尚未購屋'}</span>
                      </div>
                      <span>{house ? house.name[locale] : '—'}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div>
              <strong style={{ fontSize: '0.88rem', color: '#f6e1ad' }}>
                {locale === 'en' ? 'Shop Overview' : locale === 'ja' ? '店舗概要' : '店鋪經營概要'}
              </strong>
              <div className="recipe-list">
                <div className="recipe-row">
                  <strong>{save.shop.opened ? save.shop.name || t.shopTypeNames[save.shop.type] : '—'}</strong>
                  <span>
                    {save.shop.opened
                      ? `${save.shop.branches} ${locale === 'en' ? 'Branches' : locale === 'ja' ? '店舗' : '間分店'} · ${save.shop.staffCount} ${t.shopStaffCount}`
                      : locale === 'en' ? 'Not Opened' : locale === 'ja' ? '未開店' : '尚未開業'}
                  </span>
                </div>
                <div className="recipe-row">
                  <strong>{locale === 'en' ? 'Merchants Guild' : locale === 'ja' ? '商業ギルド' : '商業公會會員'}</strong>
                  <span>{save.shop.joinedMerchantGuild ? '✓' : '—'}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
