import React from 'react';
import {
  ArrowLeft,
  BookOpen,
  Briefcase,
  Church,
  Compass,
  EyeOff,
  Fish,
  Footprints,
  Orbit,
  Package,
  ScrollText,
  Shield,
  ShoppingBag,
  Store,
  Swords,
  Users,
  Wheat,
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
    guild: ['44%', '28%'],
    market: ['62%', '22%'],
    equip: ['73%', '43%'],
    gate: ['88%', '39%'],
    shop: ['48%', '68%'],
    stroll: ['69%', '67%'],
    jobs: ['69%', '82%'],
  },
  dwarven: {
    guild: ['44%', '24%'],
    equip: ['66%', '30%'],
    gate: ['86%', '41%'],
    market: ['45%', '49%'],
    stroll: ['76%', '64%'],
    shop: ['51%', '74%'],
    jobs: ['72%', '82%'],
  },
  beastkin: {
    guild: ['44%', '24%'],
    gate: ['87%', '27%'],
    market: ['44%', '54%'],
    shop: ['60%', '49%'],
    equip: ['74%', '46%'],
    jobs: ['62%', '69%'],
    stroll: ['71%', '82%'],
  },
  meadow: {
    guild: ['44%', '26%'],
    market: ['62%', '25%'],
    equip: ['74%', '45%'],
    gate: ['88%', '36%'],
    shop: ['48%', '64%'],
    stroll: ['68%', '68%'],
    jobs: ['64%', '82%'],
  },
  frost: {
    guild: ['44%', '25%'],
    gate: ['86%', '30%'],
    market: ['44%', '54%'],
    shop: ['60%', '50%'],
    equip: ['79%', '54%'],
    jobs: ['61%', '72%'],
    stroll: ['74%', '82%'],
  },
  imperial: {
    guild: ['44%', '26%'],
    market: ['66%', '22%'],
    equip: ['75%', '37%'],
    gate: ['89%', '45%'],
    shop: ['50%', '64%'],
    stroll: ['69%', '66%'],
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
  locale,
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
      label: townDef.isCoastal
        ? locale === 'en'
          ? 'Harbor Fish Market'
          : locale === 'ja'
          ? '海港の魚市場'
          : '海港漁市'
        : t.townMarketTitle,
      icon: townDef.isCoastal ? <Fish size={18} /> : <ShoppingBag size={18} />,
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

  // v4 Additional Contextual Landmarks
  const extraPins: Array<{
    key: string;
    testId: string;
    x: string;
    y: string;
    label: string;
    accent?: boolean;
    icon: React.ReactNode;
    onClick: () => void;
  }> = [
    {
      key: 'general',
      testId: 'pin-general',
      x: '56%',
      y: '38%',
      label: locale === 'en' ? 'General Store' : locale === 'ja' ? '雑貨屋' : '城鎮雜貨店',
      icon: <Package size={17} />,
      onClick: () => onNavigate('facility_general'),
    },
  ];

  if (townDef.scale === 'small') {
    extraPins.push({
      key: 'manor',
      testId: 'pin-manor',
      x: '82%',
      y: '68%',
      label: locale === 'en' ? 'Suburban Manor' : locale === 'ja' ? '郊外農園' : '鎮郊莊園農地',
      icon: <Wheat size={17} />,
      onClick: () => onNavigate('facility_manor'),
    });
  }

  if (townDef.isCoastal) {
    extraPins.push({
      key: 'fishing',
      testId: 'pin-fishing',
      x: '88%',
      y: '55%',
      label: locale === 'en' ? 'Coastal Fishing Pier' : locale === 'ja' ? '海辺の釣り場' : '海濱釣魚點',
      icon: <Fish size={17} />,
      onClick: () => onNavigate('facility_fishing'),
    });
  }

  // Grand City (imperial) exclusive / rotating landmarks
  if (townDef.scale === 'city') {
    extraPins.push(
      {
        key: 'cathedral',
        testId: 'pin-cathedral',
        x: '54%',
        y: '16%',
        label: locale === 'en' ? 'Starlight Cathedral' : locale === 'ja' ? '星輝大聖堂' : '星輝大教堂',
        icon: <Church size={17} />,
        onClick: () => onNavigate('facility_cathedral'),
      },
      {
        key: 'library',
        testId: 'pin-library',
        x: '44%',
        y: '45%',
        label: locale === 'en' ? 'Royal Library' : locale === 'ja' ? '王立図書館' : '王立圖書館',
        icon: <BookOpen size={17} />,
        onClick: () => onNavigate('facility_library'),
      },
      {
        key: 'portal',
        testId: 'pin-portal',
        x: '84%',
        y: '24%',
        label: locale === 'en' ? 'Astral Warp Gate' : locale === 'ja' ? '星界転移陣' : '星界傳送陣',
        accent: true,
        icon: <Orbit size={17} />,
        onClick: () => onNavigate('facility_portal'),
      },
      {
        key: 'barracks',
        testId: 'pin-barracks',
        x: '83%',
        y: '62%',
        label: locale === 'en' ? 'Imperial Barracks' : locale === 'ja' ? '王城兵舎' : '王城軍營',
        icon: <Swords size={17} />,
        onClick: () => onNavigate('facility_barracks'),
      }
    );
  }

  // Black Market / Shady Shop: always present in Grand City & frontier/high-danger towns; rare pop-up (every 5th day) in peaceful starter towns
  const showBlackMarket =
    townDef.scale === 'city' ||
    townDef.country !== 'aurora' ||
    save.day % 5 === 0;
  if (showBlackMarket) {
    extraPins.push({
      key: 'blackmarket',
      testId: 'pin-blackmarket',
      x: '46%',
      y: '80%',
      label: locale === 'en' ? 'Shady Black Market' : locale === 'ja' ? '裏路地の闇店' : '暗巷黑店',
      icon: <EyeOff size={17} />,
      onClick: () => onNavigate('facility_blackmarket'),
    });
  }

  const allPins = [...pins, ...extraPins];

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
        {allPins.map((pin) => (
          <button
            key={'id' in pin ? pin.id : pin.key}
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
