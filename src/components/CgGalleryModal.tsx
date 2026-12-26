import React, { useState } from 'react';
import { Lock, X } from 'lucide-react';
import { CgId, Locale } from '../types';
import { Translations } from '../i18n';
import { CG_LIST } from '../data/gameData';

interface CgGalleryModalProps {
  t: Translations;
  locale: Locale;
  unlockedCgs: CgId[];
  onClose: () => void;
}

export const CgGalleryModal: React.FC<CgGalleryModalProps> = ({ t, locale, unlockedCgs, onClose }) => {
  const [viewing, setViewing] = useState<CgId | null>(null);
  const activeCg = viewing ? CG_LIST.find((c) => c.id === viewing) : null;

  return (
    <div className="modal-backdrop" data-testid="cg-gallery-modal" onClick={onClose}>
      <div className="glass-modal wide-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head-row">
          <h2 className="modal-title">
            {t.cgTitle} ({unlockedCgs.length} / {CG_LIST.length})
          </h2>
          <button type="button" className="btn-icon-close" onClick={onClose} aria-label={t.close}>
            <X size={18} />
          </button>
        </div>

        {activeCg ? (
          <div className="cg-lightbox">
            <img src={activeCg.img} alt={activeCg.title[locale]} className="cg-full-img" />
            <div className="cg-lightbox-bar">
              <strong>{activeCg.title[locale]}</strong>
              <button type="button" className="btn-glass-sm" onClick={() => setViewing(null)}>
                {t.close}
              </button>
            </div>
          </div>
        ) : (
          <div className="cg-grid">
            {CG_LIST.map((cg) => {
              const unlocked = unlockedCgs.includes(cg.id);
              return (
                <button
                  key={cg.id}
                  type="button"
                  className={`cg-card${unlocked ? ' unlocked' : ' locked'}`}
                  disabled={!unlocked}
                  onClick={() => unlocked && setViewing(cg.id)}
                >
                  <div className="cg-thumb-wrap">
                    {unlocked ? (
                      <img src={cg.img} alt={cg.title[locale]} />
                    ) : (
                      <div className="cg-locked-placeholder">
                        <Lock size={24} />
                        <span>{t.cgLocked}</span>
                      </div>
                    )}
                  </div>
                  <div className="cg-card-meta">
                    <strong>{cg.title[locale]}</strong>
                    <span>{cg.hint[locale]}</span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
