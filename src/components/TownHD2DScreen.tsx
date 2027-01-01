import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  Compass,
  FlaskConical,
  Footprints,
  Heart,
  History,
  Map as MapIcon,
  MapPin,
  Play,
  Radar,
  ScrollText,
  Shield,
  Sparkles,
  Swords,
  Wand2,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import type { AlchemyIngredientId, Locale, SaveState } from '../types';
import type { Translations } from '../i18n';
import type { JobMinigameKind } from '../engine/jobMinigames';
import type { V2HubTab } from './ChronicleV2HubModal';
import { MAIN_QUESTS, SIDE_QUESTS, type QuestDef } from '../data/quests';
import {
  buildSceneObstacles,
  WORLD_SCENES,
  type HiddenLootDef,
  type SceneHotspotDef,
  type SceneHotspotKind,
  type WanderingNpcDef,
  type WorldSceneId,
} from '../data/worldScenes';
import { NavGrid, type GridPoint } from '../engine/navGrid';

interface TownHD2DScreenProps {
  t: Translations;
  locale: Locale;
  save: SaveState;
  sceneId: Exclude<WorldSceneId, 'home'>;
  spawnOverride?: { x: number; z: number } | null;
  paused?: boolean;
  pinnedQuestIds: string[];
  toast: string | null;
  onReturnHome: () => void;
  onSwitchScene: (nextScene: WorldSceneId, nextSpawn?: { x: number; z: number }) => void;
  onRecordExitSpawn: (spawn: { x: number; z: number }) => void;
  onOpenQuests: () => void;
  onOpenWorldMap: () => void;
  onOpenDungeonPortal: () => void;
  onOpenAlchemy: () => void;
  onOpenV2Hub: (tab: V2HubTab) => void;
  onOpenJobMinigame: (kind: JobMinigameKind) => void;
  onCollectHiddenLoot: (gold: number, herb: AlchemyIngredientId | undefined, label: string) => void;
  onUseHotbarSkill: (skillSlot: 1 | 2 | 3 | 4 | 5) => void;
  onVnOpenChange?: (open: boolean) => void;
}

const AVAILABLE_4DIR_SHEETS = new Set<string>(
  typeof __WALK_4DIR_SHEETS__ !== 'undefined' ? __WALK_4DIR_SHEETS__ : []
);

function makeFloatingSignTexture(icon: string, label: string, accent = '#FACC15'): THREE.CanvasTexture {
  const cleanLabel = label.split(/[（(]/)[0].trim();
  const c = document.createElement('canvas');
  c.width = 360;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = 'rgba(14, 11, 28, 0.9)';
  ctx.beginPath();
  ctx.roundRect(8, 8, 344, 48, 16);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.font = 'bold 23px sans-serif';
  ctx.fillStyle = '#FEF08A';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${icon} ${cleanLabel}`, 180, 33);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSpeechBubbleTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
  ctx.beginPath();
  ctx.roundRect(14, 8, 68, 38, 14);
  ctx.fill();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#1E293B';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('💬', 48, 28);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeTerrainTexture(c1: string, c2: string, accent: string, repX = 12, repY = 10): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = c1;
  ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 8) {
    for (let x = 0; x < 128; x += 8) {
      const h = ((x * 37 + y * 91) % 100) / 100;
      if (h < 0.35) {
        ctx.fillStyle = c2;
        ctx.fillRect(x, y, 8, 8);
      } else if (h > 0.92) {
        ctx.fillStyle = accent;
        ctx.fillRect(x + 2, y + 2, 4, 4);
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repX, repY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Custom Circular Occlusion Alpha-Fade Shader for Trees:
 * When the player stands behind a tree (player.z < tree.z), smoothly fades the
 * circular region around the player on the overlapping tree foliage to ~0.35 alpha!
 */
function createOcclusionTreeMaterial(
  map: THREE.Texture,
  playerWorldPosUniform: { value: THREE.Vector3 },
  treeZ: number
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uMap: { value: map },
      uPlayerPos: playerWorldPosUniform,
      uTreeZ: { value: treeZ },
      uFadeRadius: { value: 2.35 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      uniform vec3 uPlayerPos;
      uniform float uTreeZ;
      uniform float uFadeRadius;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vec4 col = texture2D(uMap, vUv);
        if (col.a < 0.05) discard;
        // Fade a smooth circular region around the player whenever player is behind this tree
        float behind = smoothstep(uTreeZ + 0.35, uTreeZ - 0.35, uPlayerPos.z);
        float d = length(vWorldPos.xy - vec2(uPlayerPos.x, uPlayerPos.y + 0.35));
        float circleMask = 1.0 - smoothstep(uFadeRadius * 0.48, uFadeRadius, d);
        float fade = 1.0 - behind * circleMask * 0.65;
        gl_FragColor = vec4(col.rgb, col.a * fade);
      }
    `,
  });
}

/** Map velocity vector (vx, vz) to 4-directional row index: 0=Down, 1=Left, 2=Right, 3=Up */
function velocityTo4DirRow(vx: number, vz: number): number {
  if (Math.abs(vx) > Math.abs(vz)) {
    return vx < 0 ? 1 : 2;
  }
  return vz < 0 ? 3 : 0;
}

const CLASS_META: Record<
  SaveState['classId'],
  { title: Record<Locale, string>; color: string; icon: 'wand' | 'sword' | 'zap' | 'sparkles' }
> = {
  unassigned: {
    title: { 'zh-TW': '見習星旅人', en: 'Starlight Novice', ja: '見習い星旅人' },
    color: '#FDE047',
    icon: 'sparkles',
  },
  mage: {
    title: { 'zh-TW': '星穹魔導士', en: 'Astral Mage', ja: '星穹魔導士' },
    color: '#C084FC',
    icon: 'wand',
  },
  swordsman: {
    title: { 'zh-TW': '聖光騎士', en: 'Starlight Knight', ja: '聖光騎士' },
    color: '#38BDF8',
    icon: 'sword',
  },
  rogue: {
    title: { 'zh-TW': '影步遊俠', en: 'Shadow Rogue', ja: '影歩の遊侠' },
    color: '#4ADE80',
    icon: 'zap',
  },
};

export const TownHD2DScreen: React.FC<TownHD2DScreenProps> = ({
  t,
  locale,
  save,
  sceneId,
  spawnOverride,
  paused = false,
  pinnedQuestIds,
  toast,
  onReturnHome,
  onSwitchScene,
  onRecordExitSpawn,
  onOpenQuests,
  onOpenWorldMap,
  onOpenDungeonPortal,
  onOpenAlchemy,
  onOpenV2Hub,
  onOpenJobMinigame,
  onCollectHiddenLoot,
  onUseHotbarSkill,
  onVnOpenChange,
}) => {
  const sceneDef = useMemo(() => WORLD_SCENES[sceneId], [sceneId]);
  const navGrid = useMemo(() => {
    const obs = buildSceneObstacles(sceneDef);
    return new NavGrid({
      worldW: sceneDef.worldW,
      worldD: sceneDef.worldD,
      minZ: sceneDef.minZ,
      maxZ: sceneDef.maxZ,
      getGroundY: sceneDef.getGroundY,
      rectObstacles: obs.rectObstacles,
      circleObstacles: obs.circleObstacles,
    });
  }, [sceneDef]);

  const initialSpawn = spawnOverride ?? sceneDef.defaultSpawn;
  const mountRef = useRef<HTMLDivElement | null>(null);
  const playerPosRef = useRef({ x: initialSpawn.x, z: initialSpawn.z });
  const astarPathRef = useRef<GridPoint[]>([]);
  const keysRef = useRef<Record<string, boolean>>({});
  const dpadRef = useRef({ dx: 0, dz: 0 });
  const radarPulseRef = useRef(0);
  const speedBuffUntilRef = useRef(0);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  // Walk / Run toggle (`Z` key)
  const [runMode, setRunMode] = useState(true);
  const runModeRef = useRef(true);
  runModeRef.current = runMode;

  const [radarRevealedUntil, setRadarRevealedUntil] = useState(0);
  const radarRevealedRef = useRef(false);
  radarRevealedRef.current = Date.now() < radarRevealedUntil;

  const [collectedLootIds, setCollectedLootIds] = useState<string[]>([]);
  const collectedLootRef = useRef<Set<string>>(new Set());
  collectedLootRef.current = new Set(collectedLootIds);

  const [nearbyHotspot, setNearbyHotspot] = useState<SceneHotspotDef | null>(null);
  const [nearbyNpc, setNearbyNpc] = useState<WanderingNpcDef | null>(null);
  const [nearbyLoot, setNearbyLoot] = useState<HiddenLootDef | null>(null);
  const [minimapPos, setMinimapPos] = useState({ x: initialSpawn.x, z: initialSpawn.z });
  const [npcMinimapPts, setNpcMinimapPts] = useState<Array<{ id: string; x: number; z: number }>>(() =>
    sceneDef.npcs.map((n) => ({ id: n.id, x: n.x, z: n.z }))
  );
  const [behindTreeActive, setBehindTreeActive] = useState(false);

  // Bottom-Left Live Animated Video Portrait State
  const [portraitClickPlaying, setPortraitClickPlaying] = useState(false);
  const portraitVideoRef = useRef<HTMLVideoElement | null>(null);

  // VN Dialogue State
  const [activeVnNpc, setActiveVnNpc] = useState<WanderingNpcDef | null>(null);
  const [vnLineIdx, setVnLineIdx] = useState(0);
  const [vnAutoPlay, setVnAutoPlay] = useState(false);
  const [vnLogOpen, setVnLogOpen] = useState(false);
  const [vnHistory, setVnHistory] = useState<Array<{ speaker: string; text: string }>>([]);

  useEffect(() => {
    onVnOpenChange?.(Boolean(activeVnNpc));
  }, [activeVnNpc, onVnOpenChange]);

  // Reset player spawn when switching scene or returning from a building
  useEffect(() => {
    const sp = spawnOverride ?? sceneDef.defaultSpawn;
    playerPosRef.current = { x: sp.x, z: sp.z };
    astarPathRef.current = [];
    setMinimapPos({ x: sp.x, z: sp.z });
    setActiveVnNpc(null);
  }, [sceneDef, spawnOverride]);

  // Reset video playback when portrait mood switches
  useEffect(() => {
    const v = portraitVideoRef.current;
    if (!v) return;
    v.playbackRate = 1.0;
    v.currentTime = 0;
    void v.play().catch(() => {});
  }, [portraitClickPlaying]);

  // Build up to 5 Pinned Quests for Upper-Right MapleStory Quest Tracker
  const trackedQuests = useMemo(() => {
    const allActive: QuestDef[] = [];
    const curMain = MAIN_QUESTS[save.mainQuestIndex];
    if (curMain) allActive.push(curMain);
    for (const sq of SIDE_QUESTS) {
      if (save.acceptedSideQuests.includes(sq.id) && !save.claimedSideQuests.includes(sq.id)) {
        allActive.push(sq);
      }
    }
    const pinned = allActive.filter((q) => pinnedQuestIds.includes(q.id));
    const unpinned = allActive.filter((q) => !pinnedQuestIds.includes(q.id));
    return [...pinned, ...unpinned].slice(0, 5);
  }, [save.mainQuestIndex, save.acceptedSideQuests, save.claimedSideQuests, pinnedQuestIds]);

  const triggerHotspot = useMemo(
    () => (hs: SceneHotspotDef) => {
      onRecordExitSpawn(hs.exitSpawn);
      if (hs.kind === 'home_door') {
        onReturnHome();
      } else if (hs.kind === 'portal_scene' && hs.targetScene) {
        onSwitchScene(hs.targetScene, hs.targetSpawn);
      } else if (hs.kind === 'dungeon_portal') {
        onOpenDungeonPortal();
      } else if (hs.kind === 'alchemy') {
        onOpenAlchemy();
      } else if (hs.kind === 'guild') {
        onOpenV2Hub('guild');
      } else if (hs.kind === 'market') {
        onOpenV2Hub('merchants');
      } else if (hs.kind === 'bank') {
        onOpenV2Hub('bank');
      } else if (hs.kind === 'academy') {
        onOpenV2Hub('academy');
      } else if (hs.kind === 'caravan') {
        onOpenV2Hub('caravan');
      } else if (
        hs.kind === 'fishing' ||
        hs.kind === 'blacksmith' ||
        hs.kind === 'tavern' ||
        hs.kind === 'gathering'
      ) {
        onOpenJobMinigame(hs.kind);
      }
    },
    [
      onRecordExitSpawn,
      onReturnHome,
      onSwitchScene,
      onOpenDungeonPortal,
      onOpenAlchemy,
      onOpenV2Hub,
      onOpenJobMinigame,
    ]
  );

  const triggerHotspotKind = (kind: SceneHotspotKind) => {
    const match = sceneDef.hotspots.find((h) => h.kind === kind);
    if (match) {
      triggerHotspot(match);
    } else if (kind === 'dungeon_portal') {
      onOpenDungeonPortal();
    } else if (kind === 'alchemy') {
      onOpenAlchemy();
    } else if (kind === 'guild') {
      onOpenV2Hub('guild');
    } else if (kind === 'market') {
      onOpenV2Hub('merchants');
    } else if (kind === 'bank') {
      onOpenV2Hub('bank');
    } else if (kind === 'academy') {
      onOpenV2Hub('academy');
    } else if (kind === 'fishing' || kind === 'blacksmith' || kind === 'tavern' || kind === 'gathering') {
      onOpenJobMinigame(kind);
    }
  };

  const triggerSearchRadar = () => {
    radarPulseRef.current = 1.0;
    setRadarRevealedUntil(Date.now() + 15000);
  };

  const handleHotbarAction = (slot: 1 | 2 | 3 | 4 | 5) => {
    if (slot === 1) {
      triggerSearchRadar();
      onUseHotbarSkill(1);
    } else if (slot === 2) {
      // Arcane Gather: collect nearest hidden loot within 5.5m or pulse radar
      const p = playerPosRef.current;
      const near = sceneDef.hiddenLoot.find(
        (l) => !collectedLootRef.current.has(l.id) && Math.hypot(l.x - p.x, l.z - p.z) <= 5.5
      );
      if (near) {
        setCollectedLootIds((prev) => [...prev, near.id]);
        onCollectHiddenLoot(near.gold, near.herb, near.label[locale]);
      } else {
        triggerSearchRadar();
        onUseHotbarSkill(2);
      }
    } else if (slot === 3) {
      speedBuffUntilRef.current = Date.now() + 8000;
      setRunMode(true);
      onUseHotbarSkill(3);
    } else if (slot === 4) {
      onUseHotbarSkill(4);
    } else if (slot === 5) {
      onUseHotbarSkill(5);
    }
  };

  const openNpcVn = (npc: WanderingNpcDef) => {
    setActiveVnNpc(npc);
    setVnLineIdx(0);
    setVnLogOpen(false);
    setVnHistory((prev) => [
      ...prev.slice(-14),
      { speaker: npc.name[locale], text: npc.lines[locale][0] || '' },
    ]);
  };

  useEffect(() => {
    if (!activeVnNpc || !vnAutoPlay) return;
    const lines = activeVnNpc.lines[locale];
    if (vnLineIdx >= lines.length - 1) return;
    const id = setTimeout(() => {
      const next = vnLineIdx + 1;
      setVnLineIdx(next);
      setVnHistory((prev) => [
        ...prev.slice(-14),
        { speaker: activeVnNpc.name[locale], text: lines[next] },
      ]);
    }, 2600);
    return () => clearTimeout(id);
  }, [activeVnNpc, vnAutoPlay, vnLineIdx, locale]);

  const handleInteractPrimary = () => {
    if (activeVnNpc) {
      const lines = activeVnNpc.lines[locale];
      if (vnLineIdx < lines.length - 1) {
        const next = vnLineIdx + 1;
        setVnLineIdx(next);
        setVnHistory((prev) => [...prev.slice(-14), { speaker: activeVnNpc.name[locale], text: lines[next] }]);
      } else {
        setActiveVnNpc(null);
      }
      return;
    }
    if (nearbyLoot && !collectedLootIds.includes(nearbyLoot.id)) {
      setCollectedLootIds((prev) => [...prev, nearbyLoot.id]);
      onCollectHiddenLoot(nearbyLoot.gold, nearbyLoot.herb, nearbyLoot.label[locale]);
      setNearbyLoot(null);
      return;
    }
    if (nearbyNpc) {
      openNpcVn(nearbyNpc);
      return;
    }
    if (nearbyHotspot) {
      triggerHotspot(nearbyHotspot);
    }
  };

  // Keyboard Bindings: WASD move, F interact, Z Walk/Run toggle, 1-5 Skills, M World Map! (ZERO Q/E camera rotation!)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea') return;
      if (pausedRef.current && !activeVnNpc) return;
      const k = e.key.toLowerCase();
      keysRef.current[k] = true;

      if (k === 'f' || k === 'enter') {
        e.preventDefault();
        handleInteractPrimary();
      } else if (k === 'z') {
        e.preventDefault();
        setRunMode((r) => !r);
      } else if (k === '1') {
        handleHotbarAction(1);
      } else if (k === '2') {
        handleHotbarAction(2);
      } else if (k === '3') {
        handleHotbarAction(3);
      } else if (k === '4') {
        handleHotbarAction(4);
      } else if (k === '5') {
        handleHotbarAction(5);
      } else if (k === 'm') {
        e.preventDefault();
        onOpenWorldMap();
      } else if (k === 'escape' && activeVnNpc) {
        setActiveVnNpc(null);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  });

  // Expose debug helper on window for Playwright 5-Gate QA (tree occlusion, position, A* check)
  useEffect(() => {
    (window as unknown as Record<string, unknown>).__CHRONICLE_TOWN_DEBUG__ = {
      getPlayerPos: () => ({ ...playerPosRef.current }),
      setPlayerPos: (x: number, z: number) => {
        playerPosRef.current = { x, z };
        astarPathRef.current = [];
        setMinimapPos({ x, z });
      },
      walkToTreeBehind: () => {
        const tree = sceneDef.trees.find(([, tz]) => tz > -2 && tz < 9) ?? sceneDef.trees[0];
        if (tree) {
          playerPosRef.current = { x: tree[0], z: tree[1] - 1.05 };
          astarPathRef.current = [];
          setMinimapPos({ x: tree[0], z: tree[1] - 1.05 });
          return { treeX: tree[0], treeZ: tree[1], px: tree[0], pz: tree[1] - 1.05 };
        }
        return null;
      },
      testCliffBlocked: () => {
        // Test walking straight off upper terrace away from stairs (x=-8, z=-5.5 -> z=-4.5)
        const res = navGrid.resolveStep(-8, -5.5, -8, -4.5);
        return { blocked: Math.abs(res.z - -5.5) < 0.01, res };
      },
      testAstarAcrossTerraces: () => {
        const path = navGrid.findPath(-11.5, -8.0, 4.2, 8.2);
        const passesStairs = path.some((pt) => Math.abs(pt.x) <= 2.8 && pt.z > -6 && pt.z < 5.5);
        return { waypoints: path.length, passesStairs };
      },
      isBehindTree: () => behindTreeActive,
      getNpcPositions: () => npcMinimapPts,
    };
    return () => {
      delete (window as unknown as Record<string, unknown>).__CHRONICLE_TOWN_DEBUG__;
    };
  }, [sceneDef, navGrid, behindTreeActive, npcMinimapPts]);

  // Main Three.js Orthographic 2.5D Scene with Tree Occlusion Shader + Wandering NPCs + A*
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(sceneDef.skyHex);
    scene.fog = new THREE.FogExp2(sceneDef.fogHex, 0.011);

    // ── 1. ORTHOGRAPHIC CAMERA (Crisp 2.5D RPG projection, auto-adjusting frustum, ZERO rotation!) ──
    const frustumHeight = 13.5;
    const aspect = el.clientWidth / Math.max(1, el.clientHeight);
    const camera = new THREE.OrthographicCamera(
      (-frustumHeight * aspect) / 2,
      (frustumHeight * aspect) / 2,
      frustumHeight / 2,
      -frustumHeight / 2,
      0.1,
      160
    );

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(el.clientWidth, el.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    el.innerHTML = '';
    el.appendChild(renderer.domElement);

    // Dynamic Daylight Lighting
    const dayProg = Math.max(0, Math.min(1, (save.currentMinute - 540) / 540));
    const sunColor = dayProg < 0.35 ? '#ffe3b3' : dayProg < 0.72 ? '#fff8e6' : '#ff9a5a';
    const hemiSky = dayProg > 0.72 ? '#fca5a5' : '#dbeafe';

    scene.add(new THREE.HemisphereLight(hemiSky, '#3b2e26', 1.15));
    const sun = new THREE.DirectionalLight(sunColor, 1.75);
    sun.position.set(16 - dayProg * 14, 26 - dayProg * 6, 14);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    scene.add(sun);

    // Multi-Tiered Terrain Meshes
    const groundTex = makeTerrainTexture(sceneDef.groundColors[0], sceneDef.groundColors[1], sceneDef.groundColors[2], 14, 10);
    const roadTex = makeTerrainTexture(sceneDef.roadColors[0], sceneDef.roadColors[1], sceneDef.roadColors[2], 10, 3);
    const stoneTex = makeTerrainTexture('#6b7280', '#525866', '#9ca3af', 6, 2);
    const cliffTex = makeTerrainTexture('#594433', '#423124', '#6e5744', 14, 1.5);

    const clickableMeshes: THREE.Object3D[] = [];
    const tierMats = [
      new THREE.MeshStandardMaterial({ map: cliffTex, roughness: 0.92 }),
      new THREE.MeshStandardMaterial({ map: cliffTex, roughness: 0.92 }),
      new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.88 }),
      new THREE.MeshStandardMaterial({ map: cliffTex, roughness: 0.95 }),
      new THREE.MeshStandardMaterial({ map: cliffTex, roughness: 0.92 }),
      new THREE.MeshStandardMaterial({ map: cliffTex, roughness: 0.92 }),
    ];

    for (const tr of sceneDef.terraces) {
      const depth = tr.zMax - tr.zMin;
      const boxH = Math.max(0.8, tr.y + 0.8);
      // Extend visual ground apron +24m wide so Orthographic camera near map edges never shows dark void
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(sceneDef.worldW + 24, boxH, depth), tierMats);
      mesh.position.set(0, tr.y - boxH / 2, (tr.zMin + tr.zMax) / 2);
      mesh.receiveShadow = true;
      scene.add(mesh);
      clickableMeshes.push(mesh);
    }

    // Designated Stone Staircases (the ONLY way to climb/descend elevation!)
    for (const st of sceneDef.stairs) {
      const dz = (st.zEnd - st.zStart) / st.steps;
      for (let s = 0; s < st.steps; s++) {
        const frac = s / Math.max(1, st.steps - 1);
        const yPos = st.yStart + (st.yEnd - st.yStart) * frac;
        const stepMesh = new THREE.Mesh(
          new THREE.BoxGeometry(st.width, 0.32, Math.abs(dz) + 0.14),
          new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.84 })
        );
        stepMesh.position.set(st.x, yPos - 0.14, st.zStart + (s + 0.5) * dz);
        stepMesh.receiveShadow = true;
        scene.add(stepMesh);
        clickableMeshes.push(stepMesh);
      }
    }

    // Boulevard Roads
    const roadUpper = new THREE.Mesh(
      new THREE.PlaneGeometry(36, 2.8),
      new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.9 })
    );
    roadUpper.rotation.x = -Math.PI / 2;
    const yUpperRoad = sceneDef.getGroundY(0, -7.8);
    roadUpper.position.set(0, yUpperRoad + 0.02, -7.8);
    scene.add(roadUpper);

    const roadMid = new THREE.Mesh(
      new THREE.PlaneGeometry(36, 2.8),
      new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.9 })
    );
    roadMid.rotation.x = -Math.PI / 2;
    const yMidRoad = sceneDef.getGroundY(0, 1.4);
    roadMid.position.set(0, yMidRoad + 0.02, 1.4);
    scene.add(roadMid);

    // Optional Water & Pier
    let waterMat: THREE.MeshStandardMaterial | null = null;
    if (sceneDef.hasWater) {
      if (sceneDef.id === 'starlight_town') {
        const pier = new THREE.Mesh(
          new THREE.BoxGeometry(3.8, 0.3, 2.8),
          new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.85 })
        );
        pier.position.set(4.2, 0.06, sceneDef.waterZ - 2.6);
        scene.add(pier);
        clickableMeshes.push(pier);
      }
      waterMat = new THREE.MeshStandardMaterial({
        color: sceneDef.waterHex,
        emissive: '#0c3b46',
        roughness: 0.16,
        metalness: 0.55,
        transparent: true,
        opacity: 0.92,
      });
      const water = new THREE.Mesh(new THREE.PlaneGeometry(sceneDef.worldW + 28, 16), waterMat);
      water.rotation.x = -Math.PI / 2;
      water.position.set(0, -0.25, sceneDef.waterZ + 4.0);
      scene.add(water);
    }

    const texLoader = new THREE.TextureLoader();
    const loadHd2dTex = (file: string) => {
      const tex = texLoader.load(`./assets/hd2d/${file}`);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };
    const addShadow = (x: number, y: number, z: number, rx: number) => {
      const sh = new THREE.Mesh(
        new THREE.CircleGeometry(1, 20),
        new THREE.MeshBasicMaterial({ color: '#080614', transparent: true, opacity: 0.36 })
      );
      sh.rotation.x = -Math.PI / 2;
      sh.scale.set(rx, rx * 0.55, 1);
      sh.position.set(x, y + 0.025, z);
      scene.add(sh);
    };

    // Hotspots, Buildings & Glowing Portals
    const portalRings: THREE.Mesh[] = [];
    for (const hs of sceneDef.hotspots) {
      const gy = sceneDef.getGroundY(hs.x, hs.z);
      if (hs.buildingFile && hs.buildingScale) {
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: loadHd2dTex(hs.buildingFile), transparent: true }));
        sp.scale.set(hs.buildingScale, hs.buildingScale, 1);
        sp.position.set(hs.x, gy + hs.buildingScale * 0.46, hs.z - 0.5);
        scene.add(sp);
        addShadow(hs.x, gy, hs.z - 0.45, hs.buildingScale * 0.35);
      }
      const signSp = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: makeFloatingSignTexture(hs.icon, hs.label[locale], hs.color), transparent: true })
      );
      signSp.scale.set(3.2, 0.58, 1);
      signSp.position.set(hs.x, gy + (hs.buildingScale ? hs.buildingScale * 0.96 : 1.7), hs.z - 0.2);
      scene.add(signSp);

      const isPortal = hs.kind === 'portal_scene' || hs.kind === 'dungeon_portal';
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(isPortal ? 0.65 : 0.45, isPortal ? 1.05 : 0.62, 28),
        new THREE.MeshBasicMaterial({ color: hs.color, side: THREE.DoubleSide, transparent: true, opacity: isPortal ? 0.88 : 0.7 })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(hs.x, gy + 0.05, hs.z + 0.45);
      scene.add(ring);
      if (isPortal) portalRings.push(ring);
    }

    // Shared Player World Position Uniform for Tree Circular Occlusion Alpha Fade!
    const uPlayerPos = { value: new THREE.Vector3(playerPosRef.current.x, 1, playerPosRef.current.z) };
    const mapleTex = loadHd2dTex('prop_maple_tree.png');
    const oakTex = loadHd2dTex('prop_oak_tree.png');
    for (const [tx, tz, kind, sc] of sceneDef.trees) {
      const gy = sceneDef.getGroundY(tx, tz);
      const treeMat = createOcclusionTreeMaterial(kind === 'maple' ? mapleTex : oakTex, uPlayerPos, tz);
      const treePlane = new THREE.Mesh(new THREE.PlaneGeometry(sc, sc), treeMat);
      treePlane.position.set(tx, gy + sc * 0.46, tz);
      // Tilt slightly toward the fixed Orthographic camera for crisp 2.5D billboard look
      treePlane.rotation.x = -0.35;
      treePlane.renderOrder = 10;
      scene.add(treePlane);
      addShadow(tx, gy, tz, sc * 0.3);
    }

    const wellTex = loadHd2dTex('prop_well.png');
    for (const [wx, wz] of sceneDef.wells) {
      const wy = sceneDef.getGroundY(wx, wz);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: wellTex, transparent: true }));
      sp.scale.set(2.2, 2.2, 1);
      sp.position.set(wx, wy + 1.0, wz);
      scene.add(sp);
      addShadow(wx, wy, wz, 0.75);
    }

    const lanternTex = loadHd2dTex('prop_lantern_post.png');
    for (const [lx, lz] of sceneDef.lanterns) {
      const ly = sceneDef.getGroundY(lx, lz);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: lanternTex, transparent: true }));
      sp.scale.set(1.75, 2.05, 1);
      sp.position.set(lx, ly + 0.98, lz);
      scene.add(sp);
      addShadow(lx, ly, lz, 0.35);
      const pt = new THREE.PointLight('#ffbe55', 2.0, 10);
      pt.position.set(lx, ly + 1.9, lz);
      scene.add(pt);
    }

    const bushTex = loadHd2dTex('prop_flower_bush.png');
    for (const [bx, bz] of sceneDef.bushes) {
      const by = sceneDef.getGroundY(bx, bz);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: bushTex, transparent: true }));
      sp.scale.set(1.7, 1.7, 1);
      sp.position.set(bx, by + 0.75, bz);
      scene.add(sp);
      addShadow(bx, by, bz, 0.55);
    }

    // ── WANDERING ANIMATED NPCs (A* Patrol + Pause + Face Player on F!) ──
    const bubbleTex = makeSpeechBubbleTexture();
    interface NpcRuntime {
      def: WanderingNpcDef;
      x: number;
      z: number;
      path: GridPoint[];
      pauseUntil: number;
      walkPhase: number;
      dirRow: number;
      is4Dir: boolean;
      tex: THREE.Texture;
      sprite: THREE.Sprite;
      shadow: THREE.Mesh;
      bubble: THREE.Sprite;
    }

    const npcRuntimes: NpcRuntime[] = sceneDef.npcs.map((npc, idx) => {
      const has4Dir = Boolean(npc.walkSheet && AVAILABLE_4DIR_SHEETS.has(npc.walkSheet));
      const tex = has4Dir
        ? texLoader.load(`./assets/sprites/${npc.walkSheet}`)
        : loadHd2dTex(npc.fallbackFile);
      tex.colorSpace = THREE.SRGBColorSpace;
      if (has4Dir) {
        tex.magFilter = THREE.NearestFilter;
        tex.minFilter = THREE.NearestFilter;
        tex.repeat.set(0.25, 0.25);
        tex.offset.set(0, 0.75);
      }
      const gy = sceneDef.getGroundY(npc.x, npc.z);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
      sp.scale.set(1.6, 1.6, 1);
      sp.position.set(npc.x, gy + 0.78, npc.z);
      scene.add(sp);

      const sh = new THREE.Mesh(
        new THREE.CircleGeometry(0.42, 18),
        new THREE.MeshBasicMaterial({ color: '#080614', transparent: true, opacity: 0.38 })
      );
      sh.rotation.x = -Math.PI / 2;
      sh.position.set(npc.x, gy + 0.03, npc.z);
      scene.add(sh);

      const bub = new THREE.Sprite(new THREE.SpriteMaterial({ map: bubbleTex, transparent: true }));
      bub.scale.set(0.62, 0.42, 1);
      bub.position.set(npc.x, gy + 1.72, npc.z);
      scene.add(bub);

      return {
        def: npc,
        x: npc.x,
        z: npc.z,
        path: [],
        pauseUntil: performance.now() + 800 + idx * 700,
        walkPhase: 0,
        dirRow: 0,
        is4Dir: has4Dir,
        tex,
        sprite: sp,
        shadow: sh,
        bubble: bub,
      };
    });

    // Hidden Treasure Beacons
    const sparkC = document.createElement('canvas');
    sparkC.width = 128;
    sparkC.height = 128;
    const sctx = sparkC.getContext('2d')!;
    const grad = sctx.createRadialGradient(64, 64, 6, 64, 64, 58);
    grad.addColorStop(0, 'rgba(255, 255, 240, 1)');
    grad.addColorStop(0.32, 'rgba(253, 224, 71, 0.85)');
    grad.addColorStop(0.65, 'rgba(192, 132, 252, 0.35)');
    grad.addColorStop(1, 'rgba(192, 132, 252, 0)');
    sctx.fillStyle = grad;
    sctx.fillRect(0, 0, 128, 128);
    sctx.fillStyle = '#FFFFFF';
    sctx.beginPath();
    sctx.moveTo(64, 14);
    sctx.quadraticCurveTo(68, 60, 114, 64);
    sctx.quadraticCurveTo(68, 68, 64, 114);
    sctx.quadraticCurveTo(60, 68, 14, 64);
    sctx.quadraticCurveTo(60, 60, 64, 14);
    sctx.fill();
    const sparkTex = new THREE.CanvasTexture(sparkC);
    sparkTex.colorSpace = THREE.SRGBColorSpace;

    const lootBeacons = sceneDef.hiddenLoot.map((lt) => {
      const ly = sceneDef.getGroundY(lt.x, lt.z);
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: sparkTex, transparent: true, opacity: 0.28, depthWrite: false })
      );
      sp.position.set(lt.x, ly + 0.72, lt.z);
      sp.scale.set(0.95, 0.95, 1);
      scene.add(sp);
      return { id: lt.id, baseY: ly + 0.72, sprite: sp };
    });

    // Expanding 3D Starlight Radar Ring ([1] Skill!)
    const radarRingMat = new THREE.MeshBasicMaterial({
      color: '#C084FC',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
    });
    const radarRing = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.0, 48), radarRingMat);
    radarRing.rotation.x = -Math.PI / 2;
    scene.add(radarRing);

    // Click-to-Move A* Path Marker
    const goalRing = new THREE.Mesh(
      new THREE.RingGeometry(0.28, 0.42, 20),
      new THREE.MeshBasicMaterial({ color: '#38BDF8', side: THREE.DoubleSide, transparent: true, opacity: 0 })
    );
    goalRing.rotation.x = -Math.PI / 2;
    scene.add(goalRing);

    // ── PROTAGONIST SPRITE (Uses Game Artist 4-Dir Walk Sheet if available, else 8-Dir Apostle Sheet!) ──
    const candidate4Dir = `${save.apostle}_walk_4dir.png`;
    const heroUses4Dir = AVAILABLE_4DIR_SHEETS.has(candidate4Dir);
    const heroTex = texLoader.load(
      heroUses4Dir ? `./assets/sprites/${candidate4Dir}` : `./assets/sprites/apostles/${save.apostle}_8dir.png`
    );
    heroTex.colorSpace = THREE.SRGBColorSpace;
    heroTex.magFilter = THREE.NearestFilter;
    heroTex.minFilter = THREE.NearestFilter;
    if (heroUses4Dir) {
      heroTex.repeat.set(0.25, 0.25);
      heroTex.offset.set(0, 0.75);
    } else {
      heroTex.repeat.set(0.25, 0.125);
      heroTex.offset.set(0, 0.875);
    }
    const heroSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: heroTex, transparent: true }));
    heroSprite.scale.set(1.75, 1.75, 1);
    scene.add(heroSprite);

    const heroShadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.48, 20),
      new THREE.MeshBasicMaterial({ color: '#090717', transparent: true, opacity: 0.42 })
    );
    heroShadow.rotation.x = -Math.PI / 2;
    scene.add(heroShadow);

    // Atmospheric Motes
    const moteCount = 120;
    const motePos = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      motePos[i * 3] = (Math.random() - 0.5) * sceneDef.worldW;
      motePos[i * 3 + 1] = 0.6 + Math.random() * 5.2;
      motePos[i * 3 + 2] = (Math.random() - 0.5) * sceneDef.worldD;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    const motes = new THREE.Points(
      moteGeo,
      new THREE.PointsMaterial({ color: sceneDef.particleHex, size: 0.16, transparent: true, opacity: 0.82 })
    );
    scene.add(motes);

    // Click-to-Move A* Raycaster (strictly respects elevation cliffs & stairs!)
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const onPointerDown = (e: PointerEvent) => {
      if (pausedRef.current) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      if (hits.length > 0) {
        const pt = hits[0].point;
        const path = navGrid.findPath(playerPosRef.current.x, playerPosRef.current.z, pt.x, pt.z);
        astarPathRef.current = path;
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);

    const onResize = () => {
      if (!el) return;
      const a = el.clientWidth / Math.max(1, el.clientHeight);
      camera.left = (-frustumHeight * a) / 2;
      camera.right = (frustumHeight * a) / 2;
      camera.top = frustumHeight / 2;
      camera.bottom = -frustumHeight / 2;
      camera.updateProjectionMatrix();
      renderer.setSize(el.clientWidth, el.clientHeight);
    };
    window.addEventListener('resize', onResize);

    // Snap initial camera cleanly
    const initPy = sceneDef.getGroundY(playerPosRef.current.x, playerPosRef.current.z);
    camera.position.set(playerPosRef.current.x, initPy + 12.2, playerPosRef.current.z + 13.5);
    camera.lookAt(playerPosRef.current.x, initPy + 0.8, playerPosRef.current.z - 0.5);

    let raf = 0;
    let last = performance.now();
    let walkAnim = 0;
    let heroDirRow = 0;
    let lastHudSync = 0;

    const animate = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      let vx = 0;
      let vz = 0;
      if (!pausedRef.current) {
        vx = dpadRef.current.dx;
        vz = dpadRef.current.dz;
        if (keysRef.current['w'] || keysRef.current['arrowup']) vz -= 1;
        if (keysRef.current['s'] || keysRef.current['arrowdown']) vz += 1;
        if (keysRef.current['a'] || keysRef.current['arrowleft']) vx -= 1;
        if (keysRef.current['d'] || keysRef.current['arrowright']) vx += 1;

        if (vx !== 0 || vz !== 0) {
          astarPathRef.current = [];
        } else if (astarPathRef.current.length > 0) {
          const wp = astarPathRef.current[0];
          const dx = wp.x - playerPosRef.current.x;
          const dz = wp.z - playerPosRef.current.z;
          const dist = Math.hypot(dx, dz);
          if (dist > 0.22) {
            vx = dx / dist;
            vz = dz / dist;
          } else {
            astarPathRef.current.shift();
          }
        }
      }

      const isBuffed = now < speedBuffUntilRef.current;
      const isRunning = runModeRef.current || Boolean(keysRef.current['shift']) || isBuffed;
      const moveSpeed = isBuffed ? 10.2 : isRunning ? 7.4 : 4.1;
      const movingMag = Math.hypot(vx, vz);

      if (movingMag > 0.05) {
        const stepX = (vx / movingMag) * moveSpeed * dt;
        const stepZ = (vz / movingMag) * moveSpeed * dt;
        const nextPos = navGrid.resolveStep(
          playerPosRef.current.x,
          playerPosRef.current.z,
          playerPosRef.current.x + stepX,
          playerPosRef.current.z + stepZ
        );
        const movedDist = Math.hypot(nextPos.x - playerPosRef.current.x, nextPos.z - playerPosRef.current.z);
        playerPosRef.current.x = nextPos.x;
        playerPosRef.current.z = nextPos.z;

        // Sync stride phase cleanly to real travelled distance (ZERO foot sliding!)
        walkAnim += movedDist * (isRunning ? 2.1 : 2.35);
        const frameCol = Math.floor(walkAnim) % 4;
        if (heroUses4Dir) {
          heroDirRow = velocityTo4DirRow(vx, vz);
          heroTex.offset.set(frameCol * 0.25, 1 - (heroDirRow + 1) * 0.25);
        } else {
          const ang = Math.atan2(vz, vx);
          heroDirRow = (Math.round(ang / (Math.PI / 4)) + 6) % 8;
          heroTex.offset.set(frameCol * 0.25, 1 - (heroDirRow + 1) * 0.125);
        }
      } else {
        // Rest cleanly on standing frame 0
        if (heroUses4Dir) {
          heroTex.offset.set(0, 1 - (heroDirRow + 1) * 0.25);
        } else {
          heroTex.offset.set(0, 1 - (heroDirRow + 1) * 0.125);
        }
      }

      const py = sceneDef.getGroundY(playerPosRef.current.x, playerPosRef.current.z);
      heroSprite.position.set(playerPosRef.current.x, py + 0.85, playerPosRef.current.z);
      heroShadow.position.set(playerPosRef.current.x, py + 0.03, playerPosRef.current.z);
      uPlayerPos.value.set(playerPosRef.current.x, py + 0.85, playerPosRef.current.z);

      // Update A* Click Goal Marker
      if (astarPathRef.current.length > 0) {
        const lastWp = astarPathRef.current[astarPathRef.current.length - 1];
        const gy = sceneDef.getGroundY(lastWp.x, lastWp.z);
        goalRing.position.set(lastWp.x, gy + 0.06, lastWp.z);
        (goalRing.material as THREE.MeshBasicMaterial).opacity = 0.72;
        const pulse = 0.9 + Math.sin(now * 0.01) * 0.15;
        goalRing.scale.set(pulse, pulse, 1);
      } else {
        (goalRing.material as THREE.MeshBasicMaterial).opacity = 0;
      }

      // ── UPDATE WANDERING ANIMATED NPCs ──
      for (const npc of npcRuntimes) {
        const distToPlayer = Math.hypot(playerPosRef.current.x - npc.x, playerPosRef.current.z - npc.z);
        if (pausedRef.current || distToPlayer < 2.2) {
          // Pause & face player politely when nearby
          if (npc.is4Dir) {
            npc.dirRow = velocityTo4DirRow(playerPosRef.current.x - npc.x, playerPosRef.current.z - npc.z);
            npc.tex.offset.set(0, 1 - (npc.dirRow + 1) * 0.25);
          }
          continue;
        }
        if (npc.path.length === 0) {
          if (now >= npc.pauseUntil) {
            const dest = navGrid.pickRandomWalkableNear(npc.def.x, npc.def.z, npc.def.patrolRadius);
            if (dest) {
              npc.path = navGrid.findPath(npc.x, npc.z, dest.x, dest.z);
            }
            if (npc.path.length === 0) {
              npc.pauseUntil = now + 1800 + Math.random() * 1800;
            }
          }
        } else {
          const wp = npc.path[0];
          const dx = wp.x - npc.x;
          const dz = wp.z - npc.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 0.2) {
            npc.path.shift();
            if (npc.path.length === 0) {
              npc.pauseUntil = now + 2200 + Math.random() * 2400;
              if (npc.is4Dir) npc.tex.offset.set(0, 1 - (npc.dirRow + 1) * 0.25);
            }
          } else {
            const npcSpeed = 2.05;
            const step = Math.min(dist, npcSpeed * dt);
            const nx = npc.x + (dx / dist) * step;
            const nz = npc.z + (dz / dist) * step;
            const resolved = navGrid.resolveStep(npc.x, npc.z, nx, nz);
            const moved = Math.hypot(resolved.x - npc.x, resolved.z - npc.z);
            if (moved < 0.002) {
              npc.path = [];
              npc.pauseUntil = now + 1600;
            } else {
              npc.x = resolved.x;
              npc.z = resolved.z;
              npc.walkPhase += moved * 2.4;
              if (npc.is4Dir) {
                npc.dirRow = velocityTo4DirRow(dx, dz);
                const col = Math.floor(npc.walkPhase) % 4;
                npc.tex.offset.set(col * 0.25, 1 - (npc.dirRow + 1) * 0.25);
              }
            }
          }
        }
        const ny = sceneDef.getGroundY(npc.x, npc.z);
        const bob = npc.is4Dir ? 0 : Math.abs(Math.sin(npc.walkPhase * 1.6)) * 0.06;
        npc.sprite.position.set(npc.x, ny + 0.78 + bob, npc.z);
        npc.shadow.position.set(npc.x, ny + 0.03, npc.z);
        npc.bubble.position.set(npc.x, ny + 1.72 + Math.sin(now * 0.004) * 0.05, npc.z);
      }

      // Animate Radar Ring
      if (radarPulseRef.current > 0) {
        radarPulseRef.current = Math.max(0, radarPulseRef.current - dt * 0.85);
        const prog = 1 - radarPulseRef.current;
        const radius = 1 + prog * 18;
        radarRing.position.set(playerPosRef.current.x, py + 0.14, playerPosRef.current.z);
        radarRing.scale.set(radius, radius, 1);
        radarRingMat.opacity = radarPulseRef.current * 0.85;
      } else {
        radarRingMat.opacity = 0;
      }

      // Animate Portal Rings & Hidden Loot Sparkles
      for (const pr of portalRings) {
        const sc = 1 + Math.sin(now * 0.005) * 0.12;
        pr.scale.set(sc, sc, 1);
      }
      for (const lb of lootBeacons) {
        const picked = collectedLootRef.current.has(lb.id);
        lb.sprite.visible = !picked;
        if (!picked) {
          const mat = lb.sprite.material as THREE.SpriteMaterial;
          mat.opacity = radarRevealedRef.current ? 0.98 : 0.24;
          const sc = radarRevealedRef.current ? 1.25 + Math.sin(now * 0.008) * 0.18 : 0.72;
          lb.sprite.scale.set(sc, sc, 1);
          lb.sprite.position.y = lb.baseY + Math.sin(now * 0.004) * 0.12;
        }
      }

      if (waterMat) {
        waterMat.emissiveIntensity = 0.65 + Math.sin(now * 0.0022) * 0.2;
      }
      motes.rotation.y = now * 0.00004;

      // Smooth Fixed-Angle Orthographic Follow Camera (ZERO rotation!)
      const desiredCam = new THREE.Vector3(playerPosRef.current.x, py + 12.2, playerPosRef.current.z + 13.5);
      camera.position.lerp(desiredCam, Math.min(1, dt * 7));
      camera.lookAt(camera.position.x, camera.position.y - 11.4, camera.position.z - 14.0);

      renderer.render(scene, camera);

      if (now - lastHudSync > 120) {
        lastHudSync = now;
        const p = playerPosRef.current;
        setMinimapPos({ x: p.x, z: p.z });
        setNpcMinimapPts(npcRuntimes.map((n) => ({ id: n.def.id, x: n.x, z: n.z })));

        const hitHotspot = sceneDef.hotspots.find((h) => Math.hypot(h.x - p.x, h.z - p.z) <= h.radius) || null;
        setNearbyHotspot(hitHotspot);

        const hitNpc = npcRuntimes.find((n) => Math.hypot(n.x - p.x, n.z - p.z) <= 2.3)?.def || null;
        setNearbyNpc(hitNpc);

        setNearbyLoot(
          sceneDef.hiddenLoot.find(
            (l) => !collectedLootRef.current.has(l.id) && Math.hypot(l.x - p.x, l.z - p.z) <= 2.4
          ) || null
        );

        const isBehind = sceneDef.trees.some(
          ([tx, tz]) => p.z < tz + 0.1 && Math.hypot(p.x - tx, p.z - (tz - 1.1)) < 2.2
        );
        setBehindTreeActive(isBehind);
      }

      raf = requestAnimationFrame(animate);
    };
    raf = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.dispose();
    };
  }, [sceneDef, navGrid, save.apostle, locale]);

  const classMeta = CLASS_META[save.classId];
  const hpPct = Math.max(0, Math.min(100, Math.round((save.stats.stamina / Math.max(1, save.stats.maxStamina)) * 100)));
  const mpMax = Math.max(60, save.stats.level * 25 + 40);
  const mpPct = Math.max(0, Math.min(100, Math.round((save.stats.magic / mpMax) * 100)));

  return (
    <section
      className="hd2d-town-stage rpg-v4-stage"
      data-testid="hd2d-town-screen"
      data-scene-id={sceneId}
      data-behind-tree={behindTreeActive ? 'true' : 'false'}
    >
      <div ref={mountRef} className="hd2d-canvas-host" />

      {/* ── UPPER-LEFT: ORNATE RPG CHARACTER FRAME (Class Emblem + Title + HP/MP — ZERO tutorial text, ZERO portrait!) ── */}
      <div className="rpg-upper-left" data-testid="rpg-char-frame">
        <div className="rpg-char-frame">
          <div className="rpg-class-emblem" style={{ borderColor: classMeta.color, color: classMeta.color }}>
            {classMeta.icon === 'wand' && <Wand2 size={22} />}
            {classMeta.icon === 'sword' && <Swords size={22} />}
            {classMeta.icon === 'zap' && <Zap size={22} />}
            {classMeta.icon === 'sparkles' && <Sparkles size={22} />}
          </div>
          <div className="rpg-char-meta">
            <div className="rpg-char-title-row">
              <span className="rpg-char-title-badge" style={{ color: classMeta.color }}>
                {classMeta.title[locale]}
              </span>
              <span className="rpg-char-lv">Lv.{save.stats.level}</span>
            </div>
            <div className="rpg-char-name-row">
              <strong>{save.playerName}</strong>
              <span className="rpg-gold-chip">🪙 {save.stats.gold.toLocaleString()}</span>
            </div>
            <div className="rpg-bar-line">
              <span className="rpg-bar-lbl hp">HP</span>
              <div className="rpg-bar-track">
                <div className="rpg-bar-fill hp" style={{ width: `${hpPct}%` }} />
              </div>
              <span className="rpg-bar-num">{save.stats.stamina}/{save.stats.maxStamina}</span>
            </div>
            <div className="rpg-bar-line">
              <span className="rpg-bar-lbl mp">MP</span>
              <div className="rpg-bar-track">
                <div className="rpg-bar-fill mp" style={{ width: `${mpPct}%` }} />
              </div>
              <span className="rpg-bar-num">{save.stats.magic}/{mpMax}</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── UPPER-RIGHT: MAPLESTORY-STYLE 5-SLOT PINNED QUEST TRACKER ── */}
      <aside className="rpg-quest-tracker" data-testid="rpg-quest-tracker">
        <button type="button" className="rpg-qt-header" onClick={onOpenQuests}>
          <span><ScrollText size={13} /> {locale === 'en' ? 'Quest Tracker' : '任務追蹤'} ({trackedQuests.length}/5)</span>
          <span className="rpg-qt-manage">{locale === 'en' ? 'Log' : '總覽'} ▸</span>
        </button>
        <div className="rpg-qt-list">
          {trackedQuests.length === 0 ? (
            <div className="rpg-qt-empty">
              {locale === 'en' ? 'No active quests — visit Guild Hall!' : '尚無追蹤任務，前往公會承接！'}
            </div>
          ) : (
            trackedQuests.map((q) => {
              const ready = q.isComplete(save);
              return (
                <button
                  key={q.id}
                  type="button"
                  className={`rpg-qt-item${ready ? ' is-ready' : ''}`}
                  onClick={onOpenQuests}
                  data-testid={`hud-quest-${q.id}`}
                >
                  <div className="rpg-qt-title">
                    <span className={`rpg-qt-tag ${q.category}`}>
                      {q.category === 'main' ? '主線' : '支線'}
                    </span>
                    <span>{q.title[locale]}</span>
                  </div>
                  <div className="rpg-qt-prog">
                    {ready ? '✅ ' : '▸ '}
                    {q.progressText(save, locale)}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* ── PROXIMITY [F] INTERACT PROMPT ── */}
      {(nearbyLoot || nearbyNpc || nearbyHotspot) && !activeVnNpc && (
        <div className="hd2d-interact-pill" data-testid="hd2d-interact-prompt">
          <button type="button" className="btn-gold-lg" onClick={handleInteractPrimary}>
            <MapPin size={16} />
            <span>
              {nearbyLoot
                ? `[F] ✨ 拾取：${nearbyLoot.label[locale]}`
                : nearbyNpc
                  ? `[F] 💬 與 ${nearbyNpc.name[locale]} 對話`
                  : `[F] ${nearbyHotspot!.icon} ${nearbyHotspot!.label[locale]}`}
            </span>
          </button>
        </div>
      )}

      {/* ── VN DIALOGUE BOX ── */}
      {activeVnNpc && (
        <div className="vn-overlay-stage" data-testid="vn-dialogue-overlay">
          <div className="vn-portraits-row">
            <img
              src={`./assets/standees/${save.apostle}.webp`}
              alt={t.apostleNames[save.apostle]}
              className="vn-half-standee"
            />
            <img
              src={`./assets/hd2d/${activeVnNpc.fallbackFile}`}
              alt={activeVnNpc.name[locale]}
              className="vn-npc-bust"
            />
          </div>
          <div className="glass-panel vn-dialog-box">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span className="v2-badge-gold" style={{ fontSize: '0.85rem', padding: '0.2rem 0.65rem' }}>
                  {activeVnNpc.name[locale]}
                </span>
                <small style={{ color: '#94A3B8' }}>{activeVnNpc.role[locale]}</small>
              </div>
              <div style={{ display: 'flex', gap: '0.4rem' }}>
                <button
                  type="button"
                  className={vnAutoPlay ? 'btn-gold-xs' : 'btn-glass-xs'}
                  onClick={() => setVnAutoPlay((a) => !a)}
                >
                  <Play size={11} /> 自動播放
                </button>
                <button type="button" className="btn-glass-xs" onClick={() => setVnLogOpen((o) => !o)}>
                  <History size={11} /> 對話紀錄
                </button>
                <button type="button" className="btn-icon-sm" onClick={() => setActiveVnNpc(null)}>
                  <X size={15} />
                </button>
              </div>
            </div>

            {vnLogOpen ? (
              <div style={{ maxHeight: 110, overflowY: 'auto', fontSize: '0.82rem', color: '#CBD5E1' }}>
                {vnHistory.map((h, i) => (
                  <div key={i} style={{ marginBottom: 4 }}><b>{h.speaker}：</b>{h.text}</div>
                ))}
              </div>
            ) : (
              <p style={{ margin: '0.35rem 0 0.75rem', fontSize: '0.96rem', lineHeight: 1.6, color: '#F8FAFC' }}>
                {activeVnNpc.lines[locale][vnLineIdx]}
              </p>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              {vnLineIdx < activeVnNpc.lines[locale].length - 1 ? (
                <button
                  type="button"
                  className="btn-glass-xs"
                  onClick={() => {
                    const next = vnLineIdx + 1;
                    setVnLineIdx(next);
                    setVnHistory((prev) => [
                      ...prev.slice(-14),
                      { speaker: activeVnNpc.name[locale], text: activeVnNpc.lines[locale][next] },
                    ]);
                  }}
                >
                  [F] 下一句 ▶
                </button>
              ) : null}
              {activeVnNpc.actionKind && activeVnNpc.actionLabel && (
                <button
                  type="button"
                  className="btn-gold-xs"
                  onClick={() => {
                    const k = activeVnNpc.actionKind!;
                    setActiveVnNpc(null);
                    triggerHotspotKind(k);
                  }}
                >
                  ✨ {activeVnNpc.actionLabel[locale]}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── BOTTOM-LEFT: LIVE ANIMATED VIDEO CHARACTER PORTRAIT (NO D-PAD ON PC!) ── */}
      <button
        type="button"
        className="rpg-live-portrait-frame"
        data-testid="rpg-live-portrait"
        onClick={() => setPortraitClickPlaying(true)}
        title={t.apostleNames[save.apostle]}
      >
        <div className="rpg-live-portrait-inner">
          <video
            ref={portraitVideoRef}
            key={portraitClickPlaying ? 'click' : 'idle'}
            className="rpg-live-portrait-video"
            src={portraitClickPlaying ? './assets/video/gemini_click.webm' : './assets/video/gemini_idle.webm'}
            autoPlay
            loop={!portraitClickPlaying}
            muted
            playsInline
            onEnded={() => {
              if (portraitClickPlaying) setPortraitClickPlaying(false);
            }}
            data-testid="rpg-live-portrait-video"
          />
        </div>
        <span className="rpg-live-portrait-tag">{t.apostleNames[save.apostle]}</span>
      </button>

      {/* Mobile-only compact D-pad (strictly hidden on Desktop!) */}
      <div className="hd2d-touch-dpad mobile-only-dpad">
        <button
          type="button"
          className="dpad-btn"
          onPointerDown={() => { dpadRef.current = { dx: 0, dz: -1 }; }}
          onPointerUp={() => { dpadRef.current = { dx: 0, dz: 0 }; }}
          onPointerLeave={() => { dpadRef.current = { dx: 0, dz: 0 }; }}
        >▲</button>
        <div style={{ display: 'flex', gap: 4 }}>
          <button
            type="button"
            className="dpad-btn"
            onPointerDown={() => { dpadRef.current = { dx: -1, dz: 0 }; }}
            onPointerUp={() => { dpadRef.current = { dx: 0, dz: 0 }; }}
            onPointerLeave={() => { dpadRef.current = { dx: 0, dz: 0 }; }}
          >◀</button>
          <button
            type="button"
            className="dpad-btn"
            onPointerDown={() => { dpadRef.current = { dx: 0, dz: 1 }; }}
            onPointerUp={() => { dpadRef.current = { dx: 0, dz: 0 }; }}
            onPointerLeave={() => { dpadRef.current = { dx: 0, dz: 0 }; }}
          >▼</button>
          <button
            type="button"
            className="dpad-btn"
            onPointerDown={() => { dpadRef.current = { dx: 1, dz: 0 }; }}
            onPointerUp={() => { dpadRef.current = { dx: 0, dz: 0 }; }}
            onPointerLeave={() => { dpadRef.current = { dx: 0, dz: 0 }; }}
          >▶</button>
        </div>
      </div>

      {/* ── BOTTOM-CENTER: [1]–[5] RPG SKILL HOTBAR + REDESIGNED [Z] WALK/RUN ICON TOGGLE ── */}
      <div className="rpg-bottom-hotbar-wrap" data-testid="rpg-skill-hotbar">
        <button
          type="button"
          className={`rpg-walkrun-btn${runMode ? ' is-run' : ' is-walk'}`}
          data-testid="walk-run-toggle-btn"
          onClick={() => setRunMode((r) => !r)}
          title={runMode ? '[Z] Running Mode (Click or Z to Walk)' : '[Z] Walking Mode (Click or Z to Run)'}
          aria-label="Toggle Walk / Run"
        >
          <span className="rpg-hotkey-cap">Z</span>
          {runMode ? <Wind size={20} /> : <Footprints size={20} />}
        </button>

        <div className="rpg-hotbar-divider" aria-hidden="true" />

        <button
          type="button"
          className="rpg-skill-slot"
          data-testid="hotbar-skill-1"
          onClick={() => handleHotbarAction(1)}
          title={locale === 'en' ? '[1] Starlight Radar' : '[1] 星光探索雷達'}
        >
          <span className="rpg-hotkey-cap">1</span>
          <Radar size={19} color="#C084FC" />
          <span className="rpg-skill-name">{locale === 'en' ? 'Radar' : '星光探索'}</span>
        </button>

        <button
          type="button"
          className="rpg-skill-slot"
          data-testid="hotbar-skill-2"
          onClick={() => handleHotbarAction(2)}
          title={locale === 'en' ? '[2] Arcane Sense' : '[2] 魔導採集感知'}
        >
          <span className="rpg-hotkey-cap">2</span>
          <Sparkles size={19} color="#FDE047" />
          <span className="rpg-skill-name">{locale === 'en' ? 'Sense' : '魔導感知'}</span>
        </button>

        <button
          type="button"
          className="rpg-skill-slot"
          data-testid="hotbar-skill-3"
          onClick={() => handleHotbarAction(3)}
          title={locale === 'en' ? '[3] Gale Step (+Speed)' : '[3] 疾風步（加速 8 秒）'}
        >
          <span className="rpg-hotkey-cap">3</span>
          <Zap size={19} color="#38BDF8" />
          <span className="rpg-skill-name">{locale === 'en' ? 'Gale' : '疾風步'}</span>
        </button>

        <button
          type="button"
          className="rpg-skill-slot"
          data-testid="hotbar-skill-4"
          onClick={() => handleHotbarAction(4)}
          title={locale === 'en' ? '[4] Starlight Heal' : '[4] 治癒微光（回復體力）'}
        >
          <span className="rpg-hotkey-cap">4</span>
          <Heart size={19} color="#4ADE80" />
          <span className="rpg-skill-name">{locale === 'en' ? 'Heal' : '治癒微光'}</span>
        </button>

        <button
          type="button"
          className="rpg-skill-slot"
          data-testid="hotbar-skill-5"
          onClick={() => handleHotbarAction(5)}
          title={
            save.joinedAlchemistGuild
              ? '[5] 隨身鍊金釜（鍊金副職）'
              : '[5] 商道鑑定（檢視行情）'
          }
        >
          <span className="rpg-hotkey-cap">5</span>
          {save.joinedAlchemistGuild ? (
            <FlaskConical size={19} color="#E879F9" />
          ) : (
            <Shield size={19} color="#FBBF24" />
          )}
          <span className="rpg-skill-name">
            {save.joinedAlchemistGuild
              ? locale === 'en' ? 'Cauldron' : '隨身鍊金'
              : locale === 'en' ? 'Appraise' : '商道鑑定'}
          </span>
        </button>
      </div>

      {/* ── BOTTOM-RIGHT: ENLARGED DESIGNED ORNATE MINIMAP + [M] WORLD MAP ── */}
      <div className="rpg-minimap-frame" data-testid="hd2d-minimap">
        <div className="rpg-minimap-header">
          <span className="rpg-minimap-scene-name" data-testid="minimap-scene-name">
            <Compass size={13} /> {sceneDef.name[locale]}
          </span>
          <button
            type="button"
            className="rpg-minimap-world-btn"
            data-testid="open-world-map-btn"
            onClick={onOpenWorldMap}
          >
            <MapIcon size={12} /> [M]
          </button>
        </div>

        <div className="rpg-minimap-canvas">
          {sceneDef.hasWater && <div className="rpg-minimap-water" />}
          <div className="rpg-minimap-terrace" />

          {/* Hotspots / Buildings / Portals */}
          {sceneDef.hotspots.map((hs) => {
            const mx = ((hs.x + sceneDef.worldW / 2) / sceneDef.worldW) * 100;
            const my = ((hs.z + sceneDef.worldD / 2) / sceneDef.worldD) * 100;
            const isPortal = hs.kind === 'portal_scene' || hs.kind === 'dungeon_portal';
            return (
              <button
                key={hs.id}
                type="button"
                className={`rpg-minimap-dot${isPortal ? ' is-portal' : ''}`}
                style={{ left: `${mx}%`, top: `${my}%`, background: hs.color }}
                title={hs.label[locale]}
                onClick={() => {
                  const path = navGrid.findPath(playerPosRef.current.x, playerPosRef.current.z, hs.exitSpawn.x, hs.exitSpawn.z);
                  astarPathRef.current = path;
                }}
              />
            );
          })}

          {/* Wandering NPCs */}
          {npcMinimapPts.map((n) => (
            <div
              key={n.id}
              className="rpg-minimap-npc"
              style={{
                left: `${((n.x + sceneDef.worldW / 2) / sceneDef.worldW) * 100}%`,
                top: `${((n.z + sceneDef.worldD / 2) / sceneDef.worldD) * 100}%`,
              }}
            />
          ))}

          {/* Radar-revealed hidden loot */}
          {Date.now() < radarRevealedUntil &&
            sceneDef.hiddenLoot
              .filter((l) => !collectedLootIds.includes(l.id))
              .map((lt) => (
                <div
                  key={lt.id}
                  className="rpg-minimap-dot"
                  style={{
                    left: `${((lt.x + sceneDef.worldW / 2) / sceneDef.worldW) * 100}%`,
                    top: `${((lt.z + sceneDef.worldD / 2) / sceneDef.worldD) * 100}%`,
                    background: '#FDE047',
                    boxShadow: '0 0 8px #FDE047',
                  }}
                />
              ))}

          {/* Live Player Marker */}
          <div
            className="rpg-minimap-player"
            style={{
              left: `${((minimapPos.x + sceneDef.worldW / 2) / sceneDef.worldW) * 100}%`,
              top: `${((minimapPos.z + sceneDef.worldD / 2) / sceneDef.worldD) * 100}%`,
            }}
          />
        </div>
      </div>

      {toast && <div className="stage-toast">{toast}</div>}
    </section>
  );
};
