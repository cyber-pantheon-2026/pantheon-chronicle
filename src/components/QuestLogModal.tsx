import React, { useEffect, useState } from 'react';
import { Award, CheckSquare, Coins, FlaskConical, Pin, ScrollText, Square, Trash2, X } from 'lucide-react';
import { Locale, SaveState } from '../types';
import { Translations } from '../i18n';
import { MAIN_QUESTS, QuestDef, SIDE_QUESTS } from '../data/quests';

interface QuestLogModalProps {
  t: Translations;
  locale: Locale;
  save: SaveState;
  pinnedQuestIds?: string[];
  onTogglePinQuest?: (questId: string) => void;
  onClaimQuest: (quest: QuestDef) => void;
  onAbandonSideQuest: (questId: string) => void;
  onClose: () => void;
}

export const QuestLogModal: React.FC<QuestLogModalProps> = ({
  t,
  locale,
  save,
  pinnedQuestIds = [],
  onTogglePinQuest,
  onClaimQuest,
  onAbandonSideQuest,
  onClose,
}) => {
  const [tab, setTab] = useState<'main' | 'side'>('main');

  // Strictly show ONLY the single current active Main Quest (zero future spoilers!)
  const activeMainQuest = save.mainQuestIndex < MAIN_QUESTS.length ? MAIN_QUESTS[save.mainQuestIndex] : null;
  const mainList: QuestDef[] = activeMainQuest ? [activeMainQuest] : [];

  // Strictly show ONLY accepted & unclaimed Side Quests (hidden until accepted at Guild!)
  const sideList: QuestDef[] = SIDE_QUESTS.filter(
    (q) => save.acceptedSideQuests.includes(q.id) && !save.claimedSideQuests.includes(q.id)
  );

  const visibleList = tab === 'main' ? mainList : sideList;
  const [selectedId, setSelectedId] = useState<string | null>(visibleList[0]?.id ?? null);

  useEffect(() => {
    if (!visibleList.some((q) => q.id === selectedId)) {
      setSelectedId(visibleList[0]?.id ?? null);
    }
  }, [tab, save.mainQuestIndex, save.acceptedSideQuests, save.claimedSideQuests]);

  const selectedQuest = visibleList.find((q) => q.id === selectedId) || visibleList[0] || null;
  const canClaim = selectedQuest ? selectedQuest.isComplete(save) : false;

  return (
    <div className="modal-backdrop" data-testid="quests-modal" onClick={onClose}>
      <div className="glass-modal quest-rpg-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head-row">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
            <ScrollText size={20} color="#e7c278" />
            <h2 className="modal-title">{t.questsTitle}</h2>
          </div>
          <button type="button" className="btn-icon-close" onClick={onClose} aria-label={t.close}>
            <X size={18} />
          </button>
        </div>

        {/* Main / Side Tabs */}
        <div className="quest-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'main'}
            data-testid="quest-tab-main"
            className={`quest-tab-btn${tab === 'main' ? ' active' : ''}`}
            onClick={() => setTab('main')}
          >
            <span>{t.questTabMain}</span>
            <span className="quest-tab-badge">{mainList.length}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'side'}
            data-testid="quest-tab-side"
            className={`quest-tab-btn${tab === 'side' ? ' active' : ''}`}
            onClick={() => setTab('side')}
          >
            <span>{t.questTabSide}</span>
            <span className="quest-tab-badge">{sideList.length}</span>
          </button>
        </div>

        {/* Classic Dual-Column RPG Quest Log */}
        <div className="quest-dual-grid">
          {/* Left Column: Quest List */}
          <div className="quest-list-col" data-testid="quest-list-col">
            {visibleList.length === 0 ? (
              <div className="quest-empty-state" data-testid="quest-empty-state">
                <p>{tab === 'main' ? t.questAllMainDone : t.questNoSideEmpty}</p>
              </div>
            ) : (
              visibleList.map((q) => {
                const ready = q.isComplete(save);
                const active = selectedQuest?.id === q.id;
                return (
                  <button
                    key={q.id}
                    type="button"
                    data-testid={`quest-item-${q.id}`}
                    className={`quest-list-item${active ? ' active' : ''}${ready ? ' is-ready' : ''}`}
                    onClick={() => setSelectedId(q.id)}
                  >
                    {ready ? <CheckSquare size={16} color="#34D399" /> : <Square size={16} />}
                    <div className="quest-item-text">
                      {q.chapterLabel && <span className="quest-chapter-tag">{q.chapterLabel[locale]}</span>}
                      <strong>{q.title[locale]}</strong>
                    </div>
                    <em className={`quest-status-chip ${ready ? 'ready' : ''}`}>
                      {ready ? t.questDone : t.questTodo}
                    </em>
                  </button>
                );
              })
            )}
          </div>

          {/* Right Column: Quest Details & Visual Rewards */}
          <div className="quest-detail-col" data-testid="quest-detail-col">
            {selectedQuest ? (
              <>
                <div className="quest-detail-block">
                  <span className="eyebrow-gold">{t.questDetailsLabel}</span>
                  <h3 className="quest-detail-title">{selectedQuest.title[locale]}</h3>
                  <p className="quest-story-p">{selectedQuest.story[locale]}</p>
                </div>

                <div className="quest-objective-card">
                  <span className="eyebrow-gold">{t.questObjectiveLabel}</span>
                  <p>{selectedQuest.objective[locale]}</p>
                  <div className={`quest-progress-pill${canClaim ? ' ready' : ''}`}>
                    {selectedQuest.progressText(save, locale)}
                  </div>
                </div>

                <div className="quest-rewards-block">
                  <span className="eyebrow-gold">{t.questRewardsLabel}</span>
                  <div className="reward-cards-row">
                    {selectedQuest.rewards.gold && (
                      <div className="reward-card">
                        <Coins size={16} color="#FBBF24" />
                        <strong>+{selectedQuest.rewards.gold} G</strong>
                        <span>{t.statGold}</span>
                      </div>
                    )}
                    {selectedQuest.rewards.fame && (
                      <div className="reward-card">
                        <Award size={16} color="#F472B6" />
                        <strong>+{selectedQuest.rewards.fame}</strong>
                        <span>{t.statFame}</span>
                      </div>
                    )}
                    {selectedQuest.rewards.potions && (
                      <div className="reward-card">
                        <FlaskConical size={16} color="#34D399" />
                        <strong>×{selectedQuest.rewards.potions}</strong>
                        <span>{t.statPotions}</span>
                      </div>
                    )}
                    {selectedQuest.rewards.titleBadge && (
                      <div className="reward-card is-title">
                        <Award size={16} color="#E7C278" />
                        <strong>{selectedQuest.rewards.titleBadge[locale]}</strong>
                      </div>
                    )}
                  </div>
                </div>

                <div className="quest-detail-actions">
                  {onTogglePinQuest && (
                    <button
                      type="button"
                      className={pinnedQuestIds.includes(selectedQuest.id) ? 'btn-gold-xs' : 'btn-glass-sm'}
                      data-testid="quest-pin-btn"
                      onClick={() => onTogglePinQuest(selectedQuest.id)}
                    >
                      <Pin size={14} />
                      <span>
                        {pinnedQuestIds.includes(selectedQuest.id)
                          ? locale === 'en' ? 'Pinned' : '已釘選追蹤'
                          : locale === 'en' ? 'Pin to HUD' : '釘選至右上追蹤'}
                      </span>
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn-gold-lg"
                    disabled={!canClaim}
                    data-testid="quest-claim-btn"
                    onClick={() => onClaimQuest(selectedQuest)}
                  >
                    {t.questClaimBtn}
                  </button>
                  {selectedQuest.category === 'side' && (
                    <button
                      type="button"
                      className="btn-glass-sm"
                      data-testid="quest-abandon-btn"
                      onClick={() => onAbandonSideQuest(selectedQuest.id)}
                    >
                      <Trash2 size={14} />
                      <span>{t.questAbandonBtn}</span>
                    </button>
                  )}
                </div>
              </>
            ) : (
              <div className="quest-empty-state">
                <p>{tab === 'main' ? t.questAllMainDone : t.questNoSideEmpty}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
