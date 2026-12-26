import React from 'react';
import { Backpack } from 'lucide-react';
import { Locale, SaveState } from '../types';
import { Translations } from '../i18n';
import { getEffectiveCombatStats, HOUSE_TIERS } from '../data/gameData';

interface PlayerStatCardProps {
  t: Translations;
  locale: Locale;
  save: SaveState;
  onOpenInventory: () => void;
}

export const PlayerStatCard: React.FC<PlayerStatCardProps> = ({
  t,
  locale,
  save,
  onOpenInventory,
}) => {
  const localHouseTier = save.ownedHouses?.[save.town] ?? 0;
  const currentHouse = HOUSE_TIERS.find((h) => h.tier === localHouseTier);
  const { totalAtk, totalDef } = getEffectiveCombatStats(save);

  return (
    <aside className="glass-panel home-stat-card" data-testid="player-stat-card">
      <div className="stat-card-head">
        <img
          src={`./assets/portraits/${save.apostle}.webp`}
          alt={t.apostleNames[save.apostle]}
          className="stat-avatar"
        />
        <div style={{ minWidth: 0 }}>
          <strong className="stat-player-name">{save.playerName}</strong>
          <span className="stat-sub">
            {t.apostleNames[save.apostle]} · Lv.{save.stats.level} {t.classNames[save.classId]}
          </span>
        </div>
      </div>

      <div className="stat-bars">
        <div className="mini-bar-row">
          <span>{t.statStamina}</span>
          <div className="mini-bar">
            <div
              style={{
                width: `${Math.min(100, (save.stats.stamina / save.stats.maxStamina) * 100)}%`,
                background: '#34D399',
              }}
            />
          </div>
          <b>
            {save.stats.stamina}/{save.stats.maxStamina}
          </b>
        </div>
        <div className="mini-bar-row">
          <span>{t.statMood}</span>
          <div className="mini-bar">
            <div style={{ width: `${Math.min(100, save.stats.mood)}%`, background: '#F472B6' }} />
          </div>
          <b>{save.stats.mood}</b>
        </div>
        <div className="mini-bar-row">
          <span>{t.statFatigue}</span>
          <div className="mini-bar">
            <div
              style={{
                width: `${Math.min(100, save.stats.fatigue)}%`,
                background: save.stats.fatigue >= 85 ? '#EF4444' : '#FBBF24',
              }}
            />
          </div>
          <b>{save.stats.fatigue}</b>
        </div>
      </div>

      <div className="stat-grid-pills">
        <div className="stat-pill">
          <span>ATK / DEF</span>
          <strong>
            {totalAtk} / {totalDef}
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
        <div className="stat-pill gold" style={{ gridColumn: '1 / -1' }}>
          <span>{t.statGold}</span>
          <strong>{save.stats.gold} G</strong>
        </div>
      </div>

      <div className="stat-footer-meta">
        <span>
          {t.statHouse}:{' '}
          {currentHouse
            ? currentHouse.name[locale]
            : locale === 'en'
            ? 'None (Inn/Camp)'
            : locale === 'ja'
            ? '未所有（宿屋／野宿）'
            : '無房產（旅館／露宿）'}
        </span>
        <span>
          {t.statPotions}: ×{save.potions}
        </span>
      </div>

      <button
        type="button"
        className="btn-glass-sm"
        style={{ width: '100%', marginTop: '0.6rem' }}
        data-testid="statcard-open-bag-btn"
        onClick={onOpenInventory}
      >
        <Backpack size={14} />
        <span>
          {locale === 'en'
            ? 'Bag, Gear & Profile'
            : locale === 'ja'
            ? 'バッグ・装備・詳細'
            : '背包・裝備與角色詳情'}
        </span>
      </button>
    </aside>
  );
};
