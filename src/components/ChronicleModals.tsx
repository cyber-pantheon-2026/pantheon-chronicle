import React, { useState } from 'react';
import {
  Award,
  Cloud,
  Compass,
  FlaskConical,
  Globe,
  Map as MapIcon,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { Locale, SaveState, TownDungeonInstance } from '../types';
import type { Translations } from '../i18n';
import {
  ADVENTURER_RANKS,
  canEnterDungeonRank,
  formatDurationHours,
  getNextPromotion,
  ACTION_TIME_COSTS,
} from '../engine/chronicleV2';
import { resolveWorldPhase, WORLD_PHASES } from '../engine/macroWorldV2';
import { WORLD_MAP_EDGES, WORLD_MAP_NODES, type WorldSceneId } from '../data/worldScenes';
import { EQUIP_ITEMS } from '../data/gameData';

/* ============================================================================
   1. ADVENTURER RANK DETAILS MODAL (Clicked from Top-Left Rank Badge)
   ============================================================================ */
export const RankDetailModal: React.FC<{
  locale: Locale;
  save: SaveState;
  onClose: () => void;
}> = ({ locale, save, onClose }) => {
  const promo = getNextPromotion(save.adventurerRank);
  const meritPct = promo ? Math.min(100, Math.round((save.guildMerit / promo.reqMerit) * 100)) : 100;
  const famePct = promo ? Math.min(100, Math.round((save.stats.fame / promo.reqFame) * 100)) : 100;

  return (
    <div className="modal-backdrop" data-testid="rank-detail-modal" onClick={onClose}>
      <div className="glass-modal rpg-info-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head-row">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Award size={20} color="#FDE047" />
            <h2 className="modal-title">
              {locale === 'en' ? 'Adventurer License & Rank' : locale === 'ja' ? '冒険者ランク詳細' : '冒險家階級與晉升詳情'}
            </h2>
          </div>
          <button type="button" className="btn-icon-close" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="rpg-rank-hero">
          <div className="rpg-rank-crest">
            <span>{save.adventurerRegistered ? save.adventurerRank : '—'}</span>
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 800, fontSize: '1.05rem', color: '#FEF08A' }}>
              {save.adventurerRegistered
                ? `Rank ${save.adventurerRank} · ${save.playerName}`
                : locale === 'en'
                  ? 'Unregistered Traveler'
                  : '尚未辦理冒險家登記'}
            </div>
            <div style={{ fontSize: '0.82rem', color: '#CBD5E1', marginTop: 4 }}>
              {locale === 'en'
                ? `Guild Merit: ${save.guildMerit} · Fame: ${save.stats.fame} · Dungeons Cleared: ${save.dungeonsCleared}`
                : `公會功績：${save.guildMerit} · 城鎮名聲：${save.stats.fame} · 地下城通關：${save.dungeonsCleared} 次`}
            </div>
          </div>
        </div>

        <div className="rpg-rank-ladder">
          {ADVENTURER_RANKS.map((rk) => {
            const active = save.adventurerRegistered && save.adventurerRank === rk;
            const passed =
              save.adventurerRegistered &&
              ADVENTURER_RANKS.indexOf(save.adventurerRank) >= ADVENTURER_RANKS.indexOf(rk);
            return (
              <div
                key={rk}
                className={`rpg-rank-step${active ? ' current' : passed ? ' passed' : ''}`}
              >
                {rk}
              </div>
            );
          })}
        </div>

        {promo ? (
          <div className="v2-subbox" style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            <div style={{ fontWeight: 700, color: '#FDE047', fontSize: '0.9rem' }}>
              🎯 {promo.title[locale]}（Rank {promo.fromRank} → {promo.toRank}）
            </div>
            <div style={{ fontSize: '0.82rem', color: '#CBD5E1' }}>{promo.unlocksDesc[locale]}</div>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem' }}>
                <span>公會功績 Merit</span>
                <b>{save.guildMerit} / {promo.reqMerit}</b>
              </div>
              <div className="mini-bar" style={{ height: 8, marginTop: 3 }}>
                <div style={{ width: `${meritPct}%`, background: '#FACC15' }} />
              </div>
            </div>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem' }}>
                <span>城鎮名聲 Fame</span>
                <b>{save.stats.fame} / {promo.reqFame}</b>
              </div>
              <div className="mini-bar" style={{ height: 8, marginTop: 3 }}>
                <div style={{ width: `${famePct}%`, background: '#38BDF8' }} />
              </div>
            </div>
            <div style={{ fontSize: '0.78rem', color: '#94A3B8' }}>
              📍 {locale === 'en'
                ? `Visit the Adventurer Guild building in Starlight Town to register or take the Rank ${promo.toRank} exam (Fee: ${promo.feeGold}G).`
                : `請步行前往星光主城的「冒險家公會」建築辦理登記或報考 Rank ${promo.toRank} 考核（報名費 ${promo.feeGold}G）。`}
            </div>
          </div>
        ) : (
          <div className="v2-subbox" style={{ color: '#FDE047', fontWeight: 700 }}>
            🌟 {locale === 'en' ? 'You have reached the pinnacle S-Rank!' : '已達成最高傳奇階級 Rank S！'}
          </div>
        )}
      </div>
    </div>
  );
};

/* ============================================================================
   2. WORLD EVENTS & ECONOMY LORE MODAL (Clicked from Top-Left World Phase Pill)
   ============================================================================ */
export const WorldEventModal: React.FC<{
  locale: Locale;
  save: SaveState;
  onClose: () => void;
}> = ({ locale, save, onClose }) => {
  const current = resolveWorldPhase(save.day, save.mainQuestIndex, save.worldPhaseOverride);

  return (
    <div className="modal-backdrop" data-testid="world-event-modal" onClick={onClose}>
      <div className="glass-modal rpg-info-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head-row">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Globe size={20} color={current.accent} />
            <h2 className="modal-title">
              {locale === 'en' ? 'World Events & Market Ledger' : locale === 'ja' ? '世界情勢・経済動向' : '世界局勢與物價動態'}
            </h2>
          </div>
          <button type="button" className="btn-icon-close" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="rpg-event-banner" style={{ borderColor: current.accent }}>
          <div style={{ fontSize: '2rem' }}>{current.icon}</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 800, fontSize: '1.05rem', color: current.accent }}>
              {current.name[locale]} · Day {save.day}
            </div>
            <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: '#E2E8F0', lineHeight: 1.5 }}>
              {current.headline[locale]}
            </p>
          </div>
        </div>

        <div className="rpg-mult-grid">
          <div className="rpg-mult-card">
            <span>⚗️ {locale === 'en' ? 'Potions' : '藥水市價'}</span>
            <strong style={{ color: current.potionSellMult >= 1 ? '#4ADE80' : '#FB7185' }}>
              ×{current.potionSellMult.toFixed(2)}
            </strong>
          </div>
          <div className="rpg-mult-card">
            <span>🍽️ {locale === 'en' ? 'Food & Trade' : '餐飲商貿'}</span>
            <strong style={{ color: current.foodLuxuryMult >= 1 ? '#4ADE80' : '#FB7185' }}>
              ×{current.foodLuxuryMult.toFixed(2)}
            </strong>
          </div>
          <div className="rpg-mult-card">
            <span>🚚 {locale === 'en' ? 'Logistics' : '跨城運費'}</span>
            <strong style={{ color: current.logisticsMult <= 1 ? '#4ADE80' : '#FBBF24' }}>
              ×{current.logisticsMult.toFixed(2)}
            </strong>
          </div>
        </div>

        <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#CBD5E1', marginTop: '0.4rem' }}>
          {locale === 'en' ? 'All World Cycles' : '星界紀元週期一覽'}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
          {Object.values(WORLD_PHASES).map((wp) => (
            <div
              key={wp.id}
              className="v2-item-row"
              style={{
                border: wp.id === current.id ? `1px solid ${wp.accent}` : '1px solid rgba(255,255,255,0.08)',
                borderRadius: 10,
                padding: '0.45rem 0.65rem',
              }}
            >
              <span>{wp.icon} <b>{wp.name[locale]}</b></span>
              <span style={{ fontSize: '0.76rem', color: '#94A3B8' }}>
                ⚗️×{wp.potionSellMult.toFixed(2)} · 🍽️×{wp.foodLuxuryMult.toFixed(2)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   3. GEAR SETTINGS MODAL (Volume, Cloud Save, Reset Save, Language)
   ============================================================================ */
export const SettingsModal: React.FC<{
  t: Translations;
  locale: Locale;
  muted: boolean;
  volume: number;
  hasSave: boolean;
  onToggleMute: () => void;
  onChangeVolume: (v: number) => void;
  onChangeLocale: (l: Locale) => void;
  onOpenCloud: () => void;
  onRequestReset: () => void;
  onClose: () => void;
}> = ({
  t,
  locale,
  muted,
  volume,
  hasSave,
  onToggleMute,
  onChangeVolume,
  onChangeLocale,
  onOpenCloud,
  onRequestReset,
  onClose,
}) => (
  <div className="modal-backdrop" data-testid="settings-modal" onClick={onClose}>
    <div className="glass-modal rpg-info-modal" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
      <div className="modal-head-row">
        <h2 className="modal-title">
          ⚙️ {locale === 'en' ? 'System Settings' : locale === 'ja' ? 'システム設定' : '系統設定'}
        </h2>
        <button type="button" className="btn-icon-close" onClick={onClose} aria-label={t.close}>
          <X size={18} />
        </button>
      </div>

      {/* Audio Volume */}
      <div className="v2-subbox" style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
        <div style={{ fontWeight: 700, fontSize: '0.84rem', color: '#FDE047' }}>
          🎵 {locale === 'en' ? 'Audio & BGM' : '音樂與音量'}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <button
            type="button"
            className="btn-glass-icon"
            onClick={onToggleMute}
            aria-label={muted ? t.bgmUnmute : t.bgmMute}
          >
            {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={muted ? 0 : volume}
            style={{ flex: 1 }}
            onChange={(e) => onChangeVolume(parseFloat(e.target.value))}
          />
          <span style={{ fontSize: '0.8rem', minWidth: 38, textAlign: 'right' }}>
            {muted ? '0%' : `${Math.round(volume * 100)}%`}
          </span>
        </div>
      </div>

      {/* Language Switcher */}
      <div className="v2-subbox" style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
        <div style={{ fontWeight: 700, fontSize: '0.84rem', color: '#FDE047' }}>
          🌐 {locale === 'en' ? 'Language' : locale === 'ja' ? '言語切替' : '遊戲語言'}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem' }}>
          {(['zh-TW', 'en', 'ja'] as Locale[]).map((l) => (
            <button
              key={l}
              type="button"
              className={locale === l ? 'btn-gold-xs' : 'btn-glass-xs'}
              style={{ justifyContent: 'center', padding: '0.5rem' }}
              onClick={() => onChangeLocale(l)}
              data-testid={`settings-lang-${l}`}
            >
              {l === 'zh-TW' ? '繁體中文' : l === 'en' ? 'English' : '日本語'}
            </button>
          ))}
        </div>
      </div>

      {/* Save Management */}
      {hasSave && (
        <div className="v2-subbox" style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
          <div style={{ fontWeight: 700, fontSize: '0.84rem', color: '#FDE047' }}>
            💾 {locale === 'en' ? 'Save Management' : '存檔管理'}
          </div>
          <button
            type="button"
            className="btn-glass-lg"
            data-testid="settings-cloud-btn"
            onClick={() => {
              onClose();
              onOpenCloud();
            }}
          >
            <Cloud size={15} /> {t.cloudSave}
          </button>
          <button
            type="button"
            className="btn-crimson-lg"
            data-testid="settings-reset-btn"
            onClick={() => {
              onClose();
              onRequestReset();
            }}
          >
            <RotateCcw size={15} /> {t.newGame}
          </button>
        </div>
      )}
    </div>
  </div>
);

/* ============================================================================
   4. DUNGEON ENTRANCE PORTAL MODAL (Opens directly over live 2.5D RPG scene!)
   ============================================================================ */
export const DungeonPortalModal: React.FC<{
  locale: Locale;
  save: SaveState;
  onEnterDungeon: (inst: TownDungeonInstance) => void;
  onClose: () => void;
}> = ({ locale, save, onEnterDungeon, onClose }) => {
  const localDungeons = save.townDungeons?.[save.town] ?? [];
  const entryFloorD: TownDungeonInstance = {
    id: 'abyss-floor-d',
    townId: save.town,
    rank: 'D',
    name: { 'zh-TW': '星光遺跡・試煉第一層', en: 'Starlight Ruins · F1', ja: '星光遺跡・第一層' },
    subtitle: { 'zh-TW': '全旅人開放・史萊姆與影魔試煉', en: 'Open Entry Floor · Slimes & Shadows', ja: '全旅人開放・入門迷宮' },
    cooldownUntilDay: 0,
  };
  const fallbackDungeons: TownDungeonInstance[] =
    localDungeons.length > 0
      ? localDungeons.some((d) => d.rank === 'D')
        ? localDungeons
        : [entryFloorD, ...localDungeons]
      : [
          entryFloorD,
          {
            id: 'abyss-floor-c',
            townId: save.town,
            rank: 'C',
            name: { 'zh-TW': '魔導石窟・第二層', en: 'Arcane Cavern · F2', ja: '魔導石窟・第二層' },
            subtitle: { 'zh-TW': '中階地下城・魔像守衛', en: 'Mid Floor · Golem Wardens', ja: '中級迷宮' },
            cooldownUntilDay: 0,
          },
          {
            id: 'abyss-floor-b',
            townId: save.town,
            rank: 'B',
            name: { 'zh-TW': '深淵裂隙・第三層', en: 'Abyssal Rift · F3', ja: '深淵裂隙・第三層' },
            subtitle: { 'zh-TW': '高階地下城・飛龍首領', en: 'High Floor · Wyvern Boss', ja: '上級迷宮' },
            cooldownUntilDay: 0,
          },
        ];

  return (
    <div className="modal-backdrop" data-testid="dungeon-portal-modal" onClick={onClose}>
      <div className="glass-modal rpg-info-modal" style={{ maxWidth: 620 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head-row">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Swords size={20} color="#FB7185" />
            <h2 className="modal-title">
              ⚔️ {locale === 'en' ? 'Dungeon Entrance Portal' : locale === 'ja' ? '3Dダンジョン入口' : '3D 地下城傳送門 · 選擇層數'}
            </h2>
          </div>
          <button type="button" className="btn-icon-close" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <p style={{ margin: '0 0 0.75rem', fontSize: '0.84rem', color: '#CBD5E1' }}>
          {locale === 'en'
            ? `Choose a floor to launch directly into 3D Dungeon combat (Time cost: ${formatDurationHours(ACTION_TIME_COSTS.dungeon)}). Rank D is open to all explorers!`
            : `選擇要挑戰的地下城層數（耗時 ⏱️${formatDurationHours(ACTION_TIME_COSTS.dungeon)}）。D 級試煉層對全體旅人開放，點擊即可直接進入 3D 地下城！`}
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
          {fallbackDungeons.map((d) => {
            const onCooldown = d.cooldownUntilDay > save.day;
            const rankUnlocked = d.rank === 'D' || canEnterDungeonRank(save, d.rank);
            return (
              <div key={d.id} className="dungeon-portal-card" data-testid={`dungeon-option-${d.rank}`}>
                <div className={`dungeon-rank-badge rank-${d.rank}`}>{d.rank}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 800, fontSize: '0.96rem', color: '#FEF08A' }}>
                    {d.name[locale]}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: '#CBD5E1', marginTop: 2 }}>
                    {d.subtitle[locale]}
                  </div>
                  {!rankUnlocked && (
                    <div style={{ fontSize: '0.73rem', color: '#FDA4AF', marginTop: 2 }}>
                      🔒 需要冒險家 Rank {d.rank}（目前 {save.adventurerRegistered ? `Rank ${save.adventurerRank}` : '未登記'}）
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  className={rankUnlocked && !onCooldown ? 'btn-gold-xs' : 'btn-glass-xs'}
                  disabled={!rankUnlocked || onCooldown}
                  data-testid={`enter-dungeon-${d.rank}`}
                  onClick={() => onEnterDungeon(d)}
                  style={{ padding: '0.55rem 0.9rem', fontWeight: 800 }}
                >
                  {onCooldown ? `冷卻至 Day ${d.cooldownUntilDay}` : '⚔️ 進入地下城'}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   5. MAPLESTORY-STYLE WORLD MAP MODAL ([M] key or click Minimap)
   ============================================================================ */
export const WorldMapModal: React.FC<{
  locale: Locale;
  currentScene: WorldSceneId;
  onClose: () => void;
}> = ({ locale, currentScene, onClose }) => {
  const [selectedId, setSelectedId] = useState<WorldSceneId>(currentScene);
  const selectedNode = WORLD_MAP_NODES.find((n) => n.id === selectedId) || WORLD_MAP_NODES[0];

  return (
    <div className="modal-backdrop" data-testid="world-map-modal" onClick={onClose}>
      <div className="glass-modal world-map-modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head-row">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <MapIcon size={20} color="#FDE047" />
            <h2 className="modal-title">
              🗺️ {locale === 'en' ? 'Astral Continent World Map' : locale === 'ja' ? '星界大陸ワールドマップ' : '星界大陸 · 世界地圖 [M]'}
            </h2>
          </div>
          <button type="button" className="btn-icon-close" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="world-map-layout">
          {/* Left: Illustrated MapleStory-style Node & Road Graph */}
          <div className="world-map-canvas">
            <svg className="world-map-roads" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              {WORLD_MAP_EDGES.map((edge, idx) => {
                const a = WORLD_MAP_NODES.find((n) => n.id === edge.from)!;
                const b = WORLD_MAP_NODES.find((n) => n.id === edge.to)!;
                return (
                  <g key={idx}>
                    <line
                      x1={a.mapX}
                      y1={a.mapY}
                      x2={b.mapX}
                      y2={b.mapY}
                      stroke="rgba(253, 224, 71, 0.55)"
                      strokeWidth="1.2"
                      strokeDasharray="2.4 1.6"
                    />
                  </g>
                );
              })}
            </svg>

            {WORLD_MAP_NODES.map((node) => {
              const isHere = node.id === currentScene;
              const isSel = node.id === selectedId;
              return (
                <button
                  key={node.id}
                  type="button"
                  className={`world-map-node${isHere ? ' is-here' : ''}${isSel ? ' is-selected' : ''}`}
                  style={{
                    left: `${node.mapX}%`,
                    top: `${node.mapY}%`,
                    borderColor: node.accent,
                  }}
                  onClick={() => setSelectedId(node.id)}
                  data-testid={`world-map-node-${node.id}`}
                >
                  {isHere && <span className="world-map-you-badge">YOU</span>}
                  {node.hasDungeon && <span className="world-map-dungeon-badge">⚔️</span>}
                  <span className="world-map-node-icon">{node.icon}</span>
                  <span className="world-map-node-label">{node.name[locale].split('·')[0].trim()}</span>
                </button>
              );
            })}
          </div>

          {/* Right: Selected Region Details & Facilities */}
          <div className="world-map-detail">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ fontSize: '1.5rem' }}>{selectedNode.icon}</span>
              <div>
                <div style={{ fontWeight: 800, fontSize: '1.05rem', color: selectedNode.accent }}>
                  {selectedNode.name[locale]}
                </div>
                {selectedNode.id === currentScene && (
                  <span className="v2-badge-gold" style={{ fontSize: '0.7rem' }}>
                    📍 {locale === 'en' ? 'Current Location' : '你目前在此區域'}
                  </span>
                )}
              </div>
            </div>

            <p style={{ margin: '0.65rem 0', fontSize: '0.84rem', color: '#E2E8F0', lineHeight: 1.55 }}>
              {selectedNode.desc[locale]}
            </p>

            <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#FDE047', marginBottom: '0.35rem' }}>
              <Compass size={13} style={{ verticalAlign: 'middle' }} /> {locale === 'en' ? 'Landmarks & Facilities' : '區域設施與傳送點'}
            </div>
            <div className="world-map-fac-list">
              {selectedNode.facilities[locale].map((fac, i) => (
                <span key={i} className="world-map-fac-pill">{fac}</span>
              ))}
            </div>

            <div style={{ marginTop: 'auto', fontSize: '0.76rem', color: '#94A3B8', paddingTop: '0.75rem' }}>
              💡 {locale === 'en'
                ? 'Walk through glowing map gates and press [F] to travel between connected regions!'
                : '步行至各地圖邊界的發光傳送門並按 [F]，即可無縫穿梭相連區域！'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   6. FULL-PAGE CHARACTER [C] & PARTY [P] MENU MODAL
   ============================================================================ */
export const CharacterMenuModal: React.FC<{
  t: Translations;
  locale: Locale;
  save: SaveState;
  initialTab?: 'character' | 'party';
  onOpenInventory: () => void;
  onOpenAlchemy?: () => void;
  onClose: () => void;
}> = ({ t, locale, save, initialTab = 'character', onOpenInventory, onOpenAlchemy, onClose }) => {
  const [tab, setTab] = useState<'character' | 'party'>(initialTab);
  const classLabels: Record<SaveState['classId'], Record<Locale, string>> = {
    unassigned: { 'zh-TW': '見習星旅人', en: 'Novice Traveler', ja: '見習い旅人' },
    mage: { 'zh-TW': '星穹魔導士', en: 'Astral Mage', ja: '星穹魔導士' },
    swordsman: { 'zh-TW': '聖光劍士', en: 'Starlight Knight', ja: '聖光剣士' },
    rogue: { 'zh-TW': '影步遊俠', en: 'Shadow Rogue', ja: '影歩の遊侠' },
  };

  return (
    <div className="modal-backdrop" data-testid="character-menu-modal" onClick={onClose}>
      <div className="glass-modal char-fullpage-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head-row">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <Sparkles size={20} color="#FDE047" />
            <h2 className="modal-title">
              {tab === 'character'
                ? locale === 'en' ? 'Character Dossier [C]' : '角色狀態與裝備 [C]'
                : locale === 'en' ? 'Adventuring Party [P]' : '冒險小隊編成 [P]'}
            </h2>
          </div>
          <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center' }}>
            <button
              type="button"
              className={tab === 'character' ? 'btn-gold-xs' : 'btn-glass-xs'}
              onClick={() => setTab('character')}
            >
              <Shield size={13} /> 角色 [C]
            </button>
            <button
              type="button"
              className={tab === 'party' ? 'btn-gold-xs' : 'btn-glass-xs'}
              onClick={() => setTab('party')}
            >
              <Users size={13} /> 隊伍 [P] ({save.party.length})
            </button>
            <button type="button" className="btn-icon-close" onClick={onClose} aria-label={t.close}>
              <X size={18} />
            </button>
          </div>
        </div>

        {tab === 'character' ? (
          <div className="char-menu-grid">
            <div className="char-menu-portrait-col">
              <img
                src={`./assets/standees/${save.apostle}.webp`}
                alt={t.apostleNames[save.apostle]}
                className="char-menu-standee"
              />
              <div style={{ fontWeight: 800, fontSize: '1.1rem', color: '#FEF08A' }}>{save.playerName}</div>
              <div style={{ fontSize: '0.82rem', color: '#C084FC' }}>
                {classLabels[save.classId][locale]} · Lv.{save.stats.level}
              </div>
            </div>

            <div className="char-menu-stats-col">
              <div className="rpg-mult-grid">
                <div className="rpg-mult-card"><span>❤️ HP / STA</span><strong>{save.stats.stamina}/{save.stats.maxStamina}</strong></div>
                <div className="rpg-mult-card"><span>💧 MP / MAG</span><strong>{save.stats.magic}</strong></div>
                <div className="rpg-mult-card"><span>⚔️ ATK</span><strong>{save.stats.atk}</strong></div>
                <div className="rpg-mult-card"><span>🛡️ DEF</span><strong>{save.stats.def}</strong></div>
                <div className="rpg-mult-card"><span>💰 GOLD</span><strong style={{ color: '#FDE047' }}>{save.stats.gold} G</strong></div>
                <div className="rpg-mult-card"><span>🌟 FAME</span><strong style={{ color: '#F472B6' }}>{save.stats.fame}</strong></div>
              </div>

              <div className="v2-subbox">
                <div style={{ fontWeight: 700, fontSize: '0.84rem', color: '#FDE047', marginBottom: '0.45rem' }}>
                  🛡️ 當前裝備
                </div>
                {(['weapon', 'armor', 'accessory'] as const).map((slot) => {
                  const itemId = save.equipped[slot];
                  const item = EQUIP_ITEMS.find((e) => e.id === itemId);
                  return (
                    <div key={slot} className="v2-item-row" style={{ fontSize: '0.82rem' }}>
                      <span style={{ color: '#94A3B8', textTransform: 'uppercase' }}>{slot}</span>
                      <b>{item ? item.name[locale] : '— 未裝備 —'}</b>
                    </div>
                  );
                })}
              </div>

              <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn-gold-xs"
                  style={{ padding: '0.55rem 0.9rem' }}
                  onClick={() => {
                    onClose();
                    onOpenInventory();
                  }}
                >
                  🎒 開啟背包與換裝
                </button>
                {save.joinedAlchemistGuild && onOpenAlchemy && (
                  <button
                    type="button"
                    className="btn-glass-xs"
                    style={{ padding: '0.55rem 0.9rem', borderColor: '#C084FC', color: '#E9D5FF' }}
                    onClick={() => {
                      onClose();
                      onOpenAlchemy();
                    }}
                  >
                    <FlaskConical size={13} /> 隨身鍊金釜（鍊金副職特權）
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {save.party.length === 0 ? (
              <div className="v2-subbox" style={{ textAlign: 'center', padding: '2rem', color: '#94A3B8' }}>
                尚未招募夥伴。前往星光主城的冒險家公會即可招募並肩作戰的夥伴！
              </div>
            ) : (
              save.party.map((m) => (
                <div key={m.id} className="v2-item-row" style={{ padding: '0.65rem 0.85rem', background: 'rgba(255,255,255,0.04)', borderRadius: 12 }}>
                  <span>
                    <b style={{ color: m.accent }}>{m.name}</b> · <small>{m.rarity} {m.classId}</small>
                  </span>
                  <span>⚔️ {m.atk} · ❤️ {m.hp}</span>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};
