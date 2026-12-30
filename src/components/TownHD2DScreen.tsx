import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { ArrowLeft, Compass, MapPin, ScrollText } from 'lucide-react';
import type { Locale, SaveState, ScreenMode } from '../types';
import type { Translations } from '../i18n';
import type { JobMinigameKind } from '../engine/jobMinigames';
import type { V2HubTab } from './ChronicleV2HubModal';
import { MAIN_QUESTS } from '../data/quests';
import { TOWNS } from '../data/gameData';

interface TownHD2DScreenProps {
  t: Translations;
  locale: Locale;
  save: SaveState;
  toast: string | null;
  onReturnHome: () => void;
  onOpenQuests: () => void;
  onOpenAlchemy: () => void;
  onOpenV2Hub: (tab: V2HubTab) => void;
  onOpenJobMinigame: (kind: JobMinigameKind) => void;
  onNavigate: (screen: ScreenMode) => void;
}

export interface TownHotspot {
  id: string;
  x: number;
  z: number;
  radius: number;
  icon: string;
  color: string;
  kind: 'alchemy' | 'guild' | 'market' | 'bank' | 'gate' | 'academy' | 'fishing' | 'blacksmith' | 'tavern' | 'gathering';
  label: Record<Locale, string>;
  assetKey?: string;
}

const TOWN_HOTSPOTS: TownHotspot[] = [
  {
    id: 'alchemy',
    x: -7.2,
    z: -5.8,
    radius: 2.3,
    icon: '⚗️',
    color: '#C084FC',
    kind: 'alchemy',
    label: { 'zh-TW': '鍊金工坊（鍊金地圖）', en: 'Alchemy Workshop', ja: '錬金工房' },
    assetKey: 'bldg_alchemy',
  },
  {
    id: 'guild',
    x: -2.2,
    z: -5.8,
    radius: 2.3,
    icon: '🏅',
    color: '#FACC15',
    kind: 'guild',
    label: { 'zh-TW': '冒險家公會（Rank F–S）', en: 'Adventurer Guild', ja: '冒険者ギルド' },
    assetKey: 'bldg_guild',
  },
  {
    id: 'blacksmith',
    x: 2.8,
    z: -5.8,
    radius: 2.3,
    icon: '🔨',
    color: '#F97316',
    kind: 'blacksmith',
    label: { 'zh-TW': '鐵匠鋪（打鐵打工）', en: 'Blacksmith Forge (Job)', ja: '鍛冶屋（バイト）' },
    assetKey: 'bldg_blacksmith',
  },
  {
    id: 'tavern',
    x: 7.4,
    z: -5.6,
    radius: 2.3,
    icon: '🍳',
    color: '#FB7185',
    kind: 'tavern',
    label: { 'zh-TW': '星光酒館（出餐打工）', en: 'Starlight Tavern (Job)', ja: '星光酒場（バイト）' },
    assetKey: 'bldg_tavern',
  },
  {
    id: 'bank',
    x: -7.4,
    z: -2.2,
    radius: 2.1,
    icon: '🏦',
    color: '#34D399',
    kind: 'bank',
    label: { 'zh-TW': '王室銀行與莊園', en: 'Royal Bank & Estate', ja: '王室銀行・荘園' },
    assetKey: 'bldg_bank',
  },
  {
    id: 'gate',
    x: 7.8,
    z: -1.8,
    radius: 2.2,
    icon: '🧭',
    color: '#38BDF8',
    kind: 'gate',
    label: { 'zh-TW': '城外大門（地下城／跑商）', en: 'Town Gate (Dungeon)', ja: '城門（ダンジョン）' },
    assetKey: 'bldg_gate',
  },
  {
    id: 'market',
    x: -4.8,
    z: 2.8,
    radius: 2.3,
    icon: '🛒',
    color: '#FDE047',
    kind: 'market',
    label: { 'zh-TW': '每日商店街（商人喊價）', en: 'Daily Market & Haggle', ja: '日替わり商店街' },
    assetKey: 'prop_stall',
  },
  {
    id: 'gathering',
    x: -8.2,
    z: 4.5,
    radius: 2.2,
    icon: '🌿',
    color: '#4ADE80',
    kind: 'gathering',
    label: { 'zh-TW': '崖邊草藥礦脈（採集打工）', en: 'Cliffside Herbs & Ore', ja: '崖辺採集ポイント' },
    assetKey: 'prop_flower',
  },
  {
    id: 'fishing',
    x: 2.8,
    z: 5.8,
    radius: 2.3,
    icon: '🎣',
    color: '#22D3EE',
    kind: 'fishing',
    label: { 'zh-TW': '河畔釣魚碼頭（Lv.1 釣點）', en: 'Lv.1 Fishpond Pier', ja: '河畔釣り桟橋' },
  },
];

/** Exact multi-tiered HD-2D terrain elevation (Upper Terrace + Stone Stairs + Lower Meadow) */
export function getTownGroundY(x: number, z: number): number {
  if (z <= -1.2) return 1.75; // Upper Town Terrace
  if (z >= 1.2) return 0.0; // Lower Riverside Meadow
  // Smooth stone staircase ramp between z = -1.2 and z = +1.2
  if (x >= -1.6 && x <= 1.8) {
    const t = (1.2 - z) / 2.4;
    return Math.max(0, Math.min(1.75, t * 1.75));
  }
  return z < 0 ? 1.75 : 0.0;
}

/** Clean floating signboard pill texture (wide 320x64 -> ZERO text truncation!) */
function makeFloatingSignTexture(icon: string, label: string): THREE.CanvasTexture {
  const cleanLabel = label.split(/[（(]/)[0].trim();
  const c = document.createElement('canvas');
  c.width = 320;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = 'rgba(14, 11, 28, 0.88)';
  ctx.beginPath();
  ctx.roundRect(10, 8, 300, 48, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.78)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.font = 'bold 24px sans-serif';
  ctx.fillStyle = '#FEF08A';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${icon} ${cleanLabel}`, 160, 33);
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
  ctx.fillText('···', 48, 27);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeTerrainTexture(c1: string, c2: string, accent: string): THREE.CanvasTexture {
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
  tex.repeat.set(8, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const TownHD2DScreen: React.FC<TownHD2DScreenProps> = ({
  t,
  locale,
  save,
  toast,
  onReturnHome,
  onOpenQuests,
  onOpenAlchemy,
  onOpenV2Hub,
  onOpenJobMinigame,
  onNavigate,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const playerPosRef = useRef({ x: 0.2, z: 2.2 });
  const targetPosRef = useRef<{ x: number; z: number } | null>(null);
  const keysRef = useRef<Record<string, boolean>>({});
  const dpadRef = useRef({ dx: 0, dz: 0 });
  const yawRef = useRef(0);
  const [nearbyHotspot, setNearbyHotspot] = useState<TownHotspot | null>(null);
  const [minimapPos, setMinimapPos] = useState({ x: 0.2, z: 2.2 });

  const townDef = TOWNS.find((tw) => tw.id === save.town) || TOWNS[0];
  const currentMainQuest = MAIN_QUESTS[save.mainQuestIndex] ?? null;

  const triggerHotspot = useMemo(
    () => (hs: TownHotspot) => {
      if (hs.kind === 'alchemy') onOpenAlchemy();
      else if (hs.kind === 'guild') onOpenV2Hub('guild');
      else if (hs.kind === 'market') onOpenV2Hub('merchants');
      else if (hs.kind === 'bank') onOpenV2Hub('bank');
      else if (hs.kind === 'academy') onOpenV2Hub('academy');
      else if (hs.kind === 'gate') onNavigate('outskirts');
      else if (hs.kind === 'fishing' || hs.kind === 'blacksmith' || hs.kind === 'tavern' || hs.kind === 'gathering') {
        onOpenJobMinigame(hs.kind);
      }
    },
    [onOpenAlchemy, onOpenV2Hub, onNavigate, onOpenJobMinigame]
  );

  // Keyboard listeners (WASD / Arrows / Q-E camera yaw / E or Enter interact)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      keysRef.current[k] = true;
      if (k === 'e' || k === 'enter') {
        const p = playerPosRef.current;
        const found = TOWN_HOTSPOTS.find((h) => Math.hypot(h.x - p.x, h.z - p.z) <= h.radius);
        if (found) triggerHotspot(found);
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
  }, [triggerHotspot]);

  // Main Three.js HD-2D Scene
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#1a233a');
    scene.fog = new THREE.FogExp2('#1e2a45', 0.024);

    const camera = new THREE.PerspectiveCamera(36, el.clientWidth / Math.max(1, el.clientHeight), 0.1, 120);
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(el.clientWidth, el.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    el.innerHTML = '';
    el.appendChild(renderer.domElement);

    // 1. Warm HD-2D Golden Sunlight + Cool Sky Hemisphere + Lantern Point Lights
    const hemi = new THREE.HemisphereLight('#d8eaff', '#3f3428', 1.05);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight('#ffdfa8', 1.75);
    sun.position.set(14, 22, 10);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 55;
    sun.shadow.camera.left = -18;
    sun.shadow.camera.right = 18;
    sun.shadow.camera.top = 18;
    sun.shadow.camera.bottom = -18;
    scene.add(sun);

    for (const [lx, ly, lz] of [
      [-4.8, 3.2, -4.2],
      [4.8, 3.2, -4.2],
      [-4.5, 1.5, 2.8],
      [2.8, 1.4, 5.2],
    ]) {
      const pt = new THREE.PointLight('#ffbe55', 2.4, 11);
      pt.position.set(lx, ly, lz);
      scene.add(pt);
    }

    // 2. Multi-Tiered HD-2D Terrain (Upper Terrace + Cliff Embankment + Stone Staircase + Lower Meadow + River!)
    const grassTex = makeTerrainTexture('#476b37', '#3b5b2d', '#86a855');
    const dirtTex = makeTerrainTexture('#7a5b3e', '#684c33', '#997754');
    const stoneTex = makeTerrainTexture('#6b7280', '#525866', '#9ca3af');
    const cliffTex = makeTerrainTexture('#594433', '#423124', '#6e5744');
    cliffTex.repeat.set(10, 1.5);

    const clickableMeshes: THREE.Object3D[] = [];

    // Upper Town Terrace
    const upperGeo = new THREE.BoxGeometry(24, 1.75, 10.5);
    const upperMat = [
      new THREE.MeshStandardMaterial({ map: cliffTex, roughness: 0.92 }),
      new THREE.MeshStandardMaterial({ map: cliffTex, roughness: 0.92 }),
      new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.88 }),
      new THREE.MeshStandardMaterial({ map: cliffTex, roughness: 0.95 }),
      new THREE.MeshStandardMaterial({ map: cliffTex, roughness: 0.92 }),
      new THREE.MeshStandardMaterial({ map: cliffTex, roughness: 0.92 }),
    ];
    const upperTerrace = new THREE.Mesh(upperGeo, upperMat);
    upperTerrace.position.set(0, 0.875, -6.45);
    upperTerrace.receiveShadow = true;
    upperTerrace.castShadow = true;
    scene.add(upperTerrace);
    clickableMeshes.push(upperTerrace);

    // Lower Riverside Meadow
    const lowerGeo = new THREE.BoxGeometry(24, 0.8, 7.6);
    const lowerMeadow = new THREE.Mesh(lowerGeo, upperMat);
    lowerMeadow.position.set(0, -0.4, 2.6);
    lowerMeadow.receiveShadow = true;
    scene.add(lowerMeadow);
    clickableMeshes.push(lowerMeadow);

    // Cobblestone Upper Plaza Road + Lower Dirt Path
    const upperRoad = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 2.6),
      new THREE.MeshStandardMaterial({ map: dirtTex, roughness: 0.9 })
    );
    upperRoad.rotation.x = -Math.PI / 2;
    upperRoad.position.set(0, 1.765, -3.2);
    upperRoad.receiveShadow = true;
    scene.add(upperRoad);

    const lowerPath = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 2.4),
      new THREE.MeshStandardMaterial({ map: dirtTex, roughness: 0.9 })
    );
    lowerPath.rotation.x = -Math.PI / 2;
    lowerPath.position.set(-1.0, 0.015, 3.0);
    lowerPath.receiveShadow = true;
    scene.add(lowerPath);

    // 7-Step Stone Staircase linking Upper Terrace -> Lower Meadow
    for (let s = 0; s < 7; s++) {
      const step = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 0.28, 0.42),
        new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.85 })
      );
      step.position.set(0.1, 1.62 - s * 0.25, -1.1 + s * 0.36);
      step.receiveShadow = true;
      step.castShadow = true;
      scene.add(step);
      clickableMeshes.push(step);
    }

    // Riverside Wooden-Stone Fishing Pier (Lv.1 Fishpond!)
    const pier = new THREE.Mesh(
      new THREE.BoxGeometry(3.0, 0.3, 2.2),
      new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.85 })
    );
    pier.position.set(2.8, 0.05, 6.4);
    pier.receiveShadow = true;
    pier.castShadow = true;
    scene.add(pier);
    clickableMeshes.push(pier);

    // Shimmering Reflective Teal-Emerald River Water!
    const waterMat = new THREE.MeshStandardMaterial({
      color: '#1b7a7e',
      emissive: '#0c3b46',
      roughness: 0.16,
      metalness: 0.55,
      transparent: true,
      opacity: 0.9,
    });
    const water = new THREE.Mesh(new THREE.PlaneGeometry(34, 10), waterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.set(0, -0.25, 10.6);
    water.receiveShadow = true;
    scene.add(water);

    // 3. ALL 16/16 HAND-PAINTED HD-2D RGBA ASSETS (ZERO geometric placeholder houses, blob trees, or blocky NPCs!)
    const texLoader = new THREE.TextureLoader();
    const loadHd2dTex = (file: string) => {
      const tex = texLoader.load(`./assets/hd2d/${file}`);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };
    const addGroundShadow = (x: number, y: number, z: number, rx: number, rz = rx * 0.55) => {
      const sh = new THREE.Mesh(
        new THREE.CircleGeometry(1, 20),
        new THREE.MeshBasicMaterial({ color: '#080614', transparent: true, opacity: 0.36 })
      );
      sh.rotation.x = -Math.PI / 2;
      sh.scale.set(rx, rz, 1);
      sh.position.set(x, y + 0.025, z);
      scene.add(sh);
    };

    const buildingFileByKind: Partial<Record<TownHotspot['kind'], { file: string; scale: number }>> = {
      alchemy: { file: 'bld_alchemy_shop.png', scale: 4.2 },
      guild: { file: 'bld_guild_hall.png', scale: 4.4 },
      blacksmith: { file: 'bld_smithy.png', scale: 4.2 },
      tavern: { file: 'bld_tavern.png', scale: 4.3 },
      bank: { file: 'bld_bank.png', scale: 4.1 },
      gate: { file: 'bld_home_cottage.png', scale: 4.0 },
      market: { file: 'prop_market_stall.png', scale: 3.1 },
      gathering: { file: 'prop_flower_bush.png', scale: 2.1 },
    };

    TOWN_HOTSPOTS.forEach((hs) => {
      const gy = getTownGroundY(hs.x, hs.z);
      const bSpec = buildingFileByKind[hs.kind];
      if (bSpec) {
        const tex = loadHd2dTex(bSpec.file);
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
        sp.scale.set(bSpec.scale, bSpec.scale, 1);
        sp.position.set(hs.x, gy + bSpec.scale * 0.46, hs.z - 0.5);
        scene.add(sp);
        addGroundShadow(hs.x, gy, hs.z - 0.45, bSpec.scale * 0.36);
      }

      // Crisp floating non-truncated signboard above every landmark
      const signTex = makeFloatingSignTexture(hs.icon, hs.label[locale]);
      const signSp = new THREE.Sprite(new THREE.SpriteMaterial({ map: signTex, transparent: true }));
      const signY = bSpec ? gy + bSpec.scale * 0.94 : gy + 1.45;
      signSp.scale.set(2.55, 0.52, 1);
      signSp.position.set(hs.x, signY, hs.z - 0.2);
      scene.add(signSp);

      // Subtle glowing interaction beacon ring on the floor
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.45, 0.62, 24),
        new THREE.MeshBasicMaterial({ color: hs.color, side: THREE.DoubleSide, transparent: true, opacity: 0.72 })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(hs.x, gy + 0.04, hs.z + 0.55);
      scene.add(ring);
    });

    // Hand-Painted Autumn Maple & Emerald Oak Trees (including iconic orange Autumn Maple right by the Lv.1 Fishpond Pier!)
    const mapleTex = loadHd2dTex('prop_maple_tree.png');
    const oakTex = loadHd2dTex('prop_oak_tree.png');
    const treePlacements: Array<[number, number, boolean, number]> = [
      [4.9, 4.6, true, 3.6], // Iconic Autumn Maple right beside the Riverside Fishing Pier!
      [-2.3, 1.1, true, 3.4],
      [-9.8, -4.0, true, 3.6],
      [9.6, -4.4, false, 3.6],
      [6.4, 2.0, true, 3.3],
      [-9.2, 2.2, false, 3.4],
      [8.8, 4.2, false, 3.5],
      [-6.8, 5.2, true, 3.2],
    ];
    for (const [tx, tz, isMaple, sc] of treePlacements) {
      const gy = getTownGroundY(tx, tz);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: isMaple ? mapleTex : oakTex, transparent: true }));
      sp.scale.set(sc, sc, 1);
      sp.position.set(tx, gy + sc * 0.46, tz);
      scene.add(sp);
      addGroundShadow(tx, gy, tz, sc * 0.3);
    }

    // Medieval Stone Well (Wandering Sword riverside landmark!)
    {
      const wellTex = loadHd2dTex('prop_well.png');
      const wx = -1.6;
      const wz = 3.8;
      const wy = getTownGroundY(wx, wz);
      const wellSp = new THREE.Sprite(new THREE.SpriteMaterial({ map: wellTex, transparent: true }));
      wellSp.scale.set(2.1, 2.1, 1);
      wellSp.position.set(wx, wy + 0.96, wz);
      scene.add(wellSp);
      addGroundShadow(wx, wy, wz, 0.72);
    }

    // 4 Warm Glowing Hand-Painted Street Lantern Posts (paired with warm amber point lights!)
    {
      const lanternTex = loadHd2dTex('prop_lantern_post.png');
      for (const [lx, lz] of [
        [-4.8, -3.5],
        [4.8, -3.5],
        [-3.0, 2.1],
        [1.5, 4.9],
      ]) {
        const ly = getTownGroundY(lx, lz);
        const lSp = new THREE.Sprite(new THREE.SpriteMaterial({ map: lanternTex, transparent: true }));
        lSp.scale.set(1.75, 2.05, 1);
        lSp.position.set(lx, ly + 0.98, lz);
        scene.add(lSp);
        addGroundShadow(lx, ly, lz, 0.35);
      }
    }

    // Lush Hand-Painted Flower Bushes framing cliffside & riverbanks
    {
      const bushTex = loadHd2dTex('prop_flower_bush.png');
      for (const [bx, bz] of [
        [-2.0, -1.5],
        [2.2, -1.5],
        [-6.6, 3.8],
        [0.4, 5.2],
        [5.6, 5.1],
      ]) {
        const by = getTownGroundY(bx, bz);
        const bSp = new THREE.Sprite(new THREE.SpriteMaterial({ map: bushTex, transparent: true }));
        bSp.scale.set(1.65, 1.65, 1);
        bSp.position.set(bx, by + 0.72, bz);
        scene.add(bSp);
        addGroundShadow(bx, by, bz, 0.55);
      }
    }

    // 4 Hand-Painted HD-2D Town NPCs with crisp floating 💬 speech bubbles!
    const bubbleTex = makeSpeechBubbleTexture();
    const npcConfigs: Array<[number, number, string]> = [
      [1.9, 2.0, 'npc_guild_master.png'],
      [-3.7, 3.5, 'npc_merchant.png'],
      [3.4, -3.4, 'npc_blacksmith.png'],
      [3.4, 5.0, 'npc_tavern_keeper.png'],
    ];
    for (const [nx, nz, file] of npcConfigs) {
      const gy = getTownGroundY(nx, nz);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: loadHd2dTex(file), transparent: true }));
      sp.scale.set(1.5, 1.5, 1);
      sp.position.set(nx, gy + 0.72, nz);
      scene.add(sp);
      addGroundShadow(nx, gy, nz, 0.42);
      const bub = new THREE.Sprite(new THREE.SpriteMaterial({ map: bubbleTex, transparent: true }));
      bub.scale.set(0.68, 0.45, 1);
      bub.position.set(nx, gy + 1.62, nz);
      scene.add(bub);
    }

    // 4. Hero 8-Direction Animated Sprite Billboard (hero_knight_8dir.png)
    const heroTex = new THREE.TextureLoader().load('./assets/sprites/dungeon/hero_knight_8dir.png');
    heroTex.colorSpace = THREE.SRGBColorSpace;
    heroTex.magFilter = THREE.NearestFilter;
    heroTex.minFilter = THREE.NearestFilter;
    heroTex.repeat.set(0.25, 0.125);
    heroTex.offset.set(0, 0.875);
    const heroSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: heroTex, transparent: true }));
    heroSprite.scale.set(1.5, 1.5, 1);
    scene.add(heroSprite);

    // Grounded soft shadow disc under hero
    const heroShadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.46, 20),
      new THREE.MeshBasicMaterial({ color: '#090717', transparent: true, opacity: 0.42 })
    );
    heroShadow.rotation.x = -Math.PI / 2;
    scene.add(heroShadow);

    // 5. Floating Golden HD-2D Dust Motes
    const moteCount = 90;
    const motePos = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      motePos[i * 3] = (Math.random() - 0.5) * 22;
      motePos[i * 3 + 1] = 0.6 + Math.random() * 4.2;
      motePos[i * 3 + 2] = (Math.random() - 0.5) * 16;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    const motes = new THREE.Points(
      moteGeo,
      new THREE.PointsMaterial({ color: '#fef08a', size: 0.12, transparent: true, opacity: 0.72 })
    );
    scene.add(motes);

    // Click-to-Walk Raycaster on Terrain
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const onPointerDown = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      if (hits.length > 0) {
        const pt = hits[0].point;
        targetPosRef.current = {
          x: Math.max(-10.5, Math.min(10.5, pt.x)),
          z: Math.max(-8.2, Math.min(6.4, pt.z)),
        };
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);

    const onResize = () => {
      if (!el) return;
      camera.aspect = el.clientWidth / Math.max(1, el.clientHeight);
      camera.updateProjectionMatrix();
      renderer.setSize(el.clientWidth, el.clientHeight);
    };
    window.addEventListener('resize', onResize);

    // 6. 60 FPS Animation Loop
    let raf = 0;
    let last = performance.now();
    let walkAnim = 0;
    let lastHudSync = 0;

    const animate = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      // Q / E Camera Orbit
      if (keysRef.current['q']) yawRef.current = Math.max(-0.55, yawRef.current - dt * 1.1);
      if (keysRef.current['e'] && !nearbyHotspot) {
        // E interacts when near a hotspot; subtle orbit when clear
      }
      if (keysRef.current['r']) yawRef.current *= 0.9;

      // Movement vector (WASD / Arrows / D-Pad / Click-to-Walk)
      let vx = dpadRef.current.dx;
      let vz = dpadRef.current.dz;
      if (keysRef.current['w'] || keysRef.current['arrowup']) vz -= 1;
      if (keysRef.current['s'] || keysRef.current['arrowdown']) vz += 1;
      if (keysRef.current['a'] || keysRef.current['arrowleft']) vx -= 1;
      if (keysRef.current['d'] || keysRef.current['arrowright']) vx += 1;

      if (vx !== 0 || vz !== 0) {
        targetPosRef.current = null;
      } else if (targetPosRef.current) {
        const dx = targetPosRef.current.x - playerPosRef.current.x;
        const dz = targetPosRef.current.z - playerPosRef.current.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.25) {
          vx = dx / dist;
          vz = dz / dist;
        } else {
          targetPosRef.current = null;
        }
      }

      const moving = Math.hypot(vx, vz) > 0.05;
      if (moving) {
        const len = Math.hypot(vx, vz);
        const speed = 5.4;
        const nx = Math.max(-10.5, Math.min(10.5, playerPosRef.current.x + (vx / len) * speed * dt));
        const nz = Math.max(-8.2, Math.min(6.4, playerPosRef.current.z + (vz / len) * speed * dt));
        playerPosRef.current.x = nx;
        playerPosRef.current.z = nz;
        walkAnim += dt * 8.5;
        const frameCol = Math.floor(walkAnim) % 4;
        const ang = Math.atan2(vz, vx);
        const dirRow = ((Math.round(ang / (Math.PI / 4)) + 6) % 8);
        heroTex.offset.set(frameCol * 0.25, 1 - (dirRow + 1) * 0.125);
      }

      const py = getTownGroundY(playerPosRef.current.x, playerPosRef.current.z);
      heroSprite.position.set(playerPosRef.current.x, py + 0.72, playerPosRef.current.z);
      heroShadow.position.set(playerPosRef.current.x, py + 0.03, playerPosRef.current.z);

      // Gentle water shimmer & dust motes
      waterMat.emissiveIntensity = 0.65 + Math.sin(now * 0.0022) * 0.2;
      motes.rotation.y = now * 0.00004;

      // Smooth HD-2D Follow Camera
      const camDist = 11.5;
      const camX = playerPosRef.current.x * 0.72 + Math.sin(yawRef.current) * camDist;
      const camZ = playerPosRef.current.z * 0.65 + Math.cos(yawRef.current) * camDist;
      camera.position.lerp(new THREE.Vector3(camX, py + 7.2, camZ), Math.min(1, dt * 6));
      camera.lookAt(playerPosRef.current.x * 0.75, py + 0.9, playerPosRef.current.z * 0.7 - 0.8);

      renderer.render(scene, camera);

      // Periodic HUD & Proximity Sync (every 120ms -> zero React churn!)
      if (now - lastHudSync > 120) {
        lastHudSync = now;
        const p = playerPosRef.current;
        setMinimapPos({ x: p.x, z: p.z });
        const hit = TOWN_HOTSPOTS.find((h) => Math.hypot(h.x - p.x, h.z - p.z) <= h.radius) || null;
        setNearbyHotspot((prev) => (prev?.id === hit?.id ? prev : hit));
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
  }, [locale]);

  return (
    <section className="hd2d-town-stage" data-testid="hd2d-town-screen">
      {/* Three.js 3D Diorama Canvas */}
      <div ref={mountRef} className="hd2d-canvas-host" />

      {/* Authentic HD-2D Tilt-Shift Bokeh Top & Bottom Blur Masks */}
      <div className="hd2d-tiltshift-top" aria-hidden="true" />
      <div className="hd2d-tiltshift-bottom" aria-hidden="true" />

      {/* Wandering Sword-Inspired Top-Left Portrait, Vitals & Quest Tracker */}
      <div className="hd2d-hud-topleft">
        <div className="hd2d-portrait-card">
          <img
            src={`./assets/portraits/${save.apostle}.webp`}
            alt={t.apostleNames[save.apostle]}
            className="hd2d-portrait-img"
          />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: '0.86rem', color: '#FEF08A' }}>
              {save.playerName} · {t.townNames[townDef.id]}
            </div>
            <div className="hd2d-bar-row">
              <span>STA</span>
              <div className="mini-bar"><div style={{ width: `${(save.stats.stamina / save.stats.maxStamina) * 100}%`, background: '#34D399' }} /></div>
            </div>
            <div className="hd2d-bar-row">
              <span>MP</span>
              <div className="mini-bar"><div style={{ width: `${Math.min(100, save.stats.magic * 2)}%`, background: '#38BDF8' }} /></div>
            </div>
          </div>
        </div>

        <div className="hd2d-quest-tracker" onClick={onOpenQuests}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: '#FDE047', fontWeight: 700, fontSize: '0.8rem' }}>
            <ScrollText size={13} />
            <span>{locale === 'en' ? 'Active Quest' : '當前任務追蹤'}</span>
          </div>
          <div style={{ fontSize: '0.78rem', color: '#E2E8F0', marginTop: '0.2rem' }}>
            {currentMainQuest ? currentMainQuest.title[locale] : '探索 HD-2D 城鎮・鍊金・跑商・衝刺 Rank S！'}
          </div>
          <div style={{ fontSize: '0.72rem', color: '#94A3B8', marginTop: '0.2rem' }}>
            WASD / 點擊地板行走 · [E] 與建築／釣點互動
          </div>
        </div>
      </div>

      {/* Top-Left-Below Quick Navigation Pills (Return Home & Quick Jobs/Landmarks) */}
      <div className="hd2d-quick-bar">
        <button type="button" className="btn-glass-xs" data-testid="hd2d-return-home-btn" onClick={onReturnHome}>
          <ArrowLeft size={13} /> {locale === 'en' ? 'Home' : '回自宅'}
        </button>
        <button type="button" className="btn-gold-xs" data-testid="hd2d-quick-fishing-btn" onClick={() => onOpenJobMinigame('fishing')}>
          🎣 河畔釣魚
        </button>
        <button type="button" className="btn-gold-xs" data-testid="hd2d-quick-blacksmith-btn" onClick={() => onOpenJobMinigame('blacksmith')}>
          🔨 鐵匠打鐵
        </button>
        <button type="button" className="btn-gold-xs" data-testid="hd2d-quick-tavern-btn" onClick={() => onOpenJobMinigame('tavern')}>
          🍳 酒館出餐
        </button>
        <button type="button" className="btn-gold-xs" data-testid="hd2d-quick-gathering-btn" onClick={() => onOpenJobMinigame('gathering')}>
          🌿 崖邊採藥
        </button>
      </div>

      {/* Proximity [E] Interact Floating Prompt */}
      {nearbyHotspot && (
        <div className="hd2d-interact-pill" data-testid="hd2d-interact-prompt">
          <button
            type="button"
            className="btn-gold-lg"
            onClick={() => triggerHotspot(nearbyHotspot)}
          >
            <MapPin size={16} />
            <span>[E] {nearbyHotspot.icon} {nearbyHotspot.label[locale]}</span>
          </button>
        </div>
      )}

      {/* Bottom-Left Touch D-Pad (Mobile Friendly!) */}
      <div className="hd2d-touch-dpad">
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

      {/* Bottom-Right Circular Minimap (Triangle Strategy Style — Click Any Landmark to Auto-Walk!) */}
      <div className="hd2d-minimap" data-testid="hd2d-minimap" title="Click a landmark to auto-walk">
        <div className="hd2d-minimap-water" />
        <div className="hd2d-minimap-terrace" />
        {TOWN_HOTSPOTS.map((hs) => {
          const mx = ((hs.x + 11) / 22) * 100;
          const my = ((hs.z + 9) / 18) * 100;
          return (
            <button
              key={hs.id}
              type="button"
              className="hd2d-minimap-dot"
              style={{ left: `${mx}%`, top: `${my}%`, background: hs.color }}
              title={hs.label[locale]}
              onClick={() => {
                targetPosRef.current = { x: hs.x, z: hs.z + 0.8 };
              }}
            />
          );
        })}
        <div
          className="hd2d-minimap-player"
          style={{
            left: `${((minimapPos.x + 11) / 22) * 100}%`,
            top: `${((minimapPos.z + 9) / 18) * 100}%`,
          }}
        />
        <Compass size={12} className="hd2d-minimap-compass" />
      </div>

      {toast && <div className="stage-toast">{toast}</div>}
    </section>
  );
};
