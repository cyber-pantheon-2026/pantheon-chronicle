import React, { useEffect, useRef, useState } from 'react';
import { Fish, Flame, Hammer, Leaf, Utensils, X } from 'lucide-react';
import type { AlchemyIngredientId, Locale } from '../types';
import {
  evaluateBlacksmithScore,
  evaluateGatheringScore,
  evaluateTavernScore,
  RIVERSIDE_FISH_TABLE,
  rollFishCatch,
  type FishSpeciesDef,
  type JobMinigameKind,
  type JobMinigameOutcome,
} from '../engine/jobMinigames';
import { ALCHEMY_INGREDIENT_MAP } from '../engine/chronicleV2';

interface JobMinigameModalProps {
  kind: JobMinigameKind;
  locale: Locale;
  onComplete: (outcome: JobMinigameOutcome) => void;
  onClose: () => void;
}

const TAVERN_MENU = [
  { id: 'ramen', icon: '🍜', label: { 'zh-TW': '星光拉麵', en: 'Star Ramen', ja: '星光ラーメン' } },
  { id: 'ale', icon: '🍺', label: { 'zh-TW': '蜂蜜麥酒', en: 'Honey Ale', ja: '蜂蜜エール' } },
  { id: 'bread', icon: '🥐', label: { 'zh-TW': '精靈可頌', en: 'Elven Pastry', ja: 'クロワッサン' } },
  { id: 'tea', icon: '🫖', label: { 'zh-TW': '魔導紅茶', en: 'Arcane Tea', ja: '魔導紅茶' } },
];

const GATHER_POOL: AlchemyIngredientId[] = ['sunleaf', 'moonmoss', 'emberroot', 'frostcap', 'windbloom', 'star_salt'];

export const JobMinigameModal: React.FC<JobMinigameModalProps> = ({
  kind,
  locale,
  onComplete,
  onClose,
}) => {
  // ── 1. RIVERSIDE FISHING STATE (Wandering Sword Style Pond + Tension Reel-In) ──
  const [fishPhase, setFishPhase] = useState<'ready' | 'waiting' | 'reeling' | 'caught'>('ready');
  const [fishProgress, setFishProgress] = useState(20);
  const [tension, setTension] = useState(35);
  const [caughtFish, setCaughtFish] = useState<FishSpeciesDef | null>(null);
  const holdingReelRef = useRef(false);

  useEffect(() => {
    if (kind !== 'fishing' || fishPhase !== 'waiting') return;
    const tId = setTimeout(() => {
      setFishPhase('reeling');
      setFishProgress(25);
      setTension(30);
    }, 1100);
    return () => clearTimeout(tId);
  }, [kind, fishPhase]);

  useEffect(() => {
    if (kind !== 'fishing' || fishPhase !== 'reeling') return;
    const iv = setInterval(() => {
      setTension((prev) => {
        const next = holdingReelRef.current ? prev + 6.5 : prev - 5.5;
        return Math.max(0, Math.min(100, next));
      });
      setFishProgress((prev) => {
        const next = holdingReelRef.current ? prev + 7.5 : prev - 1.5;
        if (next >= 100) {
          const fish = rollFishCatch(Math.random());
          setCaughtFish(fish);
          setFishPhase('caught');
          return 100;
        }
        return Math.max(0, next);
      });
    }, 90);
    return () => clearInterval(iv);
  }, [kind, fishPhase]);

  // ── 2. BLACKSMITH FORGE RHYTHM STATE ──
  const [forgeNeedle, setForgeNeedle] = useState(12);
  const [forgeRound, setForgeRound] = useState(0);
  const [forgePerfect, setForgePerfect] = useState(0);
  const [forgeGood, setForgeGood] = useState(0);
  const [forgeMsg, setForgeMsg] = useState('');
  const forgeDirRef = useRef(1);
  const forgePosRef = useRef(12);

  useEffect(() => {
    if (kind !== 'blacksmith' || forgeRound >= 5) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      forgePosRef.current += forgeDirRef.current * (105 + forgeRound * 12) * dt;
      if (forgePosRef.current >= 100) {
        forgePosRef.current = 100;
        forgeDirRef.current = -1;
      } else if (forgePosRef.current <= 0) {
        forgePosRef.current = 0;
        forgeDirRef.current = 1;
      }
      setForgeNeedle(forgePosRef.current);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [kind, forgeRound]);

  const handleForgeStrike = () => {
    if (forgeRound >= 5) return;
    const p = forgePosRef.current;
    let pAdd = 0;
    let gAdd = 0;
    if (p >= 43 && p <= 57) {
      pAdd = 1;
      setForgeMsg('🔥 PERFECT! 火花四濺！');
    } else if (p >= 30 && p <= 70) {
      gAdd = 1;
      setForgeMsg('✨ GOOD! 精準鍛打！');
    } else {
      setForgeMsg('💨 MISS! 力道偏移！');
    }
    const nextRound = forgeRound + 1;
    const nextP = forgePerfect + pAdd;
    const nextG = forgeGood + gAdd;
    setForgePerfect(nextP);
    setForgeGood(nextG);
    setForgeRound(nextRound);
    if (nextRound >= 5) {
      setTimeout(() => onComplete(evaluateBlacksmithScore(nextP, nextG)), 650);
    }
  };

  // ── 3. TAVERN SERVICE ORDER RUSH STATE ──
  const [tavernTime, setTavernTime] = useState(14);
  const [tavernOrder, setTavernOrder] = useState(() => TAVERN_MENU[0]);
  const [tavernServed, setTavernServed] = useState(0);
  const [tavernCombo, setTavernCombo] = useState(0);
  const [tavernMaxCombo, setTavernMaxCombo] = useState(0);

  useEffect(() => {
    if (kind !== 'tavern' || tavernTime <= 0) return;
    const iv = setInterval(() => {
      setTavernTime((s) => {
        if (s <= 1) {
          clearInterval(iv);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(iv);
  }, [kind, tavernTime <= 0]);

  // ── 4. CLIFFSIDE HERB & ORE GATHERING STATE ──
  const [gatherSpots, setGatherSpots] = useState<Array<{ id: number; ing: AlchemyIngredientId; x: number; y: number; picked: boolean }>>(() =>
    Array.from({ length: 7 }, (_, idx) => ({
      id: idx,
      ing: GATHER_POOL[idx % GATHER_POOL.length],
      x: 12 + ((idx * 17) % 74),
      y: 16 + ((idx * 29) % 66),
      picked: false,
    }))
  );
  const [gatherBag, setGatherBag] = useState<Partial<Record<AlchemyIngredientId, number>>>({});

  const pickedCount = gatherSpots.filter((s) => s.picked).length;

  // 100% Keyboard Playability across ALL 4 Minigames: Space OR F triggers primary action!
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'escape') {
        e.preventDefault();
        onClose();
        return;
      }

      const isAction = e.code === 'Space' || k === 'f';
      if (kind === 'fishing' && isAction) {
        e.preventDefault();
        if (fishPhase === 'ready') {
          setFishPhase('waiting');
        } else if (fishPhase === 'reeling') {
          holdingReelRef.current = true;
          setFishProgress((p) => {
            const next = Math.min(100, p + 18);
            if (next >= 100) {
              const fish = rollFishCatch(Math.random());
              setCaughtFish(fish);
              setFishPhase('caught');
            }
            return next;
          });
        } else if (fishPhase === 'caught' && caughtFish) {
          onComplete({
            kind: 'fishing',
            timeCostMin: 60,
            goldEarned: caughtFish.sellGold,
            fameEarned: caughtFish.rarity === 'rare' ? 8 : 3,
            meritEarned: 8,
            harvestedHerbs: caughtFish.bonusIngredient ? { [caughtFish.bonusIngredient]: 1 } : {},
            grade: caughtFish.rarity === 'rare' ? 'S' : caughtFish.rarity === 'uncommon' ? 'A' : 'B',
            summary: {
              'zh-TW': `釣獲 ${caughtFish.name['zh-TW']}！售出 +${caughtFish.sellGold}G`,
              en: `Caught ${caughtFish.name.en}! +${caughtFish.sellGold}G`,
              ja: `${caughtFish.name.ja}を釣った！+${caughtFish.sellGold}G`,
            },
          });
        }
      } else if (kind === 'blacksmith' && isAction) {
        e.preventDefault();
        handleForgeStrike();
      } else if (kind === 'tavern') {
        if (tavernTime <= 0 && isAction) {
          e.preventDefault();
          onComplete(evaluateTavernScore(tavernServed, tavernMaxCombo));
        } else if (tavernTime > 0 && (isAction || ['1', '2', '3', '4'].includes(k))) {
          e.preventDefault();
          const chosen = isAction
            ? tavernOrder
            : TAVERN_MENU[Number(k) - 1];
          if (chosen && chosen.id === tavernOrder.id) {
            const nextC = tavernCombo + 1;
            setTavernServed((s) => s + 1);
            setTavernCombo(nextC);
            setTavernMaxCombo((mx) => Math.max(mx, nextC));
            setTavernOrder(TAVERN_MENU[Math.floor(Math.random() * TAVERN_MENU.length)]);
          } else {
            setTavernCombo(0);
          }
        }
      } else if (kind === 'gathering' && isAction) {
        e.preventDefault();
        const nextSpot = gatherSpots.find((s) => !s.picked);
        if (nextSpot) {
          setGatherSpots((prev) => prev.map((x) => (x.id === nextSpot.id ? { ...x, picked: true } : x)));
          setGatherBag((prev) => ({ ...prev, [nextSpot.ing]: (prev[nextSpot.ing] || 0) + 1 }));
        } else if (pickedCount > 0) {
          onComplete(evaluateGatheringScore(gatherBag));
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (kind === 'fishing' && (e.code === 'Space' || e.key.toLowerCase() === 'f')) {
        holdingReelRef.current = false;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  });

  return (
    <div className="modal-backdrop" data-testid={`job-minigame-${kind}`}>
      <div className="glass-panel v2-modal-wide" style={{ maxWidth: 680, width: '94vw' }}>
        <div className="modal-header-row" style={{ marginBottom: '0.8rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {kind === 'fishing' && <Fish size={20} color="#38BDF8" />}
            {kind === 'blacksmith' && <Hammer size={20} color="#F97316" />}
            {kind === 'tavern' && <Utensils size={20} color="#FACC15" />}
            {kind === 'gathering' && <Leaf size={20} color="#4ADE80" />}
            <h2 style={{ margin: 0, fontSize: '1.1rem' }}>
              {kind === 'fishing' && (locale === 'en' ? 'Lv.1 Riverside Fishpond' : '🎣 河畔釣魚碼頭（Lv.1 釣點）')}
              {kind === 'blacksmith' && (locale === 'en' ? 'Blacksmith Forge Rhythm' : '🔨 鐵匠鋪打鐵鍛造')}
              {kind === 'tavern' && (locale === 'en' ? 'Tavern Order Rush' : '🍳 酒館料理出餐')}
              {kind === 'gathering' && (locale === 'en' ? 'Cliffside Herb & Ore Gathering' : '🌿 崖邊採藥與採礦')}
            </h2>
          </div>
          <button type="button" className="btn-icon-sm" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        {/* ── FISHING UI (with Wandering Sword Fish Drop Table!) ── */}
        {kind === 'fishing' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1.35fr 0.9fr', gap: '0.85rem' }}>
            <div className="v2-subbox" style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
              <div style={{ textAlign: 'center', padding: '1rem 0.5rem', background: 'linear-gradient(180deg, rgba(14,116,144,0.35), rgba(15,23,42,0.75))', borderRadius: 12 }}>
                <div style={{ fontSize: '2.2rem' }}>
                  {fishPhase === 'ready' && '🎣'}
                  {fishPhase === 'waiting' && '〰️🔴〰️'}
                  {fishPhase === 'reeling' && '💦🐟💦'}
                  {fishPhase === 'caught' && (caughtFish?.icon || '🐟')}
                </div>
                <div style={{ fontSize: '0.88rem', marginTop: '0.4rem', color: '#E0F2FE' }}>
                  {fishPhase === 'ready' && '按下「拋竿」投入星光河面！'}
                  {fishPhase === 'waiting' && '浮標微動中……等待魚兒咬鉤！'}
                  {fishPhase === 'reeling' && '魚上鉤了！連續點擊或按住「拉竿收線」！'}
                  {fishPhase === 'caught' && `🎉 釣起 ${caughtFish?.name[locale]}（+${caughtFish?.sellGold}G）！`}
                </div>
              </div>

              {fishPhase === 'reeling' && (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem' }}>
                    <span>拉竿進度</span><b>{Math.round(fishProgress)}%</b>
                  </div>
                  <div className="mini-bar" style={{ height: 10, marginBottom: '0.45rem' }}>
                    <div style={{ width: `${fishProgress}%`, background: '#38BDF8' }} />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem' }}>
                    <span>魚線張力</span><b>{Math.round(tension)}%</b>
                  </div>
                  <div className="mini-bar" style={{ height: 8 }}>
                    <div style={{ width: `${tension}%`, background: tension > 80 ? '#EF4444' : '#34D399' }} />
                  </div>
                </div>
              )}

              {fishPhase === 'ready' && (
                <button type="button" className="btn-gold-lg" data-testid="fish-cast-btn" onClick={() => setFishPhase('waiting')}>
                  🎣 [Space / F] 拋竿下鉤（⏱️ 1.0h）
                </button>
              )}
              {fishPhase === 'reeling' && (
                <button
                  type="button"
                  className="btn-gold-lg"
                  data-testid="fish-reel-btn"
                  onMouseDown={() => { holdingReelRef.current = true; }}
                  onMouseUp={() => { holdingReelRef.current = false; }}
                  onMouseLeave={() => { holdingReelRef.current = false; }}
                  onClick={() => setFishProgress((p) => Math.min(100, p + 18))}
                >
                  ⚡ 拉竿收線 (Reel In!)
                </button>
              )}
              {fishPhase === 'caught' && caughtFish && (
                <button
                  type="button"
                  className="btn-gold-lg"
                  data-testid="fish-claim-btn"
                  onClick={() =>
                    onComplete({
                      kind: 'fishing',
                      timeCostMin: 60,
                      goldEarned: caughtFish.sellGold,
                      fameEarned: caughtFish.rarity === 'rare' ? 8 : 3,
                      meritEarned: 8,
                      harvestedHerbs: caughtFish.bonusIngredient ? { [caughtFish.bonusIngredient]: 1 } : {},
                      grade: caughtFish.rarity === 'rare' ? 'S' : caughtFish.rarity === 'uncommon' ? 'A' : 'B',
                      summary: {
                        'zh-TW': `釣獲 ${caughtFish.name['zh-TW']}！售出 +${caughtFish.sellGold}G`,
                        en: `Caught ${caughtFish.name.en}! +${caughtFish.sellGold}G`,
                        ja: `${caughtFish.name.ja}を釣った！+${caughtFish.sellGold}G`,
                      },
                    })
                  }
                >
                  ✅ 收下漁獲 (+{caughtFish.sellGold}G)
                </button>
              )}
            </div>

            {/* Right: Wandering Sword-style Fishpond Drop Table */}
            <div className="v2-subbox">
              <div style={{ fontWeight: 700, fontSize: '0.86rem', color: '#FDE047', marginBottom: '0.5rem' }}>
                📜 Lv.1 釣點魚種表
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                {RIVERSIDE_FISH_TABLE.map((f) => (
                  <div key={f.id} className="v2-item-row">
                    <span>{f.icon} <b>{f.name[locale]}</b></span>
                    <span style={{ color: f.rarity === 'rare' ? '#FDE047' : '#94A3B8' }}>{f.chancePct}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── BLACKSMITH FORGE UI ── */}
        {kind === 'blacksmith' && (
          <div className="v2-subbox" style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem' }}>
              <span><Flame size={15} style={{ verticalAlign: 'middle' }} /> 鍛造回合：<b>{Math.min(5, forgeRound)} / 5</b></span>
              <span>🔥 Perfect ×<b>{forgePerfect}</b> · Good ×<b>{forgeGood}</b></span>
            </div>
            <div className="haggle-track" style={{ height: 32 }}>
              <div className="haggle-gold-zone" style={{ left: '30%', width: '40%', opacity: 0.45 }} />
              <div className="haggle-gold-zone" style={{ left: '43%', width: '14%', background: '#F97316' }} />
              <div className="haggle-needle" style={{ left: `${forgeNeedle}%` }} />
            </div>
            {forgeMsg && <div className="alchemy-alert">{forgeMsg}</div>}
            <button
              type="button"
              className="btn-gold-lg"
              data-testid="forge-strike-btn"
              disabled={forgeRound >= 5}
              onClick={handleForgeStrike}
            >
              🔨 [Space / F] 精準敲擊鐵砧！(⏱️ 1.5h)
            </button>
          </div>
        )}

        {/* ── TAVERN ORDER RUSH UI ── */}
        {kind === 'tavern' && (
          <div className="v2-subbox" style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
              <span>⏱️ 剩餘：<b>{tavernTime}s</b></span>
              <span>🍽️ 已出餐：<b>{tavernServed}</b> · Combo ×<b>{tavernCombo}</b></span>
            </div>
            <div style={{ textAlign: 'center', padding: '0.9rem', background: 'rgba(250,204,21,0.1)', borderRadius: 12 }}>
              <div style={{ fontSize: '0.82rem', color: '#CBD5E1' }}>客人點單：</div>
              <div style={{ fontSize: '2.1rem', margin: '0.2rem 0' }}>{tavernOrder.icon}</div>
              <strong style={{ color: '#FDE047' }}>{tavernOrder.label[locale]}</strong>
            </div>
            {tavernTime > 0 ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.5rem' }}>
                {TAVERN_MENU.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    className="btn-glass-lg"
                    data-testid={`tavern-dish-${m.id}`}
                    onClick={() => {
                      if (m.id === tavernOrder.id) {
                        const nextC = tavernCombo + 1;
                        setTavernServed((s) => s + 1);
                        setTavernCombo(nextC);
                        setTavernMaxCombo((mx) => Math.max(mx, nextC));
                        setTavernOrder(TAVERN_MENU[Math.floor(Math.random() * TAVERN_MENU.length)]);
                      } else {
                        setTavernCombo(0);
                      }
                    }}
                  >
                    <span style={{ fontSize: '1.3rem' }}>{m.icon}</span>
                  </button>
                ))}
              </div>
            ) : (
              <button
                type="button"
                className="btn-gold-lg"
                data-testid="tavern-finish-btn"
                onClick={() => onComplete(evaluateTavernScore(tavernServed, tavernMaxCombo))}
              >
                💰 領取酒館薪資與小費
              </button>
            )}
          </div>
        )}

        {/* ── CLIFFSIDE HERB & ORE GATHERING UI ── */}
        {kind === 'gathering' && (
          <div className="v2-subbox" style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem' }}>
              <span>🌿 點擊閃光草藥與礦脈採集（直接入庫鍊金背包！）</span>
              <b>{pickedCount} / {gatherSpots.length}</b>
            </div>
            <div
              style={{
                position: 'relative',
                height: 220,
                borderRadius: 12,
                background: 'linear-gradient(160deg, #1e3a2f, #172554)',
                border: '1px solid rgba(74,222,128,0.35)',
                overflow: 'hidden',
              }}
            >
              {gatherSpots.map((sp) => {
                const def = ALCHEMY_INGREDIENT_MAP[sp.ing];
                if (sp.picked) return null;
                return (
                  <button
                    key={sp.id}
                    type="button"
                    data-testid={`gather-node-${sp.id}`}
                    style={{
                      position: 'absolute',
                      left: `${sp.x}%`,
                      top: `${sp.y}%`,
                      padding: '0.35rem 0.55rem',
                      borderRadius: 999,
                      border: `1px solid ${def.color}`,
                      background: 'rgba(15,23,42,0.88)',
                      color: '#FFF',
                      cursor: 'pointer',
                      fontSize: '0.82rem',
                    }}
                    onClick={() => {
                      setGatherSpots((prev) => prev.map((x) => (x.id === sp.id ? { ...x, picked: true } : x)));
                      setGatherBag((prev) => ({ ...prev, [sp.ing]: (prev[sp.ing] || 0) + 1 }));
                    }}
                  >
                    {def.icon} {def.name[locale]}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              className="btn-gold-lg"
              data-testid="gather-finish-btn"
              disabled={pickedCount === 0}
              onClick={() => onComplete(evaluateGatheringScore(gatherBag))}
            >
              🎒 結束採集並收入鍊金背包（已採 {pickedCount} 份 · ⏱️ 1.0h）
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
