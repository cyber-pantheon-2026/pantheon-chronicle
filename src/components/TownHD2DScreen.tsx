import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { ArrowLeft, Compass, History, MapPin, Play, Radar, ScrollText, Wind, X } from 'lucide-react';
import type { AlchemyIngredientId, Locale, SaveState, ScreenMode } from '../types';
import type { Translations } from '../i18n';
import type { JobMinigameKind } from '../engine/jobMinigames';
import type { V2HubTab } from './ChronicleV2HubModal';
import { MAIN_QUESTS } from '../data/quests';
import { TOWNS } from '../data/gameData';
import {
  getTownLayoutV31,
  type HiddenLootSpot,
  type TownHotspotV31,
  type TownNpcDef,
} from '../data/townLayoutsV31';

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
  onCollectHiddenLoot: (gold: number, herb: AlchemyIngredientId | undefined, label: string) => void;
  onNavigate: (screen: ScreenMode) => void;
}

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
  onCollectHiddenLoot,
  onNavigate,
}) => {
  const layout = useMemo(() => getTownLayoutV31(save.town), [save.town]);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const playerPosRef = useRef({ x: layout.spawn.x, z: layout.spawn.z });
  const targetPosRef = useRef<{ x: number; z: number } | null>(null);
  const keysRef = useRef<Record<string, boolean>>({});
  const dpadRef = useRef({ dx: 0, dz: 0 });
  const yawRef = useRef(0);
  const radarPulseRef = useRef(0); // >0 while expanding Search Radar wave!

  const [dashActive, setDashActive] = useState(false);
  const dashRef = useRef(false);
  dashRef.current = dashActive;

  const [radarRevealedUntil, setRadarRevealedUntil] = useState(0);
  const radarRevealedRef = useRef(false);
  radarRevealedRef.current = Date.now() < radarRevealedUntil;

  const [collectedLootIds, setCollectedLootIds] = useState<string[]>([]);
  const collectedLootRef = useRef<Set<string>>(new Set());
  collectedLootRef.current = new Set(collectedLootIds);

  const [nearbyHotspot, setNearbyHotspot] = useState<TownHotspotV31 | null>(null);
  const [nearbyNpc, setNearbyNpc] = useState<TownNpcDef | null>(null);
  const [nearbyLoot, setNearbyLoot] = useState<HiddenLootSpot | null>(null);
  const [minimapPos, setMinimapPos] = useState({ x: layout.spawn.x, z: layout.spawn.z });

  // Brown Dust 2 / VN Half-Body Portrait Dialogue State
  const [activeVnNpc, setActiveVnNpc] = useState<TownNpcDef | null>(null);
  const [vnLineIdx, setVnLineIdx] = useState(0);
  const [vnAutoPlay, setVnAutoPlay] = useState(false);
  const [vnLogOpen, setVnLogOpen] = useState(false);
  const [vnHistory, setVnHistory] = useState<Array<{ speaker: string; text: string }>>([]);

  // Reset spawn when town changes
  useEffect(() => {
    playerPosRef.current = { x: layout.spawn.x, z: layout.spawn.z };
    targetPosRef.current = null;
    setMinimapPos({ x: layout.spawn.x, z: layout.spawn.z });
  }, [layout]);

  const townDef = TOWNS.find((tw) => tw.id === save.town) || TOWNS[0];
  const currentMainQuest = MAIN_QUESTS[save.mainQuestIndex] ?? null;

  const triggerHotspot = useMemo(
    () => (kind: TownHotspotV31['kind']) => {
      if (kind === 'home_door') onReturnHome();
      else if (kind === 'alchemy') onOpenAlchemy();
      else if (kind === 'guild') onOpenV2Hub('guild');
      else if (kind === 'market') onOpenV2Hub('merchants');
      else if (kind === 'bank') onOpenV2Hub('bank');
      else if (kind === 'academy') onOpenV2Hub('academy');
      else if (kind === 'caravan') onOpenV2Hub('caravan');
      else if (kind === 'gate') onNavigate('outskirts');
      else if (kind === 'fishing' || kind === 'blacksmith' || kind === 'tavern' || kind === 'gathering') {
        onOpenJobMinigame(kind);
      }
    },
    [onReturnHome, onOpenAlchemy, onOpenV2Hub, onNavigate, onOpenJobMinigame]
  );

  const triggerSearchRadar = () => {
    radarPulseRef.current = 1.0;
    setRadarRevealedUntil(Date.now() + 15000);
  };

  const openNpcVn = (npc: TownNpcDef) => {
    setActiveVnNpc(npc);
    setVnLineIdx(0);
    setVnLogOpen(false);
    setVnHistory((prev) => [
      ...prev.slice(-14),
      { speaker: npc.name[locale], text: npc.lines[locale][0] || '' },
    ]);
  };

  // Auto-Play VN timer
  useEffect(() => {
    if (!activeVnNpc || !vnAutoPlay) return;
    const lines = activeVnNpc.lines[locale];
    if (vnLineIdx >= lines.length - 1) return;
    const id = setTimeout(() => {
      const next = vnLineIdx + 1;
      setVnLineIdx(next);
      setVnHistory((prev) => [...prev.slice(-14), { speaker: activeVnNpc.name[locale], text: lines[next] }]);
    }, 2600);
    return () => clearTimeout(id);
  }, [activeVnNpc, vnAutoPlay, vnLineIdx, locale]);

  const handleInteractPrimary = () => {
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
      triggerHotspot(nearbyHotspot.kind);
    }
  };

  // Keyboard Controls (WASD / Shift Dash / F Search Radar / Q-E Orbit / E Interact)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      keysRef.current[k] = true;
      if (k === 'f') {
        triggerSearchRadar();
      } else if (k === 'e' || k === 'enter') {
        handleInteractPrimary();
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

  // Main Three.js 3x Large HD-2D Town Scene
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(layout.skyHex);
    scene.fog = new THREE.FogExp2(layout.fogHex, 0.016);

    const camera = new THREE.PerspectiveCamera(36, el.clientWidth / Math.max(1, el.clientHeight), 0.1, 140);
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(el.clientWidth, el.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    el.innerHTML = '';
    el.appendChild(renderer.domElement);

    // Dynamic 09:00 AM -> 18:00 PM Daylight Atmosphere!
    const dayProg = Math.max(0, Math.min(1, (save.currentMinute - 540) / 540)); // 0=morning, 0.5=noon, 1=sunset
    const sunColor =
      dayProg < 0.35 ? '#ffe3b3' : dayProg < 0.72 ? '#fff8e6' : '#ff9a5a';
    const hemiSky = dayProg > 0.72 ? '#fca5a5' : '#dbeafe';

    scene.add(new THREE.HemisphereLight(hemiSky, '#3b2e26', 1.1));
    const sun = new THREE.DirectionalLight(sunColor, 1.75);
    sun.position.set(16 - dayProg * 14, 24 - dayProg * 6, 14);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    scene.add(sun);

    // Multi-Tiered 3x Large Terrain
    const groundTex = makeTerrainTexture(layout.groundColors[0], layout.groundColors[1], layout.groundColors[2], 14, 10);
    const roadTex = makeTerrainTexture(layout.roadColors[0], layout.roadColors[1], layout.roadColors[2], 10, 3);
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

    // Upper Hilltop Terrace (z = -15..-5)
    const upperH = layout.archetype === 'harbor' ? 1.4 : layout.archetype === 'imperial' ? 2.0 : 2.2;
    const upperMesh = new THREE.Mesh(new THREE.BoxGeometry(layout.worldW, upperH, 10.2), tierMats);
    upperMesh.position.set(0, upperH / 2, -10.0);
    upperMesh.receiveShadow = true;
    scene.add(upperMesh);
    clickableMeshes.push(upperMesh);

    // Mid Terrace (Forest only) or Grand Imperial Plaza
    if (layout.archetype === 'forest') {
      const midMesh = new THREE.Mesh(new THREE.BoxGeometry(layout.worldW, 1.1, 8.6), tierMats);
      midMesh.position.set(0, 0.55, -0.7);
      midMesh.receiveShadow = true;
      scene.add(midMesh);
      clickableMeshes.push(midMesh);
    }

    // Lower Meadow / Imperial Lower / Harbor Boardwalk
    const lowerMesh = new THREE.Mesh(new THREE.BoxGeometry(layout.worldW, 0.8, 16.0), tierMats);
    lowerMesh.position.set(0, -0.4, 4.5);
    lowerMesh.receiveShadow = true;
    scene.add(lowerMesh);
    clickableMeshes.push(lowerMesh);

    // Stone Staircases connecting terraces
    const buildStairs = (zStart: number, yTop: number, yBot: number, steps: number) => {
      for (let s = 0; s < steps; s++) {
        const st = new THREE.Mesh(
          new THREE.BoxGeometry(4.6, 0.28, 0.45),
          new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.85 })
        );
        const frac = s / steps;
        st.position.set(0, yTop - frac * (yTop - yBot) - 0.14, zStart + s * 0.42);
        st.receiveShadow = true;
        scene.add(st);
        clickableMeshes.push(st);
      }
    };
    if (layout.archetype === 'forest') {
      buildStairs(-5.0, 2.2, 1.1, 5);
      buildStairs(3.5, 1.1, 0.0, 5);
    } else if (layout.archetype === 'imperial') {
      buildStairs(-5.0, 2.0, 0.0, 7);
    } else {
      buildStairs(-5.0, 1.4, 0.0, 5);
    }

    // Main Boulevard Roads
    const roadUpper = new THREE.Mesh(
      new THREE.PlaneGeometry(34, 2.8),
      new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.9 })
    );
    roadUpper.rotation.x = -Math.PI / 2;
    roadUpper.position.set(0, upperH + 0.02, -7.8);
    scene.add(roadUpper);

    const roadMid = new THREE.Mesh(
      new THREE.PlaneGeometry(34, 2.8),
      new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.9 })
    );
    roadMid.rotation.x = -Math.PI / 2;
    roadMid.position.set(0, layout.archetype === 'forest' ? 1.12 : 0.02, 1.4);
    scene.add(roadMid);

    // Riverside Fishing Pier + Sparkling River / Ocean Water
    const pier = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 0.3, 2.8),
      new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.85 })
    );
    pier.position.set(4.2, 0.06, layout.waterZ - 2.6);
    scene.add(pier);
    clickableMeshes.push(pier);

    const waterMat = new THREE.MeshStandardMaterial({
      color: layout.waterHex,
      emissive: '#0c3b46',
      roughness: 0.16,
      metalness: 0.55,
      transparent: true,
      opacity: 0.92,
    });
    const water = new THREE.Mesh(new THREE.PlaneGeometry(60, 14), waterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.set(0, -0.25, layout.waterZ + 4.0);
    scene.add(water);

    // Hand-Painted HD-2D RGBA Assets (ZERO geometric placeholders!)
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

    for (const hs of layout.hotspots) {
      const gy = layout.getGroundY(hs.x, hs.z);
      if (hs.buildingFile && hs.buildingScale) {
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: loadHd2dTex(hs.buildingFile), transparent: true }));
        sp.scale.set(hs.buildingScale, hs.buildingScale, 1);
        sp.position.set(hs.x, gy + hs.buildingScale * 0.46, hs.z - 0.5);
        scene.add(sp);
        addShadow(hs.x, gy, hs.z - 0.45, hs.buildingScale * 0.35);
      }
      const signSp = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: makeFloatingSignTexture(hs.icon, hs.label[locale]), transparent: true })
      );
      signSp.scale.set(2.8, 0.56, 1);
      signSp.position.set(hs.x, gy + (hs.buildingScale ? hs.buildingScale * 0.96 : 1.5), hs.z - 0.2);
      scene.add(signSp);

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.45, 0.62, 24),
        new THREE.MeshBasicMaterial({ color: hs.color, side: THREE.DoubleSide, transparent: true, opacity: 0.72 })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(hs.x, gy + 0.04, hs.z + 0.55);
      scene.add(ring);
    }

    // Trees, Wells, Lanterns (with warm point lights!), Bushes, NPCs
    const mapleTex = loadHd2dTex('prop_maple_tree.png');
    const oakTex = loadHd2dTex('prop_oak_tree.png');
    for (const [tx, tz, kind, sc] of layout.trees) {
      const gy = layout.getGroundY(tx, tz);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: kind === 'maple' ? mapleTex : oakTex, transparent: true }));
      sp.scale.set(sc, sc, 1);
      sp.position.set(tx, gy + sc * 0.46, tz);
      scene.add(sp);
      addShadow(tx, gy, tz, sc * 0.3);
    }

    const wellTex = loadHd2dTex('prop_well.png');
    for (const [wx, wz] of layout.wells) {
      const wy = layout.getGroundY(wx, wz);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: wellTex, transparent: true }));
      sp.scale.set(2.2, 2.2, 1);
      sp.position.set(wx, wy + 1.0, wz);
      scene.add(sp);
      addShadow(wx, wy, wz, 0.75);
    }

    const lanternTex = loadHd2dTex('prop_lantern_post.png');
    for (const [lx, lz] of layout.lanterns) {
      const ly = layout.getGroundY(lx, lz);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: lanternTex, transparent: true }));
      sp.scale.set(1.75, 2.05, 1);
      sp.position.set(lx, ly + 0.98, lz);
      scene.add(sp);
      addShadow(lx, ly, lz, 0.35);
      const pt = new THREE.PointLight('#ffbe55', 2.2, 10);
      pt.position.set(lx, ly + 1.9, lz);
      scene.add(pt);
    }

    const bushTex = loadHd2dTex('prop_flower_bush.png');
    for (const [bx, bz] of layout.bushes) {
      const by = layout.getGroundY(bx, bz);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: bushTex, transparent: true }));
      sp.scale.set(1.7, 1.7, 1);
      sp.position.set(bx, by + 0.75, bz);
      scene.add(sp);
      addShadow(bx, by, bz, 0.55);
    }

    const bubbleTex = makeSpeechBubbleTexture();
    for (const npc of layout.npcs) {
      const gy = layout.getGroundY(npc.x, npc.z);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: loadHd2dTex(npc.file), transparent: true }));
      sp.scale.set(1.55, 1.55, 1);
      sp.position.set(npc.x, gy + 0.75, npc.z);
      scene.add(sp);
      addShadow(npc.x, gy, npc.z, 0.44);
      const bub = new THREE.Sprite(new THREE.SpriteMaterial({ map: bubbleTex, transparent: true }));
      bub.scale.set(0.66, 0.44, 1);
      bub.position.set(npc.x, gy + 1.68, npc.z);
      scene.add(bub);
    }

    // Hidden Treasure / Sparkling Starlight Beacons (revealed brightly by [F] Starlight Search Radar!)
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

    const lootBeacons: Array<{ id: string; baseY: number; sprite: THREE.Sprite }> = [];
    for (const lt of layout.hiddenLoot) {
      const ly = layout.getGroundY(lt.x, lt.z);
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: sparkTex, transparent: true, opacity: 0.25, depthWrite: false })
      );
      sp.position.set(lt.x, ly + 0.72, lt.z);
      sp.scale.set(0.95, 0.95, 1);
      scene.add(sp);
      lootBeacons.push({ id: lt.id, baseY: ly + 0.72, sprite: sp });
    }

    // Expanding 3D Starlight Search Radar Ring!
    const radarRingMat = new THREE.MeshBasicMaterial({
      color: '#C084FC',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
    });
    const radarRing = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.0, 48), radarRingMat);
    radarRing.rotation.x = -Math.PI / 2;
    scene.add(radarRing);

    // REAL CHOSEN CYBER PANTHEON CHARACTER 8-DIR SPRITE (Gemini / Claude / ChatGPT / DeepSeek)!
    const heroTex = texLoader.load(`./assets/sprites/apostles/${save.apostle}_8dir.png`);
    heroTex.colorSpace = THREE.SRGBColorSpace;
    heroTex.magFilter = THREE.NearestFilter;
    heroTex.minFilter = THREE.NearestFilter;
    heroTex.repeat.set(0.25, 0.125);
    heroTex.offset.set(0, 0.875);
    const heroSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: heroTex, transparent: true }));
    heroSprite.scale.set(1.65, 1.65, 1);
    scene.add(heroSprite);

    const heroShadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.48, 20),
      new THREE.MeshBasicMaterial({ color: '#090717', transparent: true, opacity: 0.42 })
    );
    heroShadow.rotation.x = -Math.PI / 2;
    scene.add(heroShadow);

    // Drifting Autumn Leaves / Golden Stardust Particles
    const moteCount = 140;
    const motePos = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      motePos[i * 3] = (Math.random() - 0.5) * layout.worldW;
      motePos[i * 3 + 1] = 0.6 + Math.random() * 5.2;
      motePos[i * 3 + 2] = (Math.random() - 0.5) * layout.worldD;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    const motes = new THREE.Points(
      moteGeo,
      new THREE.PointsMaterial({ color: layout.particleHex, size: 0.16, transparent: true, opacity: 0.82 })
    );
    scene.add(motes);

    // Click-to-Walk Raycaster
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const onPointerDown = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      if (hits.length > 0) {
        targetPosRef.current = {
          x: Math.max(-layout.worldW / 2 + 2, Math.min(layout.worldW / 2 - 2, hits[0].point.x)),
          z: Math.max(-12.5, Math.min(layout.waterZ - 2.2, hits[0].point.z)),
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

    let raf = 0;
    let last = performance.now();
    let walkAnim = 0;
    let lastHudSync = 0;

    const animate = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      if (keysRef.current['q']) yawRef.current = Math.max(-0.55, yawRef.current - dt * 1.1);
      if (keysRef.current['r']) yawRef.current *= 0.9;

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

      const isDashing = dashRef.current || Boolean(keysRef.current['shift']);
      if (Math.hypot(vx, vz) > 0.05) {
        const len = Math.hypot(vx, vz);
        const speed = isDashing ? 9.2 : 5.4;
        const nx = Math.max(-layout.worldW / 2 + 2, Math.min(layout.worldW / 2 - 2, playerPosRef.current.x + (vx / len) * speed * dt));
        const nz = Math.max(-12.5, Math.min(layout.waterZ - 2.2, playerPosRef.current.z + (vz / len) * speed * dt));
        playerPosRef.current.x = nx;
        playerPosRef.current.z = nz;
        walkAnim += dt * (isDashing ? 13 : 8.5);
        const frameCol = Math.floor(walkAnim) % 4;
        const ang = Math.atan2(vz, vx);
        const dirRow = ((Math.round(ang / (Math.PI / 4)) + 6) % 8);
        heroTex.offset.set(frameCol * 0.25, 1 - (dirRow + 1) * 0.125);
      }

      const py = layout.getGroundY(playerPosRef.current.x, playerPosRef.current.z);
      heroSprite.position.set(playerPosRef.current.x, py + 0.82, playerPosRef.current.z);
      heroShadow.position.set(playerPosRef.current.x, py + 0.03, playerPosRef.current.z);

      // Animate [F] Starlight Search Radar Wave!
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

      // Animate Hidden Loot Starlight Sparkle Beacons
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

      waterMat.emissiveIntensity = 0.65 + Math.sin(now * 0.0022) * 0.2;
      motes.rotation.y = now * 0.00004;

      // Smooth Follow Camera over the 3x Larger Town
      const camDist = 12.2;
      const camX = playerPosRef.current.x + Math.sin(yawRef.current) * camDist;
      const camZ = playerPosRef.current.z + Math.cos(yawRef.current) * camDist;
      camera.position.lerp(new THREE.Vector3(camX, py + 7.6, camZ), Math.min(1, dt * 6));
      camera.lookAt(playerPosRef.current.x, py + 0.9, playerPosRef.current.z - 0.8);

      renderer.render(scene, camera);

      if (now - lastHudSync > 120) {
        lastHudSync = now;
        const p = playerPosRef.current;
        setMinimapPos({ x: p.x, z: p.z });
        setNearbyHotspot(layout.hotspots.find((h) => Math.hypot(h.x - p.x, h.z - p.z) <= h.radius) || null);
        setNearbyNpc(layout.npcs.find((n) => Math.hypot(n.x - p.x, n.z - p.z) <= 2.3) || null);
        setNearbyLoot(
          layout.hiddenLoot.find((l) => !collectedLootRef.current.has(l.id) && Math.hypot(l.x - p.x, l.z - p.z) <= 2.4) || null
        );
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
  }, [layout, save.apostle, save.currentMinute, locale]);

  return (
    <section className="hd2d-town-stage" data-testid="hd2d-town-screen">
      <div ref={mountRef} className="hd2d-canvas-host" />
      <div className="hd2d-tiltshift-top" aria-hidden="true" />
      <div className="hd2d-tiltshift-bottom" aria-hidden="true" />

      {/* Wandering Sword / Brown Dust 2 Top-Left Portrait & Quest Tracker */}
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
            {currentMainQuest ? currentMainQuest.title[locale] : '探索大型 2.5D 城鎮・星光雷達尋寶・衝刺 Rank S！'}
          </div>
          <div style={{ fontSize: '0.71rem', color: '#94A3B8', marginTop: '0.2rem' }}>
            WASD 行走 · [Shift] 衝刺 · [F] 星光探索 · [E] 互動
          </div>
        </div>
      </div>

      {/* Top-Right Quick Bar + Field Skills */}
      <div className="hd2d-quick-bar">
        <button type="button" className="btn-glass-xs" data-testid="hd2d-return-home-btn" onClick={onReturnHome}>
          <ArrowLeft size={13} /> 回自宅
        </button>
        <button
          type="button"
          className="btn-gold-xs"
          data-testid="field-skill-radar-btn"
          style={{ background: 'linear-gradient(135deg,#a855f7,#7c3aed)', color: '#fff' }}
          onClick={triggerSearchRadar}
        >
          <Radar size={13} /> [F] 星光探索
        </button>
        <button
          type="button"
          className={dashActive ? 'btn-gold-xs' : 'btn-glass-xs'}
          data-testid="field-skill-dash-btn"
          onClick={() => setDashActive((d) => !d)}
        >
          <Wind size={13} /> {dashActive ? '衝刺中 ON' : '衝刺奔跑'}
        </button>
        <button type="button" className="btn-gold-xs" data-testid="hd2d-quick-fishing-btn" onClick={() => onOpenJobMinigame('fishing')}>
          🎣 釣魚
        </button>
        <button type="button" className="btn-gold-xs" data-testid="hd2d-quick-blacksmith-btn" onClick={() => onOpenJobMinigame('blacksmith')}>
          🔨 打鐵
        </button>
        <button type="button" className="btn-gold-xs" data-testid="hd2d-quick-tavern-btn" onClick={() => onOpenJobMinigame('tavern')}>
          🍳 酒館
        </button>
        {layout.archetype === 'forest' && (
          <button type="button" className="btn-gold-xs" data-testid="hd2d-quick-gathering-btn" onClick={() => onOpenJobMinigame('gathering')}>
            🌿 採藥
          </button>
        )}
      </div>

      {/* Proximity [E] Interact Floating Prompt */}
      {(nearbyLoot || nearbyNpc || nearbyHotspot) && !activeVnNpc && (
        <div className="hd2d-interact-pill" data-testid="hd2d-interact-prompt">
          <button type="button" className="btn-gold-lg" onClick={handleInteractPrimary}>
            <MapPin size={16} />
            <span>
              {nearbyLoot
                ? `[E] ✨ 拾取：${nearbyLoot.label[locale]}`
                : nearbyNpc
                ? `[E] 💬 與 ${nearbyNpc.name[locale]} 對話`
                : `[E] ${nearbyHotspot!.icon} ${nearbyHotspot!.label[locale]}`}
            </span>
          </button>
        </div>
      )}

      {/* Brown Dust 2 / Visual Novel Half-Body Portrait Dialogue Box */}
      {activeVnNpc && (
        <div className="vn-overlay-stage" data-testid="vn-dialogue-overlay">
          <div className="vn-portraits-row">
            <img
              src={`./assets/standees/${save.apostle}.webp`}
              alt={t.apostleNames[save.apostle]}
              className="vn-half-standee"
            />
            <img
              src={`./assets/hd2d/${activeVnNpc.file}`}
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
                  下一句 ▶
                </button>
              ) : null}
              {activeVnNpc.actionKind && activeVnNpc.actionLabel && (
                <button
                  type="button"
                  className="btn-gold-xs"
                  onClick={() => {
                    const k = activeVnNpc.actionKind!;
                    setActiveVnNpc(null);
                    triggerHotspot(k);
                  }}
                >
                  ✨ {activeVnNpc.actionLabel[locale]}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Bottom-Left Touch D-Pad */}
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

      {/* Bottom-Right Circular Minimap (shows landmarks + Radar-revealed hidden treasures!) */}
      <div className="hd2d-minimap" data-testid="hd2d-minimap" title="Click a landmark to auto-walk">
        <div className="hd2d-minimap-water" />
        <div className="hd2d-minimap-terrace" />
        {layout.hotspots.map((hs) => {
          const mx = ((hs.x + layout.worldW / 2) / layout.worldW) * 100;
          const my = ((hs.z + layout.worldD / 2) / layout.worldD) * 100;
          return (
            <button
              key={hs.id}
              type="button"
              className="hd2d-minimap-dot"
              style={{ left: `${mx}%`, top: `${my}%`, background: hs.color }}
              title={hs.label[locale]}
              onClick={() => {
                targetPosRef.current = { x: hs.x, z: hs.z + 1.2 };
              }}
            />
          );
        })}
        {Date.now() < radarRevealedUntil &&
          layout.hiddenLoot
            .filter((l) => !collectedLootIds.includes(l.id))
            .map((lt) => (
              <div
                key={lt.id}
                className="hd2d-minimap-dot"
                style={{
                  left: `${((lt.x + layout.worldW / 2) / layout.worldW) * 100}%`,
                  top: `${((lt.z + layout.worldD / 2) / layout.worldD) * 100}%`,
                  background: '#FDE047',
                  boxShadow: '0 0 8px #FDE047',
                }}
              />
            ))}
        <div
          className="hd2d-minimap-player"
          style={{
            left: `${((minimapPos.x + layout.worldW / 2) / layout.worldW) * 100}%`,
            top: `${((minimapPos.z + layout.worldD / 2) / layout.worldD) * 100}%`,
          }}
        />
        <Compass size={12} className="hd2d-minimap-compass" />
      </div>

      {toast && <div className="stage-toast">{toast}</div>}
    </section>
  );
};
