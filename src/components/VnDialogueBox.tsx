import React from 'react';
import { Sparkles } from 'lucide-react';
import { ApostleId, Locale } from '../types';
import { Translations } from '../i18n';
import { APOSTLES } from '../data/gameData';

interface VnDialogueBoxProps {
  t: Translations;
  locale: Locale;
  apostle: ApostleId;
  text: string;
  align?: 'left' | 'center';
  onDismiss: () => void;
}

export const VnDialogueBox: React.FC<VnDialogueBoxProps> = ({
  t,
  locale,
  apostle,
  text,
  align = 'center',
  onDismiss,
}) => {
  const def = APOSTLES.find((a) => a.id === apostle) || APOSTLES[0];

  return (
    <div
      className={`vn-dialogue-wrap${align === 'left' ? ' is-left' : ''}`}
      data-testid="vn-dialogue-box"
      role="status"
      aria-live="polite"
      onClick={onDismiss}
    >
      <div className="vn-nameplate" style={{ borderColor: def.accent }}>
        <Sparkles size={13} style={{ color: def.accent }} />
        <strong>{t.apostleNames[apostle]}</strong>
        <span className="vn-nameplate-title">{def.title[locale]}</span>
      </div>
      <div className="vn-dialogue-panel">
        <p className="vn-dialogue-text">{text}</p>
        <span className="vn-dialogue-caret" aria-hidden="true">
          ▾
        </span>
      </div>
    </div>
  );
};
