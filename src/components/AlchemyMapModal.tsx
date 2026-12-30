import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Droplets, FlaskConical, RotateCcw, Sparkles, X, ZoomIn, ZoomOut } from 'lucide-react';
import type { AlchemyIngredientId, BrewedPotion, Locale, SaveState } from '../types';
import {
  ACTION_TIME_COSTS,
  ALCHEMY_BONE_ZONES,
  ALCHEMY_INGREDIENTS,
  ALCHEMY_VORTEXES,
  applyWaterLadle,
  canAffordTime,
  computeGroundPath,
  evaluatePotionNode,
  formatDurationHours,
  getPotionTierLabel,
  POTION_NODES,
  simulateStirPath,
} from '../engine/chronicleV2';

interface AlchemyMapModalProps {
  locale: Locale;
  save: SaveState;
  onClose: () => void;
  onCompleteBrew: (params: {
    consumedIngredients: Partial<Record<AlchemyIngredientId, number>>;
    newlyExplored: Array<[number, number]>;
    potion: BrewedPotion | null;
    failed: boolean;
  }) => void;
}

export const AlchemyMapModal: React.FC<AlchemyMapModalProps> = ({
  locale,
  save,
  onClose,
  onCompleteBrew,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [bottleX, setBottleX] = useState(0);
  const [bottleY, setBottleY] = useState(0);
  const [integrity, setIntegrity] = useState(100);
  const [selectedIng, setSelectedIng] = useState<AlchemyIngredientId>('sunleaf');
  const [grindRatio, setGrindRatio] = useState(1.0);
  const [consumed, setConsumed] = useState<Partial<Record<AlchemyIngredientId, number>>>({});
  const [explored, setExplored] = useState<Array<[number, number]>>(() => [...save.alchemyExplored]);
  const [statusMsg, setStatusMsg] = useState<string>('');
  const [zoom, setZoom] = useState(1.15);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ active: boolean; sx: number; sy: number; px: number; py: number }>({
    active: false,
    sx: 0,
    sy: 0,
    px: 0,
    py: 0,
  });

  const canAffordSession = canAffordTime(save.currentMinute, ACTION_TIME_COSTS.alchemy);
  const alchemistBonus = save.joinedAlchemistGuild || save.academyCoursesCompleted.includes('course_alchemy_precision');

  const availableCount = (id: AlchemyIngredientId) =>
    Math.max(0, (save.alchemyIngredients[id] || 0) - (consumed[id] || 0));

  const previewPath = useMemo(() => {
    if (availableCount(selectedIng) <= 0) return [];
    return computeGroundPath(bottleX, bottleY, selectedIng, grindRatio);
  }, [bottleX, bottleY, selectedIng, grindRatio, consumed, save.alchemyIngredients]);

  const currentNodeEval = useMemo(() => {
    const res = evaluatePotionNode(bottleX, bottleY);
    if (!res) return null;
    if (alchemistBonus && res.tier < 3 && res.distance <= 24) {
      const upgradedTier = Math.min(3, res.tier + 1) as 1 | 2 | 3;
      const mult = upgradedTier === 3 ? 1.8 : upgradedTier === 2 ? 1.35 : 1.0;
      return { ...res, tier: upgradedTier, value: Math.round(res.node.baseValue * mult) };
    }
    return res;
  }, [bottleX, bottleY, alchemistBonus]);

  // Render 2D Interactive Alchemy Map with Parchment Grid, Fog-of-War, Bones, Vortexes & Trajectory!
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    const cx = W / 2 + pan.x;
    const cy = H / 2 + pan.y;

    const toScreen = (wx: number, wy: number) => ({
      x: cx + wx * zoom,
      y: cy + wy * zoom,
    });

    // 1. Rich Violet-Parchment Alchemical Background
    const bg = ctx.createRadialGradient(cx, cy, 20, cx, cy, Math.max(W, H) * 0.72);
    bg.addColorStop(0, '#2a2146');
    bg.addColorStop(0.65, '#19132e');
    bg.addColorStop(1, '#0d0a1a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle astrolabe rings & grid
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.08)';
    ctx.lineWidth = 1;
    for (const r of [40, 80, 120, 160, 200]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r * zoom, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(cx - 240 * zoom, cy);
    ctx.lineTo(cx + 240 * zoom, cy);
    ctx.moveTo(cx, cy - 200 * zoom);
    ctx.lineTo(cx, cy + 200 * zoom);
    ctx.stroke();

    const isRevealed = (wx: number, wy: number) =>
      explored.some(([ex, ey]) => Math.hypot(wx - ex, wy - ey) <= 68);

    // 2. Bone Hazard Zones
    for (const bone of ALCHEMY_BONE_ZONES) {
      const sp = toScreen(bone.x, bone.y);
      const rev = isRevealed(bone.x, bone.y);
      ctx.save();
      ctx.fillStyle = rev ? 'rgba(239, 68, 68, 0.24)' : 'rgba(100, 116, 139, 0.12)';
      ctx.strokeStyle = rev ? 'rgba(248, 113, 113, 0.75)' : 'rgba(148, 163, 184, 0.2)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, bone.r * zoom, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.font = `${Math.round(14 * Math.min(1.3, zoom))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = rev ? '#FCA5A5' : 'rgba(148,163,184,0.35)';
      ctx.fillText('☠️', sp.x, sp.y);
      ctx.restore();
    }

    // 3. Vortex Teleporters
    for (const vx of ALCHEMY_VORTEXES) {
      const sp = toScreen(vx.x, vx.y);
      const dp = toScreen(vx.destX, vx.destY);
      const rev = isRevealed(vx.x, vx.y);
      ctx.save();
      if (rev) {
        ctx.strokeStyle = 'rgba(192, 132, 252, 0.4)';
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(sp.x, sp.y);
        ctx.lineTo(dp.x, dp.y);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.fillStyle = 'rgba(168, 85, 247, 0.28)';
      ctx.strokeStyle = '#C084FC';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, vx.r * zoom, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.font = `${Math.round(14 * Math.min(1.3, zoom))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#E9D5FF';
      ctx.fillText('🌀', sp.x, sp.y);
      ctx.restore();
    }

    // 4. Potion Effect Nodes (Revealed = full color + name; Fogged = mysterious golden '?' beacon)
    for (const node of POTION_NODES) {
      const sp = toScreen(node.x, node.y);
      const rev = isRevealed(node.x, node.y);
      ctx.save();
      ctx.fillStyle = rev ? `${node.color}33` : 'rgba(250, 204, 21, 0.1)';
      ctx.strokeStyle = rev ? node.color : 'rgba(250, 204, 21, 0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 20 * zoom, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.font = `${Math.round(15 * Math.min(1.25, zoom))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#FFF';
      ctx.fillText(rev ? node.icon : '❓', sp.x, sp.y);
      if (rev) {
        ctx.font = 'bold 11px sans-serif';
        ctx.fillStyle = '#F8FAFC';
        ctx.fillText(node.name[locale], sp.x, sp.y + 28 * zoom);
      }
      ctx.restore();
    }

    // 5. Origin Water Base (0, 0)
    const org = toScreen(0, 0);
    ctx.save();
    ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(org.x, org.y, 12 * zoom, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 6. Preview Ground Ingredient Trajectory
    if (previewPath.length > 0) {
      const ingDef = ALCHEMY_INGREDIENTS.find((i) => i.id === selectedIng);
      ctx.save();
      ctx.strokeStyle = ingDef?.color || '#FACC15';
      ctx.lineWidth = 2.6;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      const b0 = toScreen(bottleX, bottleY);
      ctx.moveTo(b0.x, b0.y);
      for (const [px, py] of previewPath) {
        const pt = toScreen(px, py);
        ctx.lineTo(pt.x, pt.y);
      }
      ctx.stroke();
      ctx.setLineDash([]);
      const last = toScreen(previewPath[previewPath.length - 1][0], previewPath[previewPath.length - 1][1]);
      ctx.fillStyle = ingDef?.color || '#FACC15';
      ctx.beginPath();
      ctx.arc(last.x, last.y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 7. Current Potion Bottle Marker
    const bp = toScreen(bottleX, bottleY);
    ctx.save();
    ctx.fillStyle = 'rgba(250, 204, 21, 0.28)';
    ctx.beginPath();
    ctx.arc(bp.x, bp.y, 16 * zoom, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1E1B4B';
    ctx.strokeStyle = '#FDE047';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(bp.x, bp.y, 11 * zoom, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.font = `${Math.round(13 * Math.min(1.2, zoom))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('⚗️', bp.x, bp.y);
    ctx.restore();
  }, [bottleX, bottleY, previewPath, selectedIng, explored, zoom, pan, locale]);

  const handleStir = () => {
    if (!canAffordSession) return;
    if (availableCount(selectedIng) <= 0 || previewPath.length === 0) {
      setStatusMsg(locale === 'en' ? 'Not enough of this ingredient!' : locale === 'ja' ? '素材が不足しています！' : '此鍊金素材庫存不足！');
      return;
    }
    const sim = simulateStirPath(bottleX, bottleY, integrity, previewPath);
    setConsumed((prev) => ({ ...prev, [selectedIng]: (prev[selectedIng] || 0) + 1 }));
    setBottleX(sim.x);
    setBottleY(sim.y);
    setIntegrity(sim.integrity);
    setExplored((prev) => {
      const next = [...prev];
      for (const pt of sim.visitedPoints) {
        if (!next.some(([ex, ey]) => Math.hypot(pt[0] - ex, pt[1] - ey) < 22)) {
          next.push(pt);
        }
      }
      return next;
    });

    if (sim.failed) {
      setStatusMsg(
        locale === 'en'
          ? '☠️ Bottle shattered in Skull Hazard! Brew failed.'
          : locale === 'ja'
          ? '☠️ 骸骨危険区で失敗しました！'
          : '☠️ 觸及骷髏危險區，藥水完整度歸零、煉製失敗！'
      );
      onCompleteBrew({
        consumedIngredients: { ...consumed, [selectedIng]: (consumed[selectedIng] || 0) + 1 },
        newlyExplored: explored,
        potion: null,
        failed: true,
      });
      return;
    }
    if (sim.warpedVortex) {
      setStatusMsg(
        locale === 'en'
          ? '🌀 Warped through Arcane Vortex!'
          : locale === 'ja'
          ? '🌀 渦巻きポータルで転送されました！'
          : '🌀 觸發星界漩渦傳送！藥水瓶已躍遷至深層海域！'
      );
    } else if (sim.hitBones) {
      setStatusMsg(
        locale === 'en'
          ? `⚠️ Grazed Bones! Integrity ${sim.integrity}%`
          : locale === 'ja'
          ? `⚠️ 骸骨に接触！耐久 ${sim.integrity}%`
          : `⚠️ 擦過骷髏危險區！剩餘完整度 ${sim.integrity}%`
      );
    } else {
      setStatusMsg('');
    }
  };

  const handleLadle = () => {
    const next = applyWaterLadle(bottleX, bottleY, 28);
    setBottleX(next.x);
    setBottleY(next.y);
    setStatusMsg(
      locale === 'en'
        ? '💧 Added water ladle — pulled closer to origin.'
        : locale === 'ja'
        ? '💧 水を加えて原点方向へ戻しました。'
        : '💧 加水稀釋，藥水瓶已往原點方向回拉！'
    );
  };

  const handleBottle = () => {
    if (!canAffordSession || !currentNodeEval) return;
    const potion: BrewedPotion = {
      id: `pot_${Date.now()}_${Math.floor(Math.random() * 999)}`,
      effectId: currentNodeEval.node.id,
      tier: currentNodeEval.tier,
      baseValue: currentNodeEval.value,
      createdDay: save.day,
    };
    onCompleteBrew({
      consumedIngredients: consumed,
      newlyExplored: explored,
      potion,
      failed: false,
    });
  };

  return (
    <div className="modal-backdrop" data-testid="alchemy-map-modal">
      <div className="glass-panel v2-modal-wide" style={{ maxWidth: 960, width: '95vw', maxHeight: '92vh', overflowY: 'auto' }}>
        <div className="modal-header-row">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <FlaskConical size={20} color="#C084FC" />
            <div>
              <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
                {locale === 'en'
                  ? 'Arcane Alchemy Map (Potion Craft)'
                  : locale === 'ja'
                  ? '錬金術マップ（調合工房）'
                  : '星界鍊金術地圖工坊'}
              </h2>
              <small style={{ color: '#CBD5E1' }}>
                ⏱️ {formatDurationHours(ACTION_TIME_COSTS.alchemy)} ·{' '}
                {locale === 'en'
                  ? 'Grind herbs, Stir along paths, avoid ☠️ Bones, align Nodes for Tier I–III!'
                  : locale === 'ja'
                  ? '研磨・攪拌・加水でノードを狙い、Tier I〜IIIの秘薬を調合！'
                  : '研磨拉長軌跡、攪拌推進藥水瓶、避開 ☠️ 骷髏區、善用 🌀 漩渦與加水對準節點裝瓶！'}
              </small>
            </div>
          </div>
          <button type="button" className="btn-icon-sm" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="alchemy-grid-layout">
          {/* Left: Interactive 2D Canvas Map */}
          <div style={{ position: 'relative' }}>
            <canvas
              ref={canvasRef}
              width={560}
              height={400}
              className="alchemy-canvas"
              onMouseDown={(e) => {
                dragRef.current = { active: true, sx: e.clientX, sy: e.clientY, px: pan.x, py: pan.y };
              }}
              onMouseMove={(e) => {
                if (!dragRef.current.active) return;
                setPan({
                  x: dragRef.current.px + (e.clientX - dragRef.current.sx),
                  y: dragRef.current.py + (e.clientY - dragRef.current.sy),
                });
              }}
              onMouseUp={() => {
                dragRef.current.active = false;
              }}
              onMouseLeave={() => {
                dragRef.current.active = false;
              }}
              onWheel={(e) => {
                e.preventDefault();
                setZoom((z) => Math.max(0.65, Math.min(2.2, z + (e.deltaY < 0 ? 0.12 : -0.12))));
              }}
            />
            <div className="alchemy-map-tools">
              <button type="button" className="btn-icon-sm" onClick={() => setZoom((z) => Math.min(2.2, z + 0.18))}>
                <ZoomIn size={14} />
              </button>
              <button type="button" className="btn-icon-sm" onClick={() => setZoom((z) => Math.max(0.65, z - 0.18))}>
                <ZoomOut size={14} />
              </button>
              <button type="button" className="btn-icon-sm" onClick={() => { setPan({ x: 0, y: 0 }); setZoom(1.15); }}>
                <RotateCcw size={14} />
              </button>
            </div>
            <div className="alchemy-status-strip">
              <span>🧪 {locale === 'en' ? 'Integrity' : locale === 'ja' ? '耐久' : '完整度'}: <b>{integrity}%</b></span>
              <span>📍 ({Math.round(bottleX)}, {Math.round(bottleY)})</span>
              {currentNodeEval ? (
                <span style={{ color: '#FDE047', fontWeight: 700 }}>
                  ✨ {currentNodeEval.node.icon} {currentNodeEval.node.name[locale]} ({getPotionTierLabel(currentNodeEval.tier)})
                </span>
              ) : (
                <span style={{ color: '#94A3B8' }}>
                  {locale === 'en' ? 'Align over a node to bottle' : locale === 'ja' ? 'ノードに合わせて瓶詰め' : '尚未對準藥水效果節點'}
                </span>
              )}
            </div>
            {statusMsg && <div className="alchemy-alert">{statusMsg}</div>}
          </div>

          {/* Right: Ingredients, Mortar Grind Slider, Stir / Ladle / Bottle Actions */}
          <div className="alchemy-controls-col">
            <div className="alchemy-ing-list">
              {ALCHEMY_INGREDIENTS.map((ing) => {
                const qty = availableCount(ing.id);
                const active = selectedIng === ing.id;
                return (
                  <button
                    key={ing.id}
                    type="button"
                    className={`alchemy-ing-btn${active ? ' is-selected' : ''}`}
                    onClick={() => setSelectedIng(ing.id)}
                  >
                    <span>{ing.icon} {ing.name[locale]}</span>
                    <b style={{ color: qty > 0 ? '#FDE047' : '#64748B' }}>×{qty}</b>
                  </button>
                );
              })}
            </div>

            <div className="alchemy-grind-box">
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem' }}>
                <span>🪨 {locale === 'en' ? 'Mortar Grind' : locale === 'ja' ? '乳鉢で研磨' : '研缽研磨程度'}</span>
                <b>{Math.round(grindRatio * 100)}%</b>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(grindRatio * 100)}
                onChange={(e) => setGrindRatio(Number(e.target.value) / 100)}
                style={{ width: '100%' }}
              />
            </div>

            <div className="alchemy-action-btns">
              <button
                type="button"
                className="btn-gold-lg"
                data-testid="alchemy-stir-btn"
                disabled={!canAffordSession || availableCount(selectedIng) <= 0}
                onClick={handleStir}
              >
                <Sparkles size={16} />
                <span>{locale === 'en' ? 'Stir Cauldron' : locale === 'ja' ? '攪拌して進む' : '攪拌推進 (消耗×1)'}</span>
              </button>
              <button
                type="button"
                className="btn-glass-lg"
                data-testid="alchemy-ladle-btn"
                onClick={handleLadle}
              >
                <Droplets size={16} />
                <span>{locale === 'en' ? 'Add Water (Pull Back)' : locale === 'ja' ? '加水（原点方向へ）' : '加水稀釋（往原點回拉）'}</span>
              </button>
              <button
                type="button"
                className="btn-gold-lg"
                data-testid="alchemy-bottle-btn"
                disabled={!canAffordSession || !currentNodeEval}
                style={{ background: currentNodeEval ? 'linear-gradient(135deg,#10B981,#059669)' : undefined }}
                onClick={handleBottle}
              >
                <FlaskConical size={16} />
                <span>
                  {currentNodeEval
                    ? `${locale === 'en' ? 'Bottle' : locale === 'ja' ? '瓶詰め' : '裝瓶完成'} (${getPotionTierLabel(currentNodeEval.tier)} · ${currentNodeEval.value}G)`
                    : locale === 'en'
                    ? 'Align Node to Bottle'
                    : locale === 'ja'
                    ? 'ノード未到達'
                    : '對準節點即可裝瓶'}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
