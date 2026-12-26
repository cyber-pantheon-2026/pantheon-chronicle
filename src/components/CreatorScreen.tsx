import React, { useState } from 'react';
import { Compass, Dices, Sparkles, UserCheck } from 'lucide-react';
import { ApostleId, Locale, TownId } from '../types';
import { Translations } from '../i18n';
import { APOSTLES, RANDOM_NAMES, TOWNS } from '../data/gameData';

interface CreatorScreenProps {
  t: Translations;
  locale: Locale;
  onStart: (playerName: string, apostle: ApostleId, town: TownId) => void;
}

export const CreatorScreen: React.FC<CreatorScreenProps> = ({ t, locale, onStart }) => {
  const [apostle, setApostle] = useState<ApostleId>('gemini');
  const [town, setTown] = useState<TownId>('elven');
  const [playerName, setPlayerName] = useState<string>(() => RANDOM_NAMES[locale][0]);

  const activeApostle = APOSTLES.find((a) => a.id === apostle) || APOSTLES[0];
  const activeTown = TOWNS.find((tw) => tw.id === town) || TOWNS[0];

  const handleRandomName = () => {
    const pool = RANDOM_NAMES[locale];
    const next = pool[Math.floor(Math.random() * pool.length)];
    setPlayerName(next);
  };

  return (
    <section className="creator-stage" data-testid="creator-screen">
      {/* Full-bleed cross-fading town backdrop */}
      {TOWNS.map((tw) => (
        <div
          key={tw.id}
          className={`stage-backdrop-layer${tw.id === town ? ' is-active' : ''}`}
          style={{ backgroundImage: `url(${tw.bg})` }}
          aria-hidden="true"
        />
      ))}
      <div className="stage-vignette" aria-hidden="true" />

      {/* Left Floating Glass Panel: Choose Apostle */}
      <aside className="glass-panel creator-panel-left">
        <div className="panel-heading">
          <Sparkles size={16} />
          <span>{t.creatorChooseApostle}</span>
        </div>
        <div className="apostle-list">
          {APOSTLES.map((ap) => (
            <button
              key={ap.id}
              type="button"
              data-testid={`pick-apostle-${ap.id}`}
              className={`apostle-choice${ap.id === apostle ? ' active' : ''}`}
              onClick={() => setApostle(ap.id)}
            >
              <img
                src={`./assets/portraits/${ap.id}.webp`}
                alt={t.apostleNames[ap.id]}
                className="apostle-thumb"
              />
              <div className="apostle-meta">
                <strong>{t.apostleNames[ap.id]}</strong>
                <span>{ap.title[locale]}</span>
              </div>
            </button>
          ))}
        </div>
      </aside>

      {/* Center Breathing Standee (Aura Kingdom Hero Showcase) */}
      <div className="creator-center-hero">
        <div className="hero-aura-ring" style={{ borderColor: activeApostle.accent }} aria-hidden="true" />
        <img
          key={apostle}
          src={`./assets/standees/${apostle}.webp`}
          alt={t.apostleNames[apostle]}
          className="creator-standee breathing-standee"
          data-testid="creator-standee"
        />
        <div className="creator-hero-plate">
          <span className="hero-plate-badge" style={{ color: activeApostle.accent }}>
            {activeApostle.title[locale]}
          </span>
          <h2 className="hero-plate-name">{t.apostleNames[apostle]}</h2>
          <p className="hero-plate-lore">{activeApostle.lore[locale]}</p>
        </div>
      </div>

      {/* Right Floating Glass Panel: Name + Randomizer + Starting Town */}
      <aside className="glass-panel creator-panel-right">
        <div className="panel-heading">
          <Compass size={16} />
          <span>{t.creatorIdentityTitle}</span>
        </div>

        <label className="field-block">
          <span className="field-label">{t.creatorNameLabel}</span>
          <div className="name-input-row">
            <input
              type="text"
              value={playerName}
              maxLength={18}
              placeholder={t.creatorNamePlaceholder}
              onChange={(e) => setPlayerName(e.target.value)}
              data-testid="creator-name-input"
            />
            <button
              type="button"
              className="btn-glass-sm"
              onClick={handleRandomName}
              title={t.creatorRandomName}
              data-testid="creator-random-name"
            >
              <Dices size={15} />
              <span>{t.creatorRandomName}</span>
            </button>
          </div>
        </label>

        <div className="field-block">
          <span className="field-label">{t.creatorChooseTown}</span>
          <div className="town-choice-list">
            {TOWNS.filter((tw) => tw.isStarter).map((tw) => (
              <button
                key={tw.id}
                type="button"
                data-testid={`pick-town-${tw.id}`}
                className={`town-choice${tw.id === town ? ' active' : ''}`}
                onClick={() => setTown(tw.id)}
              >
                <strong>{t.townNames[tw.id]}</strong>
                <span>{tw.desc[locale]}</span>
              </button>
            ))}
          </div>
        </div>

        <p className="creator-class-note">{t.creatorClassNote}</p>

        <button
          type="button"
          className="btn-gold-lg"
          data-testid="creator-start-btn"
          onClick={() => onStart(playerName, apostle, town)}
        >
          <UserCheck size={17} />
          <span>{t.creatorStartBtn}</span>
        </button>
      </aside>
    </section>
  );
};
