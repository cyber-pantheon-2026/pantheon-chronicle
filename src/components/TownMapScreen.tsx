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
import { Locale, SaveState, ScreenMode, TownId } from '../types';
import { Translations } from '../i18n';
import { TOWNS } from '../data/gameData';

interface TownMapScreenProps {
  t: Translations;
  locale: Locale;
  save: SaveState;
  hopKey: number;
  onTapStandee: () => void;
  toast: string | null;
  onReturnHome: () => void;
  onOpenQuests: () => void;
  onNavigate: (screen: ScreenMode) => void;
  onTownStroll: () => void;
}

type PinKey = 'guild' | 'jobs' | 'shop' | 'market' | 'equip' | 'stroll' | 'gate';

const TOWN_PIN_COORDS: Record<TownId, Record<PinKey, [string, string]>> = {
  elven: {
    guild: ['41%', '28%'],
    market: ['61%', '22%'],
    equip: ['71%', '43%'],
    gate: ['88%', '39%'],
    shop: ['48%', '68%'],
    stroll: ['69%', '67%'],
    jobs: ['69%', '82%'],
  },
  dwarven: {
    guild: ['38%', '24%'],
    equip: ['65%', '30%'],
    gate: ['86%', '41%'],
    market: ['44%', '49%'],
    stroll: ['76%', '64%'],
    shop: ['51%', '74%'],
    jobs: ['72%', '82%'],
  },
  beastkin: {
    guild: ['40%', '24%'],
    gate: ['87%', '27%'],
    market: ['37%', '55%'],
    shop: ['58%', '49%'],
    equip: ['81%', '52%'],
    jobs: ['62%', '69%'],
    stroll: ['71%', '82%'],
  },
  meadow: {
    guild: ['42%', '26%'],
    market: ['62%', '25%'],
    equip: ['74%', '45%'],
    gate: ['88%', '36%'],
    shop: ['48%', '64%'],
    stroll: ['68%', '68%'],
    jobs: ['64%', '82%'],
  },
  frost: {
    guild: ['39%', '25%'],
    gate: ['86%', '30%'],
    market: ['42%', '54%'],
    shop: ['59%', '50%'],
    equip: ['79%', '54%'],
    jobs: ['61%', '72%'],
    stroll: ['74%', '82%'],
  },
  imperial: {
    guild: ['38%', '24%'],
    market: ['58%', '22%'],
    equip: ['74%', '36%'],
    gate: ['88%', '44%'],
    shop: ['48%', '66%'],
    stroll: ['68%', '66%'],
    jobs: ['66%', '83%'],
  },
};

interface MapPinDef {
  id: PinKey;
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
  hopKey,
  onTapStandee,
  toast,
  onReturnHome,
  onOpenQuests,
  onNavigate,
  onTownStroll,
}) => {
  const townDef = TOWNS.find((tw) => tw.id === save.town) || TOWNS[0];
  const mapBg = `url(${townDef.mapBg}), url(${townDef.bg})`;
  const coords = TOWN_PIN_COORDS[save.town] || TOWN_PIN_COORDS.elven;

  const pins: MapPinDef[] = [
    {
      id: 'guild',
      testId: 'pin-guild',
      x: coords.guild[0],
      y: coords.guild[1],
      label: t.townGuildTitle,
      icon: <Users size={18} />,
      onClick: () => onNavigate('facility_guild'),
    },
    {
      id: 'jobs',
      testId: 'pin-jobs',
      x: coords.jobs[0],
      y: coords.jobs[1],
      label: t.townJobsPin,
      icon: <Briefcase size={18} />,
      onClick: () => onNavigate('facility_jobs'),
    },
    {
      id: 'shop',
      testId: 'pin-shop',
      x: coords.shop[0],
      y: coords.shop[1],
      label: t.townShopTitle,
      icon: <Store size={18} />,
      onClick: () => onNavigate('facility_shop'),
    },
    {
      id: 'market',
      testId: 'pin-market',
      x: coords.market[0],
      y: coords.market[1],
      label: t.townMarketTitle,
      icon: <ShoppingBag size={18} />,
      onClick: () => onNavigate('facility_market'),
    },
    {
      id: 'equip',
      testId: 'pin-equip',
      x: coords.equip[0],
      y: coords.equip[1],
      label: t.townEquipTitle,
      icon: <Shield size={18} />,
      onClick: () => onNavigate('facility_equip'),
    },
    {
      id: 'stroll',
      testId: 'pin-stroll',
      x: coords.stroll[0],
      y: coords.stroll[1],
      label: t.townEventTitle,
      icon: <Footprints size={18} />,
      onClick: onTownStroll,
    },
    {
      id: 'gate',
      testId: 'pin-gate',
      x: coords.gate[0],
      y: coords.gate[1],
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

      {/* Left Side Visual Novel Large Interactive Standee */}
      <div className="town-map-standee-wrap">
        <button
          type="button"
          className="standee-tap-btn vn-standee-btn"
          onClick={onTapStandee}
          aria-label={t.apostleNames[save.apostle]}
          data-testid="town-standee-btn"
        >
          <img
            key={hopKey}
            src={`./assets/standees/${save.apostle}.webp`}
            alt={t.apostleNames[save.apostle]}
            className={`town-map-standee breathing-standee${hopKey > 0 ? ' standee-hop' : ''}`}
          />
        </button>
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
