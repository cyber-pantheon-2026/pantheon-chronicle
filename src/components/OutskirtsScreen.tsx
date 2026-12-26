import React, { useState } from 'react';
import { ArrowLeft, Compass, Map as MapIcon, Shield, Swords, Truck } from 'lucide-react';
import { DungeonRank, Locale, SaveState, TownId } from '../types';
import { Translations } from '../i18n';
import { DUNGEONS, MONSTER_DROPS, TOWNS } from '../data/gameData';
import { PlayerStatCard } from './PlayerStatCard';

interface OutskirtsScreenProps {
  t: Translations;
  locale: Locale;
  save: SaveState;
  hopKey: number;
  onTapStandee: () => void;
  onOpenInventory: () => void;
  toast: string | null;
  onBackToTownMap: () => void;
  onEnterDungeon: (rank: DungeonRank) => void;
  onExploreWilderness: () => void;
  onCaravanTravel: (dest: TownId) => void;
}

export const OutskirtsScreen: React.FC<OutskirtsScreenProps> = ({
  t,
  locale,
  save,
  hopKey,
  onTapStandee,
  onOpenInventory,
  toast,
  onBackToTownMap,
  onEnterDungeon,
  onExploreWilderness,
  onCaravanTravel,
}) => {
  const [tab, setTab] = useState<'dungeons' | 'travel'>('dungeons');
  const [selectedRank, setSelectedRank] = useState<DungeonRank>('D');

  const townDef = TOWNS.find((tw) => tw.id === save.town) || TOWNS[0];
  const activeDungeon = DUNGEONS.find((d) => d.rank === selectedRank) || DUNGEONS[0];
  const dropObj = MONSTER_DROPS.find((d) => d.id === activeDungeon.dropId);
  const bg = `url(./assets/backgrounds/outskirts_gate.webp), url(${townDef.bg})`;
  const otherTowns = TOWNS.filter((tw) => tw.id !== save.town);

  return (
    <section className={`facility-stage time-${save.timeOfDay}`} data-testid="outskirts-screen">
      <div className="stage-backdrop-layer is-active" style={{ backgroundImage: bg }} aria-hidden="true" />
      <div className="time-tint-overlay" aria-hidden="true" />
      <div className="stage-vignette" aria-hidden="true" />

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
          <strong className="eyebrow-gold">{t.outskirtsTitle}</strong>
          <span>{t.townNames[save.town]}</span>
        </div>
      </div>

      {/* 3-Column Layout: Left Stat Card + Center Standee + Right Compact Expedition / Caravan Panel */}
      <div className="facility-three-col">
        <PlayerStatCard t={t} locale={locale} save={save} onOpenInventory={onOpenInventory} />

        <div className="facility-center-standee-col">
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
              className={`facility-center-standee breathing-standee${hopKey > 0 ? ' standee-hop' : ''}`}
            />
          </button>
        </div>

        <div className="glass-panel facility-main-panel">
          <div className="quest-tabs" style={{ marginBottom: '0.85rem' }}>
            <button
              type="button"
              className={`quest-tab-btn${tab === 'dungeons' ? ' active' : ''}`}
              data-testid="outskirts-tab-dungeons"
              onClick={() => setTab('dungeons')}
            >
              <Swords size={14} />
              <span>{locale === 'en' ? 'D–S Dungeons' : locale === 'ja' ? 'D〜S級ダンジョン' : 'D–S 級地牢討伐'}</span>
            </button>
            <button
              type="button"
              className={`quest-tab-btn${tab === 'travel' ? ' active' : ''}`}
              data-testid="outskirts-tab-travel"
              onClick={() => setTab('travel')}
            >
              <Truck size={14} />
              <span>{locale === 'en' ? 'Caravan Travel' : locale === 'ja' ? '馬車・他都市移動' : '商隊車票旅行'}</span>
            </button>
          </div>

          {tab === 'dungeons' ? (
            <>
              <div className="rank-picker-row">
                {DUNGEONS.map((d) => (
                  <button
                    key={d.rank}
                    type="button"
                    data-testid={`pick-dungeon-${d.rank}`}
                    className={`rank-pill-btn rank-${d.rank}${selectedRank === d.rank ? ' active' : ''}`}
                    onClick={() => setSelectedRank(d.rank)}
                  >
                    <strong>{d.rank}</strong>
                    <span>Lv.{d.recommendedLv}</span>
                  </button>
                ))}
              </div>

              <div className="outskirts-party-box" style={{ marginTop: '0.75rem' }}>
                <span className="eyebrow-gold">
                  Rank {activeDungeon.rank} · Lv.{activeDungeon.recommendedLv}+
                </span>
                <h2 className="modal-title" style={{ marginTop: '0.2rem' }}>
                  {activeDungeon.name[locale]}
                </h2>
                <p className="modal-desc" style={{ margin: '0.3rem 0 0.6rem' }}>
                  {activeDungeon.subtitle[locale]}
                </p>
                <div className="delta-pills">
                  <span className="delta-pill pos">+{activeDungeon.goldReward} G</span>
                  <span className="delta-pill pos">+{activeDungeon.fameReward} {t.statFame}</span>
                  {dropObj && (
                    <span className="delta-pill pos">
                      {dropObj.name[locale]} ×{activeDungeon.dropQty}
                    </span>
                  )}
                </div>
              </div>

              <div className="outskirts-actions">
                <button
                  type="button"
                  className="btn-crimson-lg"
                  data-testid="enter-dungeon-btn"
                  onClick={() => onEnterDungeon(selectedRank)}
                >
                  <Swords size={18} />
                  <span>
                    {t.townEnterDungeon} (Rank {selectedRank})
                  </span>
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
              </div>
            </>
          ) : (
            <div className="caravan-panel" data-testid="caravan-panel">
              {save.hasWorldMap ? (
                <div className="world-map-unlocked-card" data-testid="world-map-view">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.4rem' }}>
                    <MapIcon size={16} color="#e7c278" />
                    <strong>
                      {locale === 'en' ? 'World Map Unlocked' : locale === 'ja' ? '世界地図ルート表示中' : '世界大地圖航線已開啟'}
                    </strong>
                  </div>
                  <div className="world-nodes-strip">
                    {TOWNS.map((tw) => (
                      <div key={tw.id} className={`world-node${tw.id === save.town ? ' current' : ''}`}>
                        <Compass size={14} />
                        <span>{t.townNames[tw.id]}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="modal-hint" style={{ marginTop: 0 }}>
                  {locale === 'en'
                    ? 'No World Map owned — choose a destination by Caravan Ticket (ambush or random events may occur on the road!).'
                    : locale === 'ja'
                    ? '世界地図未所持のため、行き先名から馬車チケットを購入して移動します（道中で盗賊イベント発生あり）。'
                    : '尚未持有世界大地圖（僅能依城鎮名稱購買商隊車票前往，旅途中可能遭遇盜賊或隨機事件！）。'}
                </p>
              )}

              <div className="recipe-list">
                {otherTowns.map((dest) => {
                  const fare = townDef.travelFare[dest.id];
                  return (
                    <div key={dest.id} className="recipe-row">
                      <div>
                        <strong>
                          {t.townNames[dest.id]} (
                          {dest.scale === 'city'
                            ? locale === 'en' ? 'Grand City' : locale === 'ja' ? '大都市' : '大城市'
                            : locale === 'en' ? 'Small Town' : locale === 'ja' ? '小規模' : '小鎮'}
                          )
                        </strong>
                        <span>
                          {fare.days} {locale === 'en' ? 'Days' : locale === 'ja' ? '日' : '天'} · {fare.cost} G
                        </span>
                      </div>
                      <button
                        type="button"
                        className="btn-quest-accept"
                        data-testid={`travel-to-${dest.id}`}
                        onClick={() => onCaravanTravel(dest.id)}
                      >
                        <span>{locale === 'en' ? 'Buy Ticket' : locale === 'ja' ? '乗車する' : '購票出發'}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {toast && <div className="toast-inline" style={{ marginTop: '0.75rem' }}>{toast}</div>}
        </div>
      </div>
    </section>
  );
};
