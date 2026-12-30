import React, { useEffect, useRef, useState } from 'react';
import { Check, Handshake, X } from 'lucide-react';
import type { Locale } from '../types';
import {
  computeHaggledPrice,
  evaluateHaggleStrike,
  HAGGLE_CONFIGS,
  type HaggleRisk,
} from '../engine/chronicleV2';

interface HaggleModalProps {
  locale: Locale;
  mode: 'buy' | 'sell';
  itemLabel: string;
  merchantName: string;
  basePrice: number;
  onConfirm: (finalPrice: number) => void;
  onFailed: () => void;
  onCancel: () => void;
}

export const HaggleModal: React.FC<HaggleModalProps> = ({
  locale,
  mode,
  itemLabel,
  merchantName,
  basePrice,
  onConfirm,
  onFailed,
  onCancel,
}) => {
  const [risk, setRisk] = useState<HaggleRisk>('medium');
  const [started, setStarted] = useState(false);
  const [needle, setNeedle] = useState(10);
  const [patience, setPatience] = useState(100);
  const [bonusPct, setBonusPct] = useState(0);
  const [hits, setHits] = useState(0);
  const [feedback, setFeedback] = useState<string>('');
  const dirRef = useRef(1);
  const posRef = useRef(10);

  const cfg = HAGGLE_CONFIGS[risk];
  const currentPrice = computeHaggledPrice(basePrice, mode, bonusPct, risk);

  useEffect(() => {
    if (!started || patience <= 0 || hits >= cfg.maxHits) return;
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      posRef.current += dirRef.current * cfg.needleSpeed * dt;
      if (posRef.current >= 100) {
        posRef.current = 100;
        dirRef.current = -1;
      } else if (posRef.current <= 0) {
        posRef.current = 0;
        dirRef.current = 1;
      }
      setNeedle(posRef.current);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [started, patience, hits, cfg.needleSpeed, cfg.maxHits]);

  const handleStrike = () => {
    if (!started || patience <= 0 || hits >= cfg.maxHits) return;
    const res = evaluateHaggleStrike(posRef.current, risk);
    if (res.hit) {
      const nextBonus = Math.min(cfg.maxPctSwing, bonusPct + res.bonusPct);
      setBonusPct(nextBonus);
      setHits((h) => h + 1);
      setFeedback(
        locale === 'en'
          ? `✨ Bullseye! ${mode === 'sell' ? '+' : '-'}${Math.round(nextBonus * 100)}%`
          : locale === 'ja'
          ? `✨ 成功！ ${mode === 'sell' ? '+' : '-'}${Math.round(nextBonus * 100)}%`
          : `✨ 精準命中金色區！目前議價幅度 ${mode === 'sell' ? '+' : '-'}${Math.round(nextBonus * 100)}%`
      );
    } else {
      const nextPat = Math.max(0, patience - res.patienceLoss);
      setPatience(nextPat);
      setFeedback(
        nextPat <= 0
          ? locale === 'en'
            ? '💢 Merchant lost patience! Deal cancelled!'
            : locale === 'ja'
            ? '💢 商人の忍耐が尽きました！交渉決裂！'
            : '💢 商人耐心歸零，交易破局！'
          : locale === 'en'
          ? `⚠️ Missed! Merchant Patience -${res.patienceLoss}%`
          : locale === 'ja'
          ? `⚠️ 失敗！忍耐 -${res.patienceLoss}%`
          : `⚠️ 喊價失手！商人耐心 -${res.patienceLoss}%`
      );
      if (nextPat <= 0) {
        setTimeout(() => onFailed(), 900);
      }
    }
  };

  return (
    <div className="modal-backdrop" data-testid="haggle-modal">
      <div className="glass-panel" style={{ maxWidth: 480, width: '92vw', padding: '1.2rem' }}>
        <div className="modal-header-row">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Handshake size={20} color="#FACC15" />
            <h3 style={{ margin: 0 }}>
              {locale === 'en' ? 'Merchant Haggling' : locale === 'ja' ? '価格交渉（値切り・釣り上げ）' : '🗣️ 商人喊價議價'}
            </h3>
          </div>
          <button type="button" className="btn-icon-sm" onClick={onCancel}>
            <X size={16} />
          </button>
        </div>

        <p style={{ margin: '0.5rem 0', fontSize: '0.88rem', color: '#CBD5E1' }}>
          {merchantName} · <b>{itemLabel}</b> ({mode === 'buy' ? (locale === 'en' ? 'Buy' : '買入') : (locale === 'en' ? 'Sell' : '賣出')})
        </p>

        <div className="haggle-price-banner">
          <span>{locale === 'en' ? 'Original' : '原價'}: <s>{basePrice} G</s></span>
          <strong style={{ color: '#FDE047', fontSize: '1.2rem' }}>→ {currentPrice} G</strong>
        </div>

        {!started ? (
          <div style={{ margin: '0.85rem 0' }}>
            <div style={{ fontSize: '0.84rem', marginBottom: '0.45rem', color: '#E2E8F0' }}>
              {locale === 'en' ? 'Select Haggling Risk Tier:' : locale === 'ja' ? '交渉リスクを選択：' : '選擇喊價風險檔位：'}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem' }}>
              {(['mild', 'medium', 'greedy'] as HaggleRisk[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  className={`btn-glass-sm${risk === r ? ' is-active-pill' : ''}`}
                  onClick={() => setRisk(r)}
                >
                  {r === 'mild'
                    ? locale === 'en' ? 'Mild ±15%' : '溫和 ±15%'
                    : r === 'medium'
                    ? locale === 'en' ? 'Medium ±28%' : '中等 ±28%'
                    : locale === 'en' ? 'Greedy ±45%' : '貪心 ±45%'}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="btn-gold-lg"
              data-testid="haggle-start-btn"
              style={{ width: '100%', marginTop: '0.85rem' }}
              onClick={() => setStarted(true)}
            >
              🗣️ {locale === 'en' ? 'Start Haggling!' : locale === 'ja' ? '交渉開始！' : '開始喊價議價！'}
            </button>
          </div>
        ) : (
          <div style={{ margin: '0.85rem 0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: '0.3rem' }}>
              <span>{locale === 'en' ? 'Merchant Patience' : '商人耐心'}</span>
              <b style={{ color: patience <= 35 ? '#F87171' : '#34D399' }}>{patience}%</b>
            </div>
            <div className="mini-bar" style={{ height: 8, marginBottom: '0.8rem' }}>
              <div style={{ width: `${patience}%`, background: patience <= 35 ? '#EF4444' : '#34D399' }} />
            </div>

            <div className="haggle-track">
              {cfg.goldZones.map(([a, b], idx) => (
                <div
                  key={idx}
                  className="haggle-gold-zone"
                  style={{ left: `${a}%`, width: `${b - a}%` }}
                />
              ))}
              <div className="haggle-needle" style={{ left: `${needle}%` }} />
            </div>

            {feedback && <div className="alchemy-alert" style={{ marginTop: '0.6rem' }}>{feedback}</div>}

            <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: '0.6rem', marginTop: '0.85rem' }}>
              <button
                type="button"
                className="btn-gold-lg"
                data-testid="haggle-strike-btn"
                style={{ width: '100%' }}
                disabled={patience <= 0 || hits >= cfg.maxHits}
                onClick={handleStrike}
              >
                🗣️ {locale === 'en' ? `Strike! (${hits}/${cfg.maxHits})` : `喊價抓準！(${hits}/${cfg.maxHits})`}
              </button>
              <button
                type="button"
                className="btn-glass-lg"
                data-testid="haggle-accept-btn"
                style={{ width: '100%' }}
                disabled={patience <= 0}
                onClick={() => onConfirm(currentPrice)}
              >
                <Check size={16} />
                <span>{locale === 'en' ? 'Deal!' : '成交'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
