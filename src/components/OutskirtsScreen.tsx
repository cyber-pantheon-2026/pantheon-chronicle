import React, { useState } from 'react';
import { ArrowLeft, Clock, Compass, Globe, MapPin, Shield, Swords, Truck } from 'lucide-react';
import { Locale, SaveState, TownDungeonInstance, TownId } from '../types';
import { Translations } from '../i18n';
import { COUNTRIES, DUNGEONS, MONSTER_DROPS, TOWNS, getTravelQuote } from '../data/gameData';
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
  onExploreWilderness: () => void;
  onEnterDungeon: (dungeon: TownDungeonInstance) => void;
  onTravelToTown: (dest: TownId) => void;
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
  onExploreWilderness,
  onEnterDungeon,
  onTravelToTown,
}) => {
  const [tab, setTab] = useState<'dungeons' | 'travel'>('dungeons');
  const currentTown = TOWNS.find((tw) => tw.id === save.town) || TOWNS[0];
  const currentCountry = COUNTRIES.find((c) => c.id === currentTown.country) || COUNTRIES[0];
  const localDungeons = save.townDungeons?.[save.town] || [];
  const [selectedDungeonId, setSelectedDungeonId] = useState<string>(localDungeons[0]?.id || '');

  const activeDungeon =
    localDungeons.find((d) => d.id === selectedDungeonId) || localDungeons[0] || null;
  const activeRankDef = activeDungeon
    ? DUNGEONS.find((d) => d.rank === activeDungeon.rank) || DUNGEONS[0]
    : DUNGEONS[0];
  const activeDrop = MONSTER_DROPS.find((m) => m.id === activeRankDef.dropId);
  const cooldownLeft = activeDungeon ? Math.max(0, activeDungeon.cooldownUntilDay - save.day) : 0;

  const bg = `url(./assets/backgrounds/outskirts_gate.webp), url(${currentTown.bg})`;
  const curfewBlocked = save.timeOfDay === 'night' || save.stats.fatigue >= 85;

  // Determine reachable towns: domestic towns always reachable; cross-border requires international caravan or World Map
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
          <span>
            {t.townNames[save.town]} · {currentCountry.name[locale]}
          </span>
        </div>
      </div>

      {/* 3-Column Layout: Left Stat Card + Center Standee + Right Compact Expedition / World Map Panel */}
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
              <span>{locale === 'en' ? 'Local Dungeons' : locale === 'ja' ? '近隣ダンジョン' : '本城專屬地牢'}</span>
            </button>
            <button
              type="button"
              className={`quest-tab-btn${tab === 'travel' ? ' active' : ''}`}
              data-testid="outskirts-tab-travel"
              onClick={() => setTab('travel')}
            >
              <Truck size={14} />
              <span>{locale === 'en' ? 'World & Caravan' : locale === 'ja' ? '世界地図・馬車' : '四國商隊與地圖'}</span>
            </button>
          </div>

          {tab === 'dungeons' ? (
            <>
              <p className="panel-hint" style={{ marginBottom: '0.6rem' }}>
                {currentTown.scale === 'city'
                  ? locale === 'en'
                    ? 'Grand City Outskirts: Rank B / A / S High-Tier Dungeons available!'
                    : locale === 'ja'
                    ? '大都市郊外：B・A・S 級の高難度ダンジョンが出現！'
                    : '大城鎮城外：開放 B / A / S 級高階強敵地牢！'
                  : locale === 'en'
                  ? 'Small Town Outskirts: Randomized Rank D / C dungeons only (no Rank B+ here).'
                  : locale === 'ja'
                  ? '小規模タウン郊外：D・C 級ダンジョンのみランダム生成（B級以上なし）。'
                  : '小鎮城外：僅隨機分布 D / C 級地牢（無 B 級以上，需前往大城鎮）。'}
              </p>

              <div className="stack-list" style={{ marginBottom: '0.75rem' }}>
                {localDungeons.map((d) => {
                  const cd = Math.max(0, d.cooldownUntilDay - save.day);
                  const isSel = activeDungeon?.id === d.id;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      data-testid={`pick-town-dungeon-${d.rank}`}
                      className={`recipe-row dungeon-pick-row${isSel ? ' is-selected' : ''}`}
                      onClick={() => setSelectedDungeonId(d.id)}
                      style={{ textAlign: 'left', cursor: 'pointer' }}
                    >
                      <div>
                        <strong>
                          [{d.rank}] {d.name[locale]}
                        </strong>
                        <span>{d.subtitle[locale]}</span>
                      </div>
                      {cd > 0 ? (
                        <span className="pill-badge" style={{ color: '#fda4af' }}>
                          <Clock size={12} /> {cd}d
                        </span>
                      ) : (
                        <span className="pill-badge">{locale === 'en' ? 'Open' : locale === 'ja' ? '開放中' : '可挑戰'}</span>
                      )}
                    </button>
                  );
                })}
              </div>

              {activeDungeon && (
                <div className="outskirts-party-box">
                  <span className="eyebrow-gold">
                    Rank {activeDungeon.rank} · Lv.{activeRankDef.recommendedLv}+ ·{' '}
                    {locale === 'en' ? '5-Room Zelda Grid' : locale === 'ja' ? '5部屋ゼルダ迷宮' : '5 房迷宮＋地牢核心'}
                  </span>
                  <div className="quest-rewards-row" style={{ marginTop: '0.45rem' }}>
                    <span className="quest-reward-chip">+{activeRankDef.goldReward} G</span>
                    <span className="quest-reward-chip">+{activeRankDef.fameReward} {t.statFame}</span>
                    {activeDrop && (
                      <span className="quest-reward-chip">
                        {activeDrop.name[locale]} ×{activeRankDef.dropQty}
                      </span>
                    )}
                  </div>
                </div>
              )}

              <div className="outskirts-actions" style={{ marginTop: '0.8rem' }}>
                <button
                  type="button"
                  className="btn-crimson-lg"
                  data-testid="outskirts-dungeon-btn"
                  disabled={curfewBlocked || !activeDungeon || cooldownLeft > 0}
                  onClick={() => activeDungeon && onEnterDungeon(activeDungeon)}
                >
                  <Swords size={17} />
                  <span>
                    {cooldownLeft > 0
                      ? locale === 'en'
                        ? `Core Regenerating (${cooldownLeft}d left)`
                        : locale === 'ja'
                        ? `コア再生中（残り ${cooldownLeft} 日）`
                        : `核心再生冷卻中（剩餘 ${cooldownLeft} 天）`
                      : locale === 'en'
                      ? `Enter ${activeDungeon?.name.en || 'Dungeon'}`
                      : locale === 'ja'
                      ? `${activeDungeon?.name.ja || 'ダンジョン'} へ突入`
                      : `進入「${activeDungeon?.name['zh-TW'] || '地牢'}」`}
                  </span>
                </button>

                <button
                  type="button"
                  className="btn-glass-lg"
                  data-testid="outskirts-explore-btn"
                  disabled={curfewBlocked}
                  onClick={onExploreWilderness}
                >
                  <Shield size={16} />
                  <span>{t.outskirtsExploreBtn}</span>
                </button>
              </div>
            </>
          ) : (
            <div className="stack-list">
              {/* Visual 4-Quadrant World Map when World Map is owned */}
              {save.hasWorldMap ? (
                <div className="world-map-visual-card" data-testid="visual-world-map">
                  <div className="world-map-header">
                    <Globe size={14} color="#fde68a" />
                    <span>
                      {locale === 'en'
                        ? '4-Nation World Map (NE Peaceful → SE Crimson Empire)'
                        : locale === 'ja'
                        ? '四国世界地図（北東平和国 → 南東緋紅帝国）'
                        : '四象限四國世界大地圖（東北和平 → 東南高危帝國）'}
                    </span>
                  </div>
                  <div
                    className="world-map-canvas"
                    style={{ backgroundImage: 'url(./assets/backgrounds/world_map.webp)' }}
                  >
                    {TOWNS.map((tw) => {
                      const isHere = tw.id === save.town;
                      const quote = getTravelQuote(save.town, tw.id);
                      return (
                        <button
                          key={tw.id}
                          type="button"
                          className={`world-map-dot${isHere ? ' is-current' : ''}${tw.scale === 'city' ? ' is-city' : ''}`}
                          style={{ left: `${tw.worldX}%`, top: `${tw.worldY}%` }}
                          disabled={isHere || curfewBlocked || save.stats.gold < quote.cost}
                          onClick={() => onTravelToTown(tw.id)}
                          title={`${t.townNames[tw.id]} (${quote.days}d / ${quote.cost}G)`}
                        >
                          <MapPin size={12} />
                          <span>{t.townNames[tw.id]}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <p className="panel-hint">
                  <Compass size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                  {save.hasCountryMap
                    ? locale === 'en'
                      ? 'Country Map unlocked! Buy the World Map (680G) at Pantheon Grand Capital for full 4-nation chart.'
                      : locale === 'ja'
                      ? '国地図を所持中！大都市で世界地図（680G）を買うと四国全体図が解放されます。'
                      : '已持有國家地圖！前往「萬神殿輝耀王都」市場購入世界大地圖（680G）可開啟四國視覺地圖。'
                    : locale === 'en'
                    ? 'No Map yet — text caravan ticket board only. Use Cross-Border caravans to travel abroad!'
                    : locale === 'ja'
                    ? '地図未所持（テキスト馬車切符のみ）。国外行き商隊で他国へ旅立てます！'
                    : '尚未持有地圖（僅文字車票看板）。可於特定小鎮搭乘「跨境出國商隊」前往他國與大城鎮！'}
                </p>
              )}

              {otherTowns.map((dest) => {
                const quote = getTravelQuote(save.town, dest.id);
                const destCountry = COUNTRIES.find((c) => c.id === dest.country) || COUNTRIES[0];
                const canGoCrossBorder =
                  !quote.crossBorder || currentTown.hasInternationalCaravan || save.hasWorldMap;

                return (
                  <div key={dest.id} className="recipe-row">
                    <div>
                      <strong>
                        {t.townNames[dest.id]}
                        {dest.scale === 'city'
                          ? locale === 'en'
                            ? ' (Grand City)'
                            : locale === 'ja'
                            ? '（大都市）'
                            : '（大城鎮）'
                          : ''}
                      </strong>
                      <span>
                        {destCountry.name[locale]} · ★{destCountry.dangerLevel} · {quote.days}
                        {locale === 'en' ? 'd' : '天'} · {quote.cost} G
                        {quote.crossBorder
                          ? locale === 'en'
                            ? ' · 🌍 Cross-Border'
                            : locale === 'ja'
                            ? '・🌍 国外旅行'
                            : '・🌍 出國商隊'
                          : ''}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="btn-quest-accept"
                      data-testid={`caravan-to-${dest.id}`}
                      disabled={curfewBlocked || !canGoCrossBorder || save.stats.gold < quote.cost}
                      onClick={() => onTravelToTown(dest.id)}
                    >
                      <span>
                        {!canGoCrossBorder
                          ? locale === 'en'
                            ? 'Need Border Town'
                            : locale === 'ja'
                            ? '国境町のみ'
                            : '需跨境小鎮'
                          : locale === 'en'
                          ? 'Buy Ticket'
                          : locale === 'ja'
                          ? '乗車'
                          : '購票出發'}
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {toast && <div className="toast-inline">{toast}</div>}
        </div>
      </div>
    </section>
  );
};
