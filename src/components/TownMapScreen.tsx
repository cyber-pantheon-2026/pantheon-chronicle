import React from 'react';
import {
  ArrowLeft,
  Briefcase,
  Compass,
  Footprints,
  ScrollText,
  Shield,
  ShoppingBag,
  Store,
  Users,
} from 'lucide-react';
import { Locale, SaveState, ScreenMode } from '../types';
import { Translations } from '../i18n';
import { TOWNS } from '../data/gameData';

interface TownMapScreenProps {
  t: Translations;
  locale: Locale;
  save: SaveState;
  toast: string | null;
  onReturnHome: () => void;
  onOpenQuests: () => void;
  onNavigate: (screen: ScreenMode) => void;
  onTownStroll: () => void;
}

interface MapPinDef {
  id: string;
  testId: string;
  x: string;
  y: string;
  label: string;
  accent?: boolean;
  icon: React.ReactNode;
  onClick: () => void;
}

export const TownMapScreen: React.FC<TownMapScreenProps> = ({
  t,
  save,
  toast,
  onReturnHome,
  onOpenQuests,
  onNavigate,
  onTownStroll,
}) => {
  const townDef = TOWNS.find((tw) => tw.id === save.town) || TOWNS[0];
  const mapBg = `url(./assets/backgrounds/map_${save.town}.webp), url(${townDef.bg})`;

  const pins: MapPinDef[] = [
    {
      id: 'guild',
      testId: 'pin-guild',
      x: '42%',
      y: '24%',
      label: t.townGuildTitle,
      icon: <Users size={18} />,
      onClick: () => onNavigate('facility_guild'),
    },
    {
      id: 'jobs',
      testId: 'pin-jobs',
      x: '65%',
      y: '22%',
      label: t.townJobsPin,
      icon: <Briefcase size={18} />,
      onClick: () => onNavigate('facility_jobs'),
    },
    {
      id: 'shop',
      testId: 'pin-shop',
      x: '46%',
      y: '50%',
      label: t.townShopTitle,
      icon: <Store size={18} />,
      onClick: () => onNavigate('facility_shop'),
    },
    {
      id: 'market',
      testId: 'pin-market',
      x: '71%',
      y: '48%',
      label: t.townMarketTitle,
      icon: <ShoppingBag size={18} />,
      onClick: () => onNavigate('facility_market'),
    },
    {
      id: 'equip',
      testId: 'pin-equip',
      x: '56%',
      y: '72%',
      label: t.townEquipTitle,
      icon: <Shield size={18} />,
      onClick: () => onNavigate('facility_equip'),
    },
    {
      id: 'stroll',
      testId: 'pin-stroll',
      x: '36%',
      y: '74%',
      label: t.townEventTitle,
      icon: <Footprints size={18} />,
      onClick: onTownStroll,
    },
    {
      id: 'gate',
      testId: 'pin-gate',
      x: '83%',
      y: '74%',
      label: t.townGatePin,
      accent: true,
      icon: <Compass size={18} />,
      onClick: () => onNavigate('outskirts'),
    },
  ];

  return (
    <section className={`town-map-stage time-${save.timeOfDay}`} data-testid="town-screen">
      <div
        className="stage-backdrop-layer is-active"
        style={{ backgroundImage: mapBg }}
        aria-hidden="true"
      />
      <div className="time-tint-overlay" aria-hidden="true" />
      <div className="stage-vignette" aria-hidden="true" />

      {/* Top-Left Return Home + Town Status Pill */}
      <div className="scene-top-bar">
        <button
          type="button"
          className="btn-glass-top"
          data-testid="return-home-btn"
          onClick={onReturnHome}
        >
          <ArrowLeft size={16} />
          <span>{t.townReturnHome}</span>
        </button>

        <div className="glass-pill town-status-pill">
          <strong className="eyebrow-gold" style={{ marginRight: '0.35rem' }}>
            {t.townNames[save.town]}
          </strong>
          <span>
            {t.statGold}: <b>{save.stats.gold} G</b>
          </span>
          <span>
            {t.statClass}: <b>{t.classNames[save.classId]}</b>
          </span>
          <span>
            {t.statFame}: <b>{save.stats.fame}</b>
          </span>
        </div>

        <button
          type="button"
          className="btn-glass-top"
          data-testid="town-open-quests-btn"
          onClick={onOpenQuests}
        >
          <ScrollText size={15} />
          <span>{t.homeQuestsBtn}</span>
        </button>
      </div>

      {/* Left Side Large Breathing Standee (22-28% width, grounded!) */}
      <div className="town-map-standee-wrap">
        <img
          src={`./assets/standees/${save.apostle}.webp`}
          alt={t.apostleNames[save.apostle]}
          className="town-map-standee breathing-standee"
        />
      </div>

      {/* Interactive Glowing Map Pins Layer (Desktop positioned / Mobile clean grid) */}
      <div className="town-pins-layer" data-testid="town-pins-layer">
        {pins.map((pin) => (
          <button
            key={pin.id}
            type="button"
            data-testid={pin.testId}
            className={`map-pin-btn${pin.accent ? ' is-gate' : ''}`}
            style={{ '--pin-x': pin.x, '--pin-y': pin.y } as React.CSSProperties}
            onClick={pin.onClick}
          >
            <span className="map-pin-orb">{pin.icon}</span>
            <span className="map-pin-label">{pin.label}</span>
          </button>
        ))}
      </div>

      {toast && <div className="scene-floating-toast">{toast}</div>}
    </section>
  );
};
