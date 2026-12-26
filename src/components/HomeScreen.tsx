import React from 'react';
import {
  BedDouble,
  Compass,
  Dumbbell,
  FlaskConical,
  Home as HomeIcon,
  Image as ImageIcon,
  Moon,
  ScrollText,
  Tent,
  Utensils,
} from 'lucide-react';
import { Locale, SaveState } from '../types';
import { Translations } from '../i18n';
import { HOUSE_TIERS, TOWNS } from '../data/gameData';
import { MAIN_QUESTS } from '../data/quests';
import { PlayerStatCard } from './PlayerStatCard';

interface HomeScreenProps {
  t: Translations;
  locale: Locale;
  save: SaveState;
  hopKey: number;
  onTapStandee: () => void;
  onSleepHome: () => void;
  onSleepInn: () => void;
  onCampOutdoors: () => void;
  onBuyOrUpgradeHouse: () => void;
  onHomeActivity: (kind: 'cook' | 'train' | 'alchemy') => void;
  onOpenInventory: () => void;
  onOpenQuests: () => void;
  onOpenCg: () => void;
  onGoTown: () => void;
  toast: string | null;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  t,
  locale,
  save,
  hopKey,
  onTapStandee,
  onSleepHome,
  onSleepInn,
  onCampOutdoors,
  onBuyOrUpgradeHouse,
  onHomeActivity,
  onOpenInventory,
  onOpenQuests,
  onOpenCg,
  onGoTown,
  toast,
}) => {
  const townDef = TOWNS.find((tw) => tw.id === save.town) || TOWNS[0];
  const localTier = save.ownedHouses?.[save.town] ?? 0;
  const nextTier = HOUSE_TIERS.find((h) => h.tier === localTier + 1) || null;
  const isNight = save.timeOfDay === 'night';
  const isOverworked = save.stats.fatigue >= 85;

  const activeMainCount = save.mainQuestIndex < MAIN_QUESTS.length ? 1 : 0;
  const activeSideCount = save.acceptedSideQuests.filter((id) => !save.claimedSideQuests.includes(id)).length;

  return (
    <section className={`scene-stage home-stage time-${save.timeOfDay}`} data-testid="home-screen">
      <div
        className="stage-backdrop-layer is-active"
        style={{ backgroundImage: 'url(./assets/backgrounds/home_room.webp)' }}
        aria-hidden="true"
      />
      <div className="time-tint-overlay" aria-hidden="true" />
      <div className="stage-vignette" aria-hidden="true" />

      {/* Left Compact Stat Card */}
      <PlayerStatCard t={t} locale={locale} save={save} onOpenInventory={onOpenInventory} />

      {/* Center Large Grounded Breathing Standee */}
      <div className="home-center-stage">
        <button
          type="button"
          className="standee-tap-btn"
          onClick={onTapStandee}
          aria-label={t.apostleNames[save.apostle]}
          data-testid="home-standee-btn"
        >
          <img
            key={hopKey}
            src={`./assets/standees/${save.apostle}.webp`}
            alt={t.apostleNames[save.apostle]}
            className={`home-standee breathing-standee${hopKey > 0 ? ' standee-hop' : ''}`}
          />
        </button>
      </div>

      {/* Right Command Deck */}
      <aside className="glass-panel home-command-deck">
        {(isNight || isOverworked) && (
          <div className="curfew-banner" data-testid="curfew-banner">
            <Moon size={15} />
            <span>
              {locale === 'en'
                ? 'Nightfall or exhaustion! Sleep to recover until next morning.'
                : locale === 'ja'
                ? '夜更け・または疲労限界！翌朝まで休んで回復しましょう。'
                : '夜深或疲勞過高！請先睡覺休息至隔日清晨。'}
            </span>
          </div>
        )}

        <button
          type="button"
          className="btn-gold-lg go-town-cta"
          data-testid="go-town-btn"
          disabled={isNight}
          onClick={onGoTown}
        >
          <Compass size={18} />
          <span>{t.homeGoTownBtn}</span>
        </button>

        {localTier > 0 ? (
          <>
            <button
              type="button"
              className="btn-glass-lg"
              data-testid="home-rest-btn"
              onClick={onSleepHome}
            >
              <BedDouble size={16} />
              <span>
                {locale === 'en'
                  ? 'Sleep Until Morning'
                  : locale === 'ja'
                  ? '自宅ベッドで翌朝まで就寝'
                  : '回房睡覺（隔日清晨）'}
              </span>
            </button>

            {/* House-Tier Exclusive Amenities */}
            {localTier >= 2 && (
              <button
                type="button"
                className="btn-glass-sm"
                disabled={isNight || isOverworked}
                onClick={() => onHomeActivity('cook')}
              >
                <Utensils size={14} />
                <span>{locale === 'en' ? 'Home Cooking (+Mood/Charm)' : locale === 'ja' ? '自宅料理（機嫌・魅力UP）' : '居家烹飪做菜（心情＋魅力）'}</span>
              </button>
            )}
            {localTier >= 3 && (
              <button
                type="button"
                className="btn-glass-sm"
                disabled={isNight || isOverworked}
                onClick={() => onHomeActivity('train')}
              >
                <Dumbbell size={14} />
                <span>{locale === 'en' ? 'Private Training (+ATK/DEF)' : locale === 'ja' ? '個人訓練場（ATK・DEF）' : '個人訓練場（ATK＋DEF）'}</span>
              </button>
            )}
            {localTier >= 4 && (
              <button
                type="button"
                className="btn-glass-sm"
                disabled={isNight || isOverworked}
                onClick={() => onHomeActivity('alchemy')}
              >
                <FlaskConical size={14} />
                <span>{locale === 'en' ? 'Alchemy Lab (+2 Potions)' : locale === 'ja' ? '錬金術ラボ（回復薬×2）' : '鍊金術實驗室（免費煉藥）'}</span>
              </button>
            )}
          </>
        ) : (
          <>
            <button
              type="button"
              className="btn-glass-lg"
              data-testid="inn-sleep-btn"
              onClick={onSleepInn}
            >
              <BedDouble size={16} />
              <span>
                {locale === 'en'
                  ? `Stay at Inn (${townDef.innCost}G)`
                  : locale === 'ja'
                  ? `宿屋に宿泊（${townDef.innCost}G）`
                  : `旅館住宿至清晨（${townDef.innCost}G）`}
              </span>
            </button>
            <button
              type="button"
              className="btn-glass-lg"
              data-testid="camp-outdoors-btn"
              onClick={onCampOutdoors}
            >
              <Tent size={16} />
              <span>
                {locale === 'en'
                  ? 'Camp Outdoors (Free · Risky)'
                  : locale === 'ja'
                  ? '野外で野宿（無料・危険）'
                  : '野外露宿（免費・不消疲勞且危險）'}
              </span>
            </button>
          </>
        )}

        <button
          type="button"
          className="btn-glass-lg"
          data-testid="home-upgrade-house-btn"
          disabled={!nextTier}
          onClick={onBuyOrUpgradeHouse}
        >
          <HomeIcon size={16} />
          <span>
            {nextTier
              ? localTier === 0
                ? `${locale === 'en' ? 'Buy House' : locale === 'ja' ? '家を購入' : '在此城買房'} (${nextTier.cost}G)`
                : `${t.homeUpgradeHouse} (${nextTier.cost}G)`
              : t.homeHouseMax}
          </span>
        </button>

        <div className="home-utility-row">
          <button
            type="button"
            className="btn-glass-sm"
            data-testid="open-quests-btn"
            onClick={onOpenQuests}
          >
            <ScrollText size={14} />
            <span>
              {t.homeQuestsBtn} ({activeMainCount + activeSideCount})
            </span>
          </button>
          <button
            type="button"
            className="btn-glass-sm"
            data-testid="open-cg-btn"
            onClick={onOpenCg}
          >
            <ImageIcon size={14} />
            <span>
              {t.homeCgBtn} ({save.unlockedCgs.length}/4)
            </span>
          </button>
        </div>

        {toast && <div className="toast-inline">{toast}</div>}
      </aside>
    </section>
  );
};
