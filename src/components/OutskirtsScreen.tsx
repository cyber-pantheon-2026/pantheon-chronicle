import React from 'react';
import { ArrowLeft, Compass, FlaskConical, Shield, Swords, Users } from 'lucide-react';
import { Locale, SaveState } from '../types';
import { Translations } from '../i18n';
import { TOWNS } from '../data/gameData';

interface OutskirtsScreenProps {
  t: Translations;
  locale: Locale;
  save: SaveState;
  hopKey: number;
  onTapStandee: () => void;
  toast: string | null;
  onBackToTownMap: () => void;
  onEnterDungeon: () => void;
  onExploreWilderness: () => void;
}

export const OutskirtsScreen: React.FC<OutskirtsScreenProps> = ({
  t,
  save,
  hopKey,
  onTapStandee,
  toast,
  onBackToTownMap,
  onEnterDungeon,
  onExploreWilderness,
}) => {
  const townDef = TOWNS.find((tw) => tw.id === save.town) || TOWNS[0];
  const bg = `url(./assets/backgrounds/outskirts_gate.webp), url(${townDef.bg})`;

  return (
    <section className={`facility-stage time-${save.timeOfDay}`} data-testid="outskirts-screen">
      <div className="stage-backdrop-layer is-active" style={{ backgroundImage: bg }} aria-hidden="true" />
      <div className="time-tint-overlay" aria-hidden="true" />
      <div className="stage-vignette" aria-hidden="true" />

      {/* Top-Left Return to Town Map */}
      <div className="scene-top-bar">
        <button
          type="button"
          className="btn-glass-top"
          data-testid="outskirts-back-btn"
          onClick={onBackToTownMap}
        >
          <ArrowLeft size={16} />
          <span>{t.townBackMap}</span>
        </button>

        <div className="glass-pill town-status-pill">
          <span>
            ATK <b>{save.stats.atk}</b>
          </span>
          <span>
            DEF <b>{save.stats.def}</b>
          </span>
          <span>
            <FlaskConical size={13} style={{ verticalAlign: 'middle' }} /> ×<b>{save.potions}</b>
          </span>
        </div>
      </div>

      <div className="facility-body-grid">
        <div className="facility-standee-col">
          <button
            type="button"
            className="standee-tap-btn vn-standee-btn"
            onClick={onTapStandee}
            aria-label={t.apostleNames[save.apostle]}
            data-testid="outskirts-standee-btn"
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
            <Compass size={22} className="fac-icon" />
            <div>
              <h1 className="modal-title">{t.outskirtsTitle}</h1>
              <p className="modal-desc" style={{ margin: '0.2rem 0 0' }}>
                {t.outskirtsDesc}
              </p>
            </div>
          </div>

          <div className="outskirts-party-box">
            <strong style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.88rem' }}>
              <Users size={15} />
              {t.outskirtsPartyReady}
            </strong>
            <div className="roster-strip" style={{ marginTop: '0.5rem' }}>
              <span className="roster-chip">
                {save.playerName} ({t.classNames[save.classId]})
              </span>
              {save.party.map((ally) => (
                <span key={ally.id} className="roster-chip">
                  {ally.name} ({t.classNames[ally.classId]})
                </span>
              ))}
            </div>
          </div>

          <div className="outskirts-actions">
            <button
              type="button"
              className="btn-crimson-lg"
              data-testid="enter-dungeon-btn"
              onClick={onEnterDungeon}
            >
              <Swords size={18} />
              <span>{t.townEnterDungeon}</span>
            </button>

            <button
              type="button"
              className="btn-glass-lg"
              data-testid="outskirts-explore-btn"
              onClick={onExploreWilderness}
            >
              <Shield size={16} />
              <span>{t.outskirtsExploreBtn}</span>
            </button>
            <p className="modal-hint" style={{ margin: 0 }}>
              {t.outskirtsExploreDesc}
            </p>
          </div>

          {toast && <div className="toast-inline" style={{ marginTop: '0.8rem' }}>{toast}</div>}
        </div>
      </div>
    </section>
  );
};
