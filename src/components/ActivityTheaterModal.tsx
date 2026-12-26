import React, { useEffect, useState } from 'react';
import { FastForward, Sparkles } from 'lucide-react';
import { ActivityTheaterResult, ApostleId, Locale } from '../types';
import { Translations } from '../i18n';
import { CG_LIST } from '../data/gameData';

interface ActivityTheaterModalProps {
  t: Translations;
  locale: Locale;
  apostle: ApostleId;
  result: ActivityTheaterResult;
  onFinish: () => void;
}

export const ActivityTheaterModal: React.FC<ActivityTheaterModalProps> = ({
  t,
  locale,
  apostle,
  result,
  onFinish,
}) => {
  const [progress, setProgress] = useState(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    setProgress(0);
    setDone(false);
    const start = performance.now();
    const duration = 1850;
    let rafId = 0;

    const tick = (now: number) => {
      const ratio = Math.min(1, (now - start) / duration);
      setProgress(Math.round(ratio * 100));
      if (ratio >= 1) {
        setDone(true);
        return;
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [result]);

  const activeLine =
    progress < 52 ? result.lines[0] : result.lines[Math.min(1, result.lines.length - 1)];
  const cgObj = result.unlockedCg ? CG_LIST.find((c) => c.id === result.unlockedCg) : null;

  return (
    <div className="modal-backdrop" data-testid="activity-theater-modal">
      <div className="glass-modal theater-modal">
        <div className="theater-header">
          <div>
            <span className="eyebrow-gold">{result.subtitle}</span>
            <h2 className="modal-title">{result.title}</h2>
          </div>
          {!done && (
            <button
              type="button"
              className="btn-glass-sm"
              data-testid="theater-skip-btn"
              onClick={() => {
                setProgress(100);
                setDone(true);
              }}
            >
              <FastForward size={14} />
              <span>{t.theaterFastForward}</span>
            </button>
          )}
        </div>

        <div className="theater-stage-row">
          <img
            src={`./assets/standees/${apostle}.webp`}
            alt={t.apostleNames[apostle]}
            className={`theater-standee${done ? ' is-celebrating' : ' is-working'}`}
          />
          <div className="theater-dialogue-col">
            <div className="speech-card">
              <p>{activeLine}</p>
            </div>

            <div className="progress-wrap">
              <div className="progress-meta">
                <span>{done ? (result.isGreatSuccess ? t.theaterGreatSuccess : t.theaterSuccess) : t.theaterWorking}</span>
                <span>{progress}%</span>
              </div>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${progress}%` }} />
              </div>
            </div>

            {done && (
              <div className="theater-result-box">
                <div className={`result-stamp${result.isGreatSuccess ? ' great' : ''}`}>
                  {result.isGreatSuccess ? t.theaterGreatSuccess : t.theaterSuccess}
                </div>

                <div className="delta-pills">
                  {result.deltas.map((d, idx) => (
                    <span key={idx} className={`delta-pill ${d.positive ? 'pos' : 'neg'}`}>
                      {d.label} {d.value}
                    </span>
                  ))}
                </div>

                {cgObj && (
                  <div className="cg-unlock-banner">
                    <Sparkles size={15} />
                    <span>
                      {t.theaterCgUnlocked} — {cgObj.title[locale]}
                    </span>
                  </div>
                )}

                <button
                  type="button"
                  className="btn-gold-lg"
                  data-testid="theater-continue-btn"
                  onClick={onFinish}
                >
                  {t.theaterContinue}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
