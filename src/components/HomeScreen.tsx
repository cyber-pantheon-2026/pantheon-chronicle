import React, { useState } from 'react';
import {
  Coffee,
  Compass,
  Home as HomeIcon,
  Image as ImageIcon,
  ScrollText,
  Sparkles,
} from 'lucide-react';
import { Locale, SaveState } from '../types';
import { Translations } from '../i18n';
import { APOSTLES, HOUSE_TIERS } from '../data/gameData';
import { MAIN_QUESTS } from '../data/quests';

interface HomeScreenProps {
  t: Translations;
  locale: Locale;
  save: SaveState;
  onRest: () => void;
  onUpgradeHouse: () => void;
  onOpenQuests: () => void;
  onOpenCg: () => void;
  onGoTown: () => void;
  toast: string | null;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  t,
  locale,
  save,
  onRest,
  onUpgradeHouse,
  onOpenQuests,
  onOpenCg,
  onGoTown,
  toast,
}) => {
  const [chatIdx, setChatIdx] = useState(0);
  const [chatOpen, setChatOpen] = useState(true);

  const apostleDef = APOSTLES.find((a) => a.id === save.apostle) || APOSTLES[0];
  const lines = apostleDef.chatLines[locale];
  const currentHouse = HOUSE_TIERS.find((h) => h.tier === save.houseTier) || HOUSE_TIERS[0];
  const nextHouse = HOUSE_TIERS.find((h) => h.tier === save.houseTier + 1) || null;

  const activeMainCount = save.mainQuestIndex < MAIN_QUESTS.length ? 1 : 0;
  const activeSideCount = save.acceptedSideQuests.filter((id) => !save.claimedSideQuests.includes(id)).length;

  const handleTapStandee = () => {
    setChatIdx((prev) => (prev + 1) % lines.length);
    setChatOpen(true);
  };

  return (
    <section className={`scene-stage home-stage time-${save.timeOfDay}`} data-testid="home-screen">
      <div
        className="stage-backdrop-layer is-active"
        style={{ backgroundImage: 'url(./assets/backgrounds/home_room.webp)' }}
        aria-hidden="true"
      />
      <div className="time-tint-overlay" aria-hidden="true" />
      <div className="stage-vignette" aria-hidden="true" />

      {/* Left Compact Translucent Stat Card */}
      <aside className="glass-panel home-stat-card">
        <div className="stat-card-head">
          <img
            src={`./assets/portraits/${save.apostle}.webp`}
            alt={t.apostleNames[save.apostle]}
            className="stat-avatar"
          />
          <div>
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
                  background: save.stats.fatigue > 75 ? '#EF4444' : '#FBBF24',
                }}
              />
            </div>
            <b>{save.stats.fatigue}</b>
          </div>
        </div>

        <div className="stat-grid-pills">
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

        <div className="stat-footer-meta">
          <span>
            {t.statHouse}: {currentHouse.name[locale]}
          </span>
          <span>
            {t.statPotions}: ×{save.potions}
          </span>
        </div>
      </aside>

      {/* Center Large Grounded Breathing Standee (NO tap hint pill!) */}
      <div className="home-center-stage">
        {chatOpen && (
          <div className="home-speech-bubble" data-testid="home-speech-bubble">
            <Sparkles size={14} />
            <span>{lines[chatIdx]}</span>
          </div>
        )}
        <button
          type="button"
          className="standee-tap-btn"
          onClick={handleTapStandee}
          aria-label={t.apostleNames[save.apostle]}
          data-testid="home-standee-btn"
        >
          <img
            src={`./assets/standees/${save.apostle}.webp`}
            alt={t.apostleNames[save.apostle]}
            className="home-standee breathing-standee"
          />
        </button>
      </div>

      {/* Right Streamlined Command Deck (Jobs moved to Town Job Board!) */}
      <aside className="glass-panel home-command-deck">
        <button
          type="button"
          className="btn-gold-lg go-town-cta"
          data-testid="go-town-btn"
          onClick={onGoTown}
        >
          <Compass size={18} />
          <span>{t.homeGoTownBtn}</span>
        </button>

        <button
          type="button"
          className="btn-glass-lg"
          data-testid="home-rest-btn"
          onClick={onRest}
        >
          <Coffee size={16} />
          <span>{t.homeRestBtn}</span>
        </button>

        <button
          type="button"
          className="btn-glass-lg"
          data-testid="home-upgrade-house-btn"
          disabled={!nextHouse}
          onClick={onUpgradeHouse}
        >
          <HomeIcon size={16} />
          <span>{nextHouse ? `${t.homeUpgradeHouse} (${nextHouse.cost}G)` : t.homeHouseMax}</span>
        </button>

        <button
          type="button"
          className="btn-glass-lg"
          data-testid="open-quests-btn"
          onClick={onOpenQuests}
        >
          <ScrollText size={16} />
          <span>
            {t.homeQuestsBtn} ({activeMainCount + activeSideCount})
          </span>
        </button>

        <button
          type="button"
          className="btn-glass-lg"
          data-testid="open-cg-btn"
          onClick={onOpenCg}
        >
          <ImageIcon size={16} />
          <span>
            {t.homeCgBtn} ({save.unlockedCgs.length}/4)
          </span>
        </button>

        {toast && <div className="toast-inline">{toast}</div>}
      </aside>
    </section>
  );
};
