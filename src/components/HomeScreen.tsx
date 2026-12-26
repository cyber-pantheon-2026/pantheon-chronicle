import React, { useState } from 'react';
import {
  Briefcase,
  CheckCircle2,
  Coffee,
  Compass,
  Home as HomeIcon,
  Image as ImageIcon,
  ScrollText,
  Sparkles,
  X,
} from 'lucide-react';
import { Locale, SaveState } from '../types';
import { Translations } from '../i18n';
import { APOSTLES, HOUSE_TIERS, JobDef, JOBS } from '../data/gameData';

interface HomeScreenProps {
  t: Translations;
  locale: Locale;
  save: SaveState;
  onRunJob: (job: JobDef) => void;
  onRest: () => void;
  onUpgradeHouse: () => void;
  onOpenCg: () => void;
  onGoTown: () => void;
  toast: string | null;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  t,
  locale,
  save,
  onRunJob,
  onRest,
  onUpgradeHouse,
  onOpenCg,
  onGoTown,
  toast,
}) => {
  const [chatIdx, setChatIdx] = useState(0);
  const [chatOpen, setChatOpen] = useState(true);
  const [questsOpen, setQuestsOpen] = useState(false);

  const apostleDef = APOSTLES.find((a) => a.id === save.apostle) || APOSTLES[0];
  const lines = apostleDef.chatLines[locale];
  const currentHouse = HOUSE_TIERS.find((h) => h.tier === save.houseTier) || HOUSE_TIERS[0];
  const nextHouse = HOUSE_TIERS.find((h) => h.tier === save.houseTier + 1) || null;

  const quests = [
    {
      id: 'q_job',
      done: save.jobsCompleted >= 1,
      label:
        locale === 'en'
          ? 'Complete 1 Part-Time Job at Home'
          : locale === 'ja'
          ? '自宅でアルバイトを1回達成する'
          : '在自宅完成 1 次外出打工行程',
    },
    {
      id: 'q_class',
      done: save.classId !== 'unassigned',
      label:
        locale === 'en'
          ? 'Visit the Town Guild and take your first Class Oath (Unlocks CG 02)'
          : locale === 'ja'
          ? '街の冒険者ギルドで最初の職業誓約を行う（CG 02 解放）'
          : '前往城鎮「冒險者公會」宣誓職業（解鎖事件 CG 02）',
    },
    {
      id: 'q_shop',
      done: save.shop.opened,
      label:
        locale === 'en'
          ? 'Open your own Shop in Town (Unlocks CG 01)'
          : locale === 'ja'
          ? '街でマイショップを開店する（CG 01 解放）'
          : '在城鎮創立你的第一間店鋪（解鎖事件 CG 01）',
    },
    {
      id: 'q_dungeon',
      done: save.dungeonsCleared >= 1,
      label:
        locale === 'en'
          ? 'Clear all 3 waves in the 2.5D Dungeon (Unlocks CG 04)'
          : locale === 'ja'
          ? '2.5Dダンジョンの全3ウェーブを制覇する（CG 04 解放）'
          : '挑戰 2.5D 地下城並通關 3 波討伐（解鎖事件 CG 04）',
    },
    {
      id: 'q_festival',
      done: save.unlockedCgs.includes('cg_03'),
      label:
        locale === 'en'
          ? 'Reach 40 Fame & trigger a Town Stroll Event (Unlocks CG 03)'
          : locale === 'ja'
          ? '名声40以上で街の散策イベントを体験する（CG 03 解放）'
          : '累積名聲達 40 並於城鎮觸發街道漫步（解鎖事件 CG 03）',
    },
  ];

  const handleTapStandee = () => {
    setChatIdx((prev) => (prev + 1) % lines.length);
    setChatOpen(true);
  };

  return (
    <section className={`scene-stage time-${save.timeOfDay}`} data-testid="home-screen">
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
            <div className="mini-bar"><div style={{ width: `${Math.min(100, (save.stats.stamina / save.stats.maxStamina) * 100)}%`, background: '#34D399' }} /></div>
            <b>{save.stats.stamina}/{save.stats.maxStamina}</b>
          </div>
          <div className="mini-bar-row">
            <span>{t.statMood}</span>
            <div className="mini-bar"><div style={{ width: `${Math.min(100, save.stats.mood)}%`, background: '#F472B6' }} /></div>
            <b>{save.stats.mood}</b>
          </div>
          <div className="mini-bar-row">
            <span>{t.statFatigue}</span>
            <div className="mini-bar"><div style={{ width: `${Math.min(100, save.stats.fatigue)}%`, background: save.stats.fatigue > 75 ? '#EF4444' : '#FBBF24' }} /></div>
            <b>{save.stats.fatigue}</b>
          </div>
        </div>

        <div className="stat-grid-pills">
          <div className="stat-pill"><span>{t.statMagic}</span><strong>{save.stats.magic}</strong></div>
          <div className="stat-pill"><span>{t.statCharm}</span><strong>{save.stats.charm}</strong></div>
          <div className="stat-pill"><span>{t.statFame}</span><strong>{save.stats.fame}</strong></div>
          <div className="stat-pill gold"><span>{t.statGold}</span><strong>{save.stats.gold} G</strong></div>
        </div>

        <div className="stat-footer-meta">
          <span>{t.statHouse}: {currentHouse.name[locale]}</span>
          <span>{t.statPotions}: ×{save.potions}</span>
        </div>
      </aside>

      {/* Center Interactive Breathing Standee */}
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
          aria-label={t.homeTapHint}
          data-testid="home-standee-btn"
        >
          <img
            src={`./assets/standees/${save.apostle}.webp`}
            alt={t.apostleNames[save.apostle]}
            className="home-standee breathing-standee"
          />
          <span className="standee-tap-pill">{t.homeTapHint}</span>
        </button>
      </div>

      {/* Right Command Deck */}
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

        <div className="panel-heading" style={{ marginTop: '0.6rem' }}>
          <Briefcase size={15} />
          <span>{t.homeJobsTitle}</span>
        </div>
        <div className="job-grid">
          {JOBS.map((job) => (
            <button
              key={job.id}
              type="button"
              className="job-btn"
              data-testid={`job-${job.id}`}
              onClick={() => onRunJob(job)}
            >
              <strong>{job.name[locale]}</strong>
              <span>+{job.gold}G · +{job.statGain}</span>
            </button>
          ))}
        </div>

        <div className="home-action-row">
          <button
            type="button"
            className="btn-glass-lg"
            data-testid="home-rest-btn"
            onClick={onRest}
          >
            <Coffee size={15} />
            <span>{t.homeRestBtn}</span>
          </button>

          <button
            type="button"
            className="btn-glass-lg"
            data-testid="home-upgrade-house-btn"
            disabled={!nextHouse}
            onClick={onUpgradeHouse}
          >
            <HomeIcon size={15} />
            <span>
              {nextHouse ? `${t.homeUpgradeHouse} (${nextHouse.cost}G)` : t.homeHouseMax}
            </span>
          </button>
        </div>

        <div className="home-utility-row">
          <button
            type="button"
            className="btn-glass-sm"
            data-testid="open-quests-btn"
            onClick={() => setQuestsOpen(true)}
          >
            <ScrollText size={14} />
            <span>
              {t.homeQuestsBtn} ({quests.filter((q) => q.done).length}/{quests.length})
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

      {questsOpen && (
        <div className="modal-backdrop" data-testid="quests-modal" onClick={() => setQuestsOpen(false)}>
          <div className="glass-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head-row">
              <h2 className="modal-title">{t.questsTitle}</h2>
              <button type="button" className="btn-icon-close" onClick={() => setQuestsOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <ul className="quest-list" role="list">
              {quests.map((q) => (
                <li key={q.id} className={`quest-row${q.done ? ' is-done' : ''}`}>
                  <CheckCircle2 size={16} />
                  <span>{q.label}</span>
                  <em>{q.done ? t.questDone : t.questTodo}</em>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </section>
  );
};
