import React, { useMemo, useState } from 'react';
import { Backpack, Home, Shield, Store, X } from 'lucide-react';
import { EquipSlot, Locale, MaterialId, SaveState } from '../types';
import { Translations } from '../i18n';
import {
  EQUIP_ITEMS,
  HOUSE_TIERS,
  MONSTER_DROPS,
  TOWNS,
  getEffectiveCombatStats,
} from '../data/gameData';
import { ItemIcon } from './ItemIcon';

interface InventoryModalProps {
  t: Translations;
  locale: Locale;
  save: SaveState;
  onEquip: (itemId: string) => void;
  onUnequip: (slot: EquipSlot) => void;
  onClose: () => void;
}

interface BagSlotItem {
  id: string;
  kind: 'equip' | 'potion' | 'material' | 'drop' | 'map';
  name: string;
  qty: number;
  detail: string;
  slot?: EquipSlot;
  isEquipped?: boolean;
}

const MATERIAL_IDS: MaterialId[] = ['flour', 'coffee', 'berries', 'milk', 'spices'];

export const InventoryModal: React.FC<InventoryModalProps> = ({
  t,
  locale,
  save,
  onEquip,
  onUnequip,
  onClose,
}) => {
  const [tab, setTab] = useState<'grid' | 'estate'>('grid');
  const { totalAtk, totalDef, gearAtk, gearDef } = getEffectiveCombatStats(save);

  const slotLabel = (slot: EquipSlot) => {
    if (locale === 'en') return slot === 'weapon' ? 'Weapon' : slot === 'armor' ? 'Armor' : 'Accessory';
    if (locale === 'ja') return slot === 'weapon' ? '武器' : slot === 'armor' ? '防具' : '装飾品';
    return slot === 'weapon' ? '武器' : slot === 'armor' ? '布甲防具' : '飾品';
  };

  const bagItems = useMemo<BagSlotItem[]>(() => {
    const list: BagSlotItem[] = [];
    // Maps
    if (save.hasCountryMap) {
      list.push({
        id: 'country_map',
        kind: 'map',
        name: locale === 'en' ? 'Country Map' : locale === 'ja' ? '国地図' : '國家區域地圖',
        qty: 1,
        detail: locale === 'en' ? 'Shows regional caravan routes.' : locale === 'ja' ? '国内の馬車ルートを表示。' : '顯示國內與邊境商隊路線。',
      });
    }
    if (save.hasWorldMap) {
      list.push({
        id: 'world_map',
        kind: 'map',
        name: locale === 'en' ? '4-Nation World Map' : locale === 'ja' ? '四国世界地図' : '四國世界大地圖',
        qty: 1,
        detail: locale === 'en' ? 'Unlocks full interactive 4-nation world travel chart!' : locale === 'ja' ? '四国全体の世界地図移動を解放！' : '解鎖完整四象限四國視覺世界地圖旅行！',
      });
    }
    // Potions
    if (save.potions > 0) {
      list.push({
        id: 'hp_potion',
        kind: 'potion',
        name: t.statPotions,
        qty: save.potions,
        detail: locale === 'en' ? 'Restores 45% HP in dungeons (Press R).' : locale === 'ja' ? 'ダンジョンでHP45%回復（Rキー）。' : '於地下城按 R 鍵立刻恢復 45% 生命值。',
      });
    }
    // Owned Equipment
    EQUIP_ITEMS.filter((e) => !e.isPotion && save.ownedItems.includes(e.id)).forEach((eq) => {
      const equipped = eq.slot ? save.equipped[eq.slot] === eq.id : false;
      list.push({
        id: eq.id,
        kind: 'equip',
        name: eq.name[locale],
        qty: 1,
        slot: eq.slot,
        isEquipped: equipped,
        detail: `ATK +${eq.atkBonus} · DEF +${eq.defBonus}`,
      });
    });
    // Materials
    MATERIAL_IDS.forEach((m) => {
      const qty = save.materials[m] ?? 0;
      if (qty > 0) {
        list.push({
          id: m,
          kind: 'material',
          name: t.materialNames[m],
          qty,
          detail: locale === 'en' ? 'Shop crafting ingredient.' : locale === 'ja' ? '店舗料理の原材料。' : '用於店鋪特色料理製作與販售。',
        });
      }
    });
    // Monster Drops
    MONSTER_DROPS.forEach((d) => {
      const qty = save.drops?.[d.id] ?? 0;
      if (qty > 0) {
        list.push({
          id: d.id,
          kind: 'drop',
          name: d.name[locale],
          qty,
          detail: `${locale === 'en' ? 'Guild' : locale === 'ja' ? 'ギルド' : '公會'} ${d.guildPrice}G · ${
            locale === 'en' ? 'Black Mkt' : locale === 'ja' ? '闇市' : '黑市'
          } ${d.blackMarketPrice}G`,
        });
      }
    });
    return list;
  }, [locale, save, t.materialNames, t.statPotions]);

  const [selectedId, setSelectedId] = useState<string>(bagItems[0]?.id || '');
  const selectedItem = bagItems.find((b) => b.id === selectedId) || bagItems[0] || null;
  const paddedSlots = Math.max(16, Math.ceil(bagItems.length / 4) * 4);

  const openedTownShops = TOWNS.filter((tw) => save.shopsByTown?.[tw.id]?.opened);

  return (
    <div className="modal-backdrop" data-testid="inventory-modal" onClick={onClose}>
      <div className="glass-modal quest-rpg-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head-row">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Backpack size={20} color="#e7c278" />
            <h2 className="modal-title">
              {locale === 'en'
                ? 'RPG Grid Inventory & Gear'
                : locale === 'ja'
                ? 'グリッドバッグ・装備詳情'
                : 'RPG 網格背包・裝備穿脫'}
            </h2>
          </div>
          <button type="button" className="btn-icon-close" onClick={onClose} aria-label={t.close}>
            <X size={18} />
          </button>
        </div>

        <div className="quest-tabs">
          <button
            type="button"
            className={`quest-tab-btn${tab === 'grid' ? ' active' : ''}`}
            data-testid="inv-tab-gear"
            onClick={() => setTab('grid')}
          >
            <Shield size={14} />
            <span>{locale === 'en' ? 'Grid Bag & Gear' : locale === 'ja' ? 'グリッドバッグ＆装備' : '網格背包與裝備穿脫'}</span>
          </button>
          <button
            type="button"
            className={`quest-tab-btn${tab === 'estate' ? ' active' : ''}`}
            data-testid="inv-tab-estate"
            onClick={() => setTab('estate')}
          >
            <Store size={14} />
            <span>{locale === 'en' ? 'Shops & Houses' : locale === 'ja' ? '各地店舗・住居' : '各地店鋪與房產總覽'}</span>
          </button>
        </div>

        {tab === 'grid' ? (
          <div className="inv-grid">
            {/* Left: Visual RPG Grid Slots */}
            <div>
              <div className="rpg-bag-grid" data-testid="rpg-bag-grid">
                {Array.from({ length: paddedSlots }).map((_, idx) => {
                  const it = bagItems[idx];
                  if (!it) {
                    return <div key={`empty-${idx}`} className="rpg-grid-slot is-empty" />;
                  }
                  const active = selectedItem?.id === it.id;
                  return (
                    <button
                      key={it.id}
                      type="button"
                      data-testid={`bag-slot-${it.id}`}
                      className={`rpg-grid-slot${active ? ' is-selected' : ''}${it.isEquipped ? ' is-equipped' : ''}`}
                      onClick={() => setSelectedId(it.id)}
                      title={it.name}
                    >
                      <ItemIcon id={it.id} size={24} />
                      {it.qty > 1 && <span className="slot-qty">×{it.qty}</span>}
                      {it.isEquipped && <span className="slot-eq-tag">E</span>}
                    </button>
                  );
                })}
              </div>

              {/* Equipped Slots Strip */}
              <div className="stack-list" style={{ marginTop: '0.75rem' }}>
                {(['weapon', 'armor', 'accessory'] as EquipSlot[]).map((slot) => {
                  const eqId = save.equipped[slot];
                  const eqDef = EQUIP_ITEMS.find((e) => e.id === eqId);
                  return (
                    <div key={slot} className="recipe-row">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        {eqDef && <ItemIcon id={eqDef.id} size={16} />}
                        <div>
                          <strong>
                            {slotLabel(slot)}: {eqDef ? eqDef.name[locale] : '—'}
                          </strong>
                          {eqDef && <span>ATK +{eqDef.atkBonus} · DEF +{eqDef.defBonus}</span>}
                        </div>
                      </div>
                      {eqDef && (
                        <button type="button" className="btn-glass-sm" onClick={() => onUnequip(slot)}>
                          {locale === 'en' ? 'Unequip' : locale === 'ja' ? '外す' : '卸下'}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right: Selected Item Inspector + Hero Stats */}
            <div className="stack-list">
              <div className="rpg-inspector-card">
                {selectedItem ? (
                  <>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem', marginBottom: '0.5rem' }}>
                      <ItemIcon id={selectedItem.id} size={28} />
                      <div>
                        <strong style={{ fontSize: '1.02rem' }}>{selectedItem.name}</strong>
                        <div className="panel-hint" style={{ margin: 0 }}>
                          {locale === 'en' ? `Owned: ×${selectedItem.qty}` : locale === 'ja' ? `所持数：×${selectedItem.qty}` : `持有數量：×${selectedItem.qty}`}
                        </div>
                      </div>
                    </div>
                    <p style={{ fontSize: '0.86rem', color: 'var(--text-1)', margin: '0.35rem 0 0.7rem' }}>
                      {selectedItem.detail}
                    </p>
                    {selectedItem.kind === 'equip' && selectedItem.slot && (
                      <button
                        type="button"
                        className={selectedItem.isEquipped ? 'btn-glass-sm' : 'btn-quest-accept'}
                        onClick={() =>
                          selectedItem.isEquipped && selectedItem.slot
                            ? onUnequip(selectedItem.slot)
                            : onEquip(selectedItem.id)
                        }
                      >
                        <span>
                          {selectedItem.isEquipped
                            ? locale === 'en'
                              ? 'Unequip'
                              : locale === 'ja'
                              ? '装備解除'
                              : '卸下裝備'
                            : locale === 'en'
                            ? 'Equip Gear'
                            : locale === 'ja'
                            ? '装備する'
                            : '立即穿戴'}
                        </span>
                      </button>
                    )}
                  </>
                ) : (
                  <p className="panel-hint">{locale === 'en' ? 'Bag is empty.' : '背包空空的。'}</p>
                )}
              </div>

              <div className="mini-stat-grid">
                <div className="mini-stat">
                  <span>ATK</span>
                  <strong className="mono">
                    {totalAtk} (+{gearAtk})
                  </strong>
                </div>
                <div className="mini-stat">
                  <span>DEF</span>
                  <strong className="mono">
                    {totalDef} (+{gearDef})
                  </strong>
                </div>
                <div className="mini-stat">
                  <span>{t.statGold}</span>
                  <strong className="mono" style={{ color: '#fde68a' }}>
                    {save.stats.gold} G
                  </strong>
                </div>
                <div className="mini-stat">
                  <span>{t.statFame}</span>
                  <strong className="mono">{save.stats.fame}</strong>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="inv-grid">
            <div>
              <h3 className="eyebrow-gold" style={{ marginBottom: '0.5rem' }}>
                <Home size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                {locale === 'en' ? 'Owned Houses Across 6 Towns' : locale === 'ja' ? '6都市の所有住居' : '六座城鎮所有房產'}
              </h3>
              <div className="stack-list">
                {TOWNS.map((tw) => {
                  const tier = save.ownedHouses?.[tw.id] ?? 0;
                  const def = HOUSE_TIERS.find((h) => h.tier === tier);
                  return (
                    <div key={tw.id} className="recipe-row">
                      <div>
                        <strong>{t.townNames[tw.id]}</strong>
                        <span>
                          {def
                            ? `Lv.${tier} ${def.name[locale]}`
                            : locale === 'en'
                            ? 'No house (Inn / Camp)'
                            : locale === 'ja'
                            ? '未所有（宿屋／野宿）'
                            : '未購屋（住旅館／露宿）'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div>
              <h3 className="eyebrow-gold" style={{ marginBottom: '0.5rem' }}>
                <Store size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                {locale === 'en' ? 'Localized Town Shops' : locale === 'ja' ? '各地の所有店舗' : '各地在地化店鋪總覽'}
              </h3>
              {openedTownShops.length === 0 ? (
                <p className="panel-hint">
                  {locale === 'en' ? 'No shop opened yet.' : locale === 'ja' ? 'まだ店舗を開業していません。' : '尚未於任何城鎮開設店鋪。'}
                </p>
              ) : (
                <div className="stack-list">
                  {openedTownShops.map((tw) => {
                    const st = save.shopsByTown[tw.id]!;
                    return (
                      <div key={tw.id} className="recipe-row">
                        <div>
                          <strong>
                            {t.townNames[tw.id]} · {st.name || t.shopTypeNames[st.type]}
                          </strong>
                          <span>
                            {st.ownership === 'owned'
                              ? locale === 'en'
                                ? 'Owned Land (0 Rent)'
                                : locale === 'ja'
                                ? '土地所有（家賃0）'
                                : '自有土地（免店租）'
                              : locale === 'en'
                              ? `Rented (${tw.shopRentDaily}G/day)`
                              : locale === 'ja'
                              ? `賃貸（${tw.shopRentDaily}G/日）`
                              : `租賃店面（${tw.shopRentDaily}G/天）`}{' '}
                            · {st.branches}/{tw.maxBranches} · Staff {st.staffCount}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
