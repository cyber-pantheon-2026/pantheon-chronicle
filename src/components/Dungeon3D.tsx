import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  Compass,
  Flame,
  Gem,
  Heart,
  LogOut,
  RotateCcw,
  RotateCw,
  Shield,
  Skull,
  Sparkles,
  Swords,
} from 'lucide-react';
import { DropId, DungeonRank, Locale, SaveState, TownDungeonInstance } from '../types';
import { Translations } from '../i18n';
import { DUNGEONS, MONSTER_DROPS, getEffectiveCombatStats } from '../data/gameData';

export interface DungeonResult {
  outcome: 'core_destroyed' | 'retreat' | 'defeat';
  victory: boolean;
  dungeonId: string;
  dungeonName: string;
  rank: DungeonRank;
  goldEarned: number;
  fameEarned: number;
  expEarned: number;
  potionsUsed: number;
  dropId?: DropId;
  dropQty?: number;
}

interface Dungeon3DProps {
  t: Translations;
  locale: Locale;
  save: SaveState;
  dungeonInstance: TownDungeonInstance;
  onExit: (result: DungeonResult) => void;
}

type RoomKind = 'start' | 'combat' | 'treasure' | 'trap_chest' | 'ambush' | 'boss';

interface RoomNode {
  key: string;
  gx: number;
  gy: number;
  kind: RoomKind;
  cleared: boolean;
  visited: boolean;
  chestOpened?: boolean;
  bossDefeated?: boolean;
}

type DoorDir = 'north' | 'south' | 'east' | 'west';

interface CanvasFloatDmg {
  worldPos: THREE.Vector3;
  text: string;
  color: string;
  isCrit: boolean;
  age: number;
  maxAge: number;
  vx: number;
  vy: number;
}

function createFourTierRenderer(): THREE.WebGLRenderer | null {
  try {
    return new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true });
  } catch {
    try {
      return new THREE.WebGLRenderer({ antialias: false, powerPreference: 'default', preserveDrawingBuffer: true });
    } catch {
      try {
        const canvas = document.createElement('canvas');
        const gl =
          canvas.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true }) ||
          canvas.getContext('webgl', { antialias: false, preserveDrawingBuffer: true });
        if (!gl) return null;
        return new THREE.WebGLRenderer({ canvas, context: gl as WebGLRenderingContext });
      } catch {
        return null;
      }
    }
  }
}

function createStoneFloorTexture(floorHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = floorHex;
  ctx.fillRect(0, 0, 512, 512);

  const rows = 8;
  const cols = 4;
  const rw = 512 / cols;
  const rh = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (rw * 0.5);
    for (let col = -1; col <= cols; col++) {
      const shade = 24 + ((r * 17 + col * 31) % 14);
      ctx.fillStyle = `rgba(${shade + 20}, ${shade + 12}, ${shade + 35}, 0.55)`;
      ctx.fillRect(col * rw + offset + 3, r * rh + 3, rw - 6, rh - 6);
    }
  }

  ctx.strokeStyle = 'rgba(231, 194, 120, 0.24)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(256, 256, 170, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

/**
 * Wave 3 Rank-Scaled Multi-Room Dungeon Generator:
 * - D/C: 5 rooms (Start, Combat, Trap/Treasure, Combat, Expanded Boss Hall)
 * - B: 7 rooms (adds Ambush + Extra Treasure/Trap Chest)
 * - A/S: 9 rooms (full 3x3 dungeon labyrinth with Trap Chests, Ambush Halls & Grand Boss Sanctum)
 */
function buildDungeonGrid(rank: DungeonRank): Record<string, RoomNode> {
  const nodes: RoomNode[] = [
    { key: '1,3', gx: 1, gy: 3, kind: 'start', cleared: true, visited: true },
    { key: '1,2', gx: 1, gy: 2, kind: 'combat', cleared: false, visited: false },
    { key: '0,2', gx: 0, gy: 2, kind: rank === 'D' ? 'treasure' : 'trap_chest', cleared: true, visited: false, chestOpened: false },
    { key: '2,2', gx: 2, gy: 2, kind: 'combat', cleared: false, visited: false },
  ];

  if (rank === 'D' || rank === 'C') {
    nodes.push({ key: '1,1', gx: 1, gy: 1, kind: 'boss', cleared: false, visited: false, bossDefeated: false });
  } else if (rank === 'B') {
    nodes.push(
      { key: '1,1', gx: 1, gy: 1, kind: 'ambush', cleared: false, visited: false },
      { key: '0,1', gx: 0, gy: 1, kind: 'treasure', cleared: true, visited: false, chestOpened: false },
      { key: '1,0', gx: 1, gy: 0, kind: 'boss', cleared: false, visited: false, bossDefeated: false }
    );
  } else {
    // A & S Rank: 9-room Grand Labyrinth!
    nodes.push(
      { key: '1,1', gx: 1, gy: 1, kind: 'ambush', cleared: false, visited: false },
      { key: '0,1', gx: 0, gy: 1, kind: 'trap_chest', cleared: true, visited: false, chestOpened: false },
      { key: '2,1', gx: 2, gy: 1, kind: 'treasure', cleared: true, visited: false, chestOpened: false },
      { key: '2,3', gx: 2, gy: 3, kind: 'trap_chest', cleared: true, visited: false, chestOpened: false },
      { key: '1,0', gx: 1, gy: 0, kind: 'boss', cleared: false, visited: false, bossDefeated: false }
    );
  }

  const map: Record<string, RoomNode> = {};
  nodes.forEach((n) => {
    map[n.key] = n;
  });
  return map;
}

export const Dungeon3D: React.FC<Dungeon3DProps> = ({ t, locale, save, dungeonInstance, onExit }) => {
  const rank = dungeonInstance.rank;
  const dungeonDef = DUNGEONS.find((d) => d.rank === rank) || DUNGEONS[0];
  const dropDef = MONSTER_DROPS.find((d) => d.id === dungeonDef.dropId) || MONSTER_DROPS[0];
  const { totalAtk, totalDef } = getEffectiveCombatStats(save);

  const mountRef = useRef<HTMLDivElement | null>(null);
  const dmgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const keysRef = useRef<Record<string, boolean>>({});
  const actionQueueRef = useRef<('attack' | 's1' | 's2' | 'potion')[]>([]);
  const roomCommandRef = useRef<{ nextKey: string; entryDir?: DoorDir } | null>(null);

  const [rooms, setRooms] = useState<Record<string, RoomNode>>(() => buildDungeonGrid(rank));
  const roomsRef = useRef(rooms);
  roomsRef.current = rooms;

  const [currentRoomKey, setCurrentRoomKey] = useState<string>('1,3');
  const currentRoomKeyRef = useRef('1,3');
  currentRoomKeyRef.current = currentRoomKey;

  const maxHp = 100 + save.stats.level * 18 + totalDef * 2;
  const [hud, setHud] = useState({
    hp: maxHp,
    maxHp,
    enemiesLeft: 0,
    potions: save.potions,
    potionsUsed: 0,
    s1Cd: 0,
    s2Cd: 0,
    lootGold: 0,
    lootDrops: 0,
    bossHpPct: 0,
    coreHpPct: 0,
    bannerText: '',
  });
  const hudRef = useRef(hud);
  hudRef.current = hud;

  const [outcome, setOutcome] = useState<DungeonResult | null>(null);
  const outcomeRef = useRef<DungeonResult | null>(null);

  const handleSafeRetreat = () => {
    if (outcomeRef.current) return;
    const res: DungeonResult = {
      outcome: 'retreat',
      victory: false,
      dungeonId: dungeonInstance.id,
      dungeonName: dungeonInstance.name[locale],
      rank,
      goldEarned: hudRef.current.lootGold,
      fameEarned: Math.floor(hudRef.current.lootDrops * 2),
      expEarned: Math.floor(hudRef.current.lootGold * 0.15),
      potionsUsed: hudRef.current.potionsUsed,
      dropId: hudRef.current.lootDrops > 0 ? dungeonDef.dropId : undefined,
      dropQty: hudRef.current.lootDrops,
    };
    outcomeRef.current = res;
    setOutcome(res);
  };

  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      keysRef.current[k] = true;
      if (k === ' ') {
        e.preventDefault();
        actionQueueRef.current.push('attack');
      } else if (k === '1' || k === 'j') actionQueueRef.current.push('s1');
      else if (k === '2' || k === 'k') actionQueueRef.current.push('s2');
      else if (k === 'r') actionQueueRef.current.push('potion');
    };
    const onUp = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = false;
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    const dmgCanvas = dmgCanvasRef.current;
    if (!container) return;

    const renderer = createFourTierRenderer();
    if (!renderer) return;

    let disposed = false;
    let width = Math.max(1, container.clientWidth);
    let height = Math.max(1, container.clientHeight);
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const syncDmgCanvas = () => {
      if (!dmgCanvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      dmgCanvas.width = Math.round(width * dpr);
      dmgCanvas.height = Math.round(height * dpr);
    };
    syncDmgCanvas();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0c0a14');
    scene.fog = new THREE.Fog('#0c0a14', 22, 48);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 120);
    let camYaw = 0; // Q / E smooth 360-degree camera orbit!

    scene.add(new THREE.AmbientLight(0xd8c8ff, 0.95));
    const dirLight = new THREE.DirectionalLight(0xffe7b8, 1.3);
    dirLight.position.set(8, 16, 10);
    scene.add(dirLight);
    const ptLight = new THREE.PointLight(dungeonDef.accentHex, 2.4, 30);
    ptLight.position.set(0, 6, 0);
    scene.add(ptLight);

    const texLoader = new THREE.TextureLoader();
    const floorTex = createStoneFloorTexture(dungeonDef.floorHex);
    const bossGateTex = texLoader.load('./assets/sprites/dungeon/boss_gate.png');
    bossGateTex.colorSpace = THREE.SRGBColorSpace;
    const trapChestTex = texLoader.load('./assets/sprites/dungeon/prop_trap_chest.png');
    trapChestTex.colorSpace = THREE.SRGBColorSpace;
    trapChestTex.wrapS = THREE.RepeatWrapping;
    trapChestTex.repeat.set(0.5, 1); // 2-frame 256x128 sprite (0=closed, 1=mimic_attack)
    const dungeonCoreTex = texLoader.load('./assets/sprites/dungeon/prop_dungeon_core.png');
    dungeonCoreTex.colorSpace = THREE.SRGBColorSpace;

    // Wave 3 Lineage-Style 8-Direction x 4-Frame Battle Hero Sprite (512x1024: cols=idle,move,attack,hit; rows=S,SW,W,NW,N,NE,E,SE)
    const playerTex = texLoader.load('./assets/sprites/dungeon/hero_knight_8dir.png');
    playerTex.colorSpace = THREE.SRGBColorSpace;
    playerTex.wrapS = THREE.RepeatWrapping;
    playerTex.wrapT = THREE.RepeatWrapping;
    playerTex.repeat.set(1 / 4, 1 / 8);
    playerTex.offset.set(0, 7 / 8);
    const playerMat = new THREE.SpriteMaterial({ map: playerTex, transparent: true });
    const playerSprite = new THREE.Sprite(playerMat);
    playerSprite.scale.set(2.5, 2.5, 1);
    playerSprite.position.set(0, 1.25, 3.2);
    scene.add(playerSprite);

    const ringGeo = new THREE.RingGeometry(0.85, 1.05, 32);
    const ringMat = new THREE.MeshBasicMaterial({ color: '#e7c278', side: THREE.DoubleSide });
    const playerRing = new THREE.Mesh(ringGeo, ringMat);
    playerRing.rotation.x = -Math.PI / 2;
    playerRing.position.set(0, 0.05, 3.2);
    scene.add(playerRing);

    // Wave 3 Game Artist 8-Direction x 4-Frame RPG Monster Sprite Sheets (512x1024 RGBA: 4 cols x 8 rows!)
    const sheetByRank: Record<DungeonRank, string> = {
      D: './assets/sprites/dungeon/monster_slime_8dir.png',
      C: './assets/sprites/dungeon/monster_wolf_8dir.png',
      B: './assets/sprites/dungeon/monster_golem_8dir.png',
      A: './assets/sprites/dungeon/monster_dragon_8dir.png',
      S: './assets/sprites/dungeon/monster_dragon_8dir.png',
    };
    const monSheetTex = texLoader.load(sheetByRank[rank]);
    monSheetTex.colorSpace = THREE.SRGBColorSpace;
    monSheetTex.wrapS = THREE.RepeatWrapping;
    monSheetTex.wrapT = THREE.RepeatWrapping;
    monSheetTex.repeat.set(1 / 4, 1 / 8);

    const bossSheetTex = texLoader.load(
      rank === 'D' || rank === 'C'
        ? './assets/sprites/dungeon/monster_golem_8dir.png'
        : './assets/sprites/dungeon/monster_dragon_8dir.png'
    );
    bossSheetTex.colorSpace = THREE.SRGBColorSpace;
    bossSheetTex.wrapS = THREE.RepeatWrapping;
    bossSheetTex.wrapT = THREE.RepeatWrapping;
    bossSheetTex.repeat.set(1 / 4, 1 / 8);

    const roomArchGroup = new THREE.Group();
    scene.add(roomArchGroup);

    interface PhysicalDoor {
      dir: DoorDir;
      nextKey: string;
      isBossGate: boolean;
      pos: THREE.Vector3;
      glowMat: THREE.MeshBasicMaterial;
    }
    const physicalDoors: PhysicalDoor[] = [];

    interface EnemyEnt {
      mesh: THREE.Object3D;
      spriteMat?: THREE.SpriteMaterial;
      isCore: boolean;
      isBoss: boolean;
      hp: number;
      maxHp: number;
      atk: number;
      speed: number;
      attackCd: number;
      hitFlash: number;
    }

    const enemies: EnemyEnt[] = [];
    const fxMeshes: { mesh: THREE.Mesh; ttl: number; maxTtl: number }[] = [];
    const canvasFloats: CanvasFloatDmg[] = [];
    let chestSprite: THREE.Sprite | null = null;
    let arenaHalf = 8.5;
    let doorTransitionCooldown = 0;
    let bannerTimer = 0;
    let bannerText = '';

    const setBanner = (txt: string, sec = 2.6) => {
      bannerText = txt;
      bannerTimer = sec;
    };

    const pushCanvasFloat = (worldPos: THREE.Vector3, text: string, color: string, isCrit = false) => {
      canvasFloats.push({
        worldPos: worldPos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.6, 1.4, 0)),
        text,
        color,
        isCrit,
        age: 0,
        maxAge: isCrit ? 0.95 : 0.78,
        vx: (Math.random() - 0.5) * 28,
        vy: isCrit ? -86 : -64,
      });
      if (canvasFloats.length > 40) canvasFloats.shift();
    };

    const spawnRingFx = (pos: THREE.Vector3, radius: number, color: string) => {
      const m = new THREE.Mesh(
        new THREE.RingGeometry(radius * 0.35, radius, 32),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
      );
      m.rotation.x = -Math.PI / 2;
      m.position.set(pos.x, 0.12, pos.z);
      scene.add(m);
      fxMeshes.push({ mesh: m, ttl: 0.34, maxTtl: 0.34 });
    };

    const clearRoomEntities = () => {
      enemies.forEach((e) => scene.remove(e.mesh));
      enemies.length = 0;
      if (chestSprite) {
        scene.remove(chestSprite);
        chestSprite = null;
      }
      while (roomArchGroup.children.length > 0) {
        const ch = roomArchGroup.children[0];
        roomArchGroup.remove(ch);
      }
      physicalDoors.length = 0;
    };

    const buildRoomArchitecture = (room: RoomNode) => {
      const isBossRoom = room.kind === 'boss';
      const size = isBossRoom ? 26 : 18;
      arenaHalf = size / 2 - 1.1;

      floorTex.repeat.set(isBossRoom ? 4.5 : 3, isBossRoom ? 4.5 : 3);
      const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(size, size),
        new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.88, metalness: 0.1 })
      );
      floor.rotation.x = -Math.PI / 2;
      roomArchGroup.add(floor);

      // 4 perimeter stone walls with rich Gothic top trim
      const wallMat = new THREE.MeshStandardMaterial({ color: '#1f1930', roughness: 0.9 });
      const trimMat = new THREE.MeshStandardMaterial({ color: isBossRoom ? '#991b1b' : '#4c3a6e', roughness: 0.65 });
      const half = size / 2;
      const wallH = 3.2;
      const wallSpecs: Array<[number, number, number, number]> = [
        [0, -half, size, 0.7], // north
        [0, half, size, 0.7],  // south
        [-half, 0, 0.7, size], // west
        [half, 0, 0.7, size],  // east
      ];
      for (const [wx, wz, ww, wd] of wallSpecs) {
        const wm = new THREE.Mesh(new THREE.BoxGeometry(ww, wallH, wd), wallMat);
        wm.position.set(wx, wallH / 2, wz);
        roomArchGroup.add(wm);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(ww + 0.1, 0.22, wd + 0.1), trimMat);
        cap.position.set(wx, wallH + 0.11, wz);
        roomArchGroup.add(cap);
      }

      // Corner torch pillars
      const pillarGeo = new THREE.CylinderGeometry(0.48, 0.58, 4.4, 10);
      const pillarMat = new THREE.MeshStandardMaterial({ color: '#2b2340', roughness: 0.82 });
      const pOff = half - 1.3;
      [
        [-pOff, -pOff],
        [pOff, -pOff],
        [-pOff, pOff],
        [pOff, pOff],
      ].forEach(([px, pz]) => {
        const p = new THREE.Mesh(pillarGeo, pillarMat);
        p.position.set(px, 2.2, pz);
        roomArchGroup.add(p);
      });

      // Physical 3D Doors for every connected adjacent room (Boss Gate uses boss_gate.png!)
      const dirSpecs: Array<[DoorDir, number, number, THREE.Vector3, number]> = [
        ['north', 0, -1, new THREE.Vector3(0, 0, -half + 0.65), 0],
        ['south', 0, 1, new THREE.Vector3(0, 0, half - 0.65), Math.PI],
        ['west', -1, 0, new THREE.Vector3(-half + 0.65, 0, 0), Math.PI / 2],
        ['east', 1, 0, new THREE.Vector3(half - 0.65, 0, 0), -Math.PI / 2],
      ];
      for (const [dir, dx, dy, dPos, rotY] of dirSpecs) {
        const nk = `${room.gx + dx},${room.gy + dy}`;
        const target = roomsRef.current[nk];
        if (!target) continue;
        const isBossGate = target.kind === 'boss';

        const frameMat = new THREE.MeshStandardMaterial({
          color: isBossGate ? '#b91c1c' : '#d4af37',
          roughness: 0.5,
          metalness: 0.35,
        });
        const glowMat = new THREE.MeshBasicMaterial({
          color: isBossGate ? '#f43f5e' : '#fbbf24',
          transparent: true,
          opacity: 0.85,
          side: THREE.DoubleSide,
        });

        const doorGroup = new THREE.Group();
        doorGroup.position.copy(dPos);
        doorGroup.rotation.y = rotY;

        if (isBossGate) {
          const gateSp = new THREE.Sprite(new THREE.SpriteMaterial({ map: bossGateTex, transparent: true }));
          gateSp.scale.set(4.6, 4.4, 1);
          gateSp.position.set(0, 2.2, 0.25);
          doorGroup.add(gateSp);
        } else {
          const leftPost = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.3, 0.55), frameMat);
          leftPost.position.set(-1.35, 1.65, 0);
          const rightPost = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.3, 0.55), frameMat);
          rightPost.position.set(1.35, 1.65, 0);
          const lintel = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.45, 0.6), frameMat);
          lintel.position.set(0, 3.35, 0);
          doorGroup.add(leftPost, rightPost, lintel);
        }

        const portalPlane = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.8), glowMat);
        portalPlane.position.set(0, 1.45, 0.08);
        doorGroup.add(portalPlane);

        const floorRune = new THREE.Mesh(new THREE.RingGeometry(0.75, 1.25, 24), glowMat);
        floorRune.rotation.x = -Math.PI / 2;
        floorRune.position.set(0, 0.06, 1.1);
        doorGroup.add(floorRune);

        roomArchGroup.add(doorGroup);
        physicalDoors.push({ dir, nextKey: nk, isBossGate, pos: dPos.clone(), glowMat });
      }
    };

    const spawnMonsters = (count: number, radius: number, isAmbush = false) => {
      for (let i = 0; i < count; i++) {
        const smat = new THREE.SpriteMaterial({ map: monSheetTex, transparent: true });
        const sp = new THREE.Sprite(smat);
        sp.scale.set(isAmbush ? 1.95 : 2.15, isAmbush ? 1.95 : 2.15, 1);
        const angle = (i / Math.max(1, count)) * Math.PI * 2 + Math.random() * 0.35;
        const r = radius * (0.72 + Math.random() * 0.35);
        sp.position.set(Math.cos(angle) * r, 1.1, Math.sin(angle) * r);
        scene.add(sp);
        const hpScale = isAmbush ? 0.58 : 1.0;
        const hp = Math.round((56 + save.stats.level * 10) * dungeonDef.enemyHpMult * hpScale);
        enemies.push({
          mesh: sp,
          spriteMat: smat,
          isCore: false,
          isBoss: false,
          hp,
          maxHp: hp,
          atk: Math.round((8 + save.stats.level * 1.8) * dungeonDef.enemyAtkMult),
          speed: 2.25 + (i % 3) * 0.35,
          attackCd: 0.8 + Math.random() * 0.5,
          hitFlash: 0,
        });
      }
    };

    const spawnDungeonCore = () => {
      const coreMat = new THREE.SpriteMaterial({ map: dungeonCoreTex, transparent: true });
      const coreSprite = new THREE.Sprite(coreMat);
      coreSprite.scale.set(3.8, 3.8, 1);
      coreSprite.position.set(0, 2.0, -2.5);
      scene.add(coreSprite);
      spawnRingFx(coreSprite.position, 5.2, '#38bdf8');
      const coreMaxHp = Math.round((130 + save.stats.level * 18) * dungeonDef.enemyHpMult);
      enemies.push({
        mesh: coreSprite,
        spriteMat: coreMat,
        isCore: true,
        isBoss: false,
        hp: coreMaxHp,
        maxHp: coreMaxHp,
        atk: 0,
        speed: 0,
        attackCd: 99,
        hitFlash: 0,
      });
      setBanner(
        locale === 'en'
          ? '✨ Guardian Defeated! Shatter the Dungeon Core!'
          : locale === 'ja'
          ? '✨ 守護者撃破！ダンジョンコアが出現！'
          : '✨ 守護者 BOSS 已擊倒！地下城核心顯現，擊碎它通關！',
        3.5
      );
    };

    const spawnForRoom = (room: RoomNode, entryDir?: DoorDir) => {
      clearRoomEntities();
      buildRoomArchitecture(room);

      // Place player just inside the doorway they walked through
      const spawnDist = arenaHalf - 1.7;
      if (entryDir === 'north') playerSprite.position.set(0, 1.35, spawnDist);
      else if (entryDir === 'south') playerSprite.position.set(0, 1.35, -spawnDist);
      else if (entryDir === 'west') playerSprite.position.set(spawnDist, 1.35, 0);
      else if (entryDir === 'east') playerSprite.position.set(-spawnDist, 1.35, 0);
      else playerSprite.position.set(0, 1.35, 3.2);

      if (room.kind === 'treasure' || room.kind === 'trap_chest') {
        if (!room.chestOpened) {
          const cMat = new THREE.SpriteMaterial({ map: trapChestTex, transparent: true });
          chestSprite = new THREE.Sprite(cMat);
          chestSprite.scale.set(2.4, 2.4, 1);
          chestSprite.position.set(0, 1.2, 0);
          scene.add(chestSprite);
          setBanner(
            locale === 'en'
              ? '📦 Approach the chest to open it...'
              : locale === 'ja'
              ? '📦 宝箱に近づいて開けよう…'
              : '📦 走近房間中央的寶箱開啟…',
            2.4
          );
        }
        return;
      }

      if (room.cleared || room.kind === 'start') {
        return;
      }

      if (room.kind === 'boss') {
        if (!room.bossDefeated) {
          // Spawn Giant Dungeon Guardian BOSS (Golem / Earth Dragon 8-dir sprite!) first
          const bossMat = new THREE.SpriteMaterial({ map: bossSheetTex, transparent: true });
          const bossSp = new THREE.Sprite(bossMat);
          bossSp.scale.set(4.5, 4.5, 1);
          bossSp.position.set(0, 2.3, -4.5);
          scene.add(bossSp);
          const bossMaxHp = Math.round((240 + save.stats.level * 36) * dungeonDef.enemyHpMult);
          enemies.push({
            mesh: bossSp,
            spriteMat: bossMat,
            isCore: false,
            isBoss: true,
            hp: bossMaxHp,
            maxHp: bossMaxHp,
            atk: Math.round((15 + save.stats.level * 2.8) * dungeonDef.enemyAtkMult),
            speed: 2.55,
            attackCd: 1.25,
            hitFlash: 0,
          });
          // 2 Elite Boss Escorts
          spawnMonsters(2, 5.5, false);
          setBanner(
            locale === 'en'
              ? '💀 BOSS CHAMBER! Defeat the Guardian to reveal the Dungeon Core!'
              : locale === 'ja'
              ? '💀 魔王の間！守護者ボスを倒してコアを出現させよ！'
              : '💀 魔王殿堂！先擊敗地下城守護者 BOSS 才會顯現核心！',
            3.5
          );
        } else {
          spawnDungeonCore();
        }
      } else if (room.kind === 'ambush') {
        spawnMonsters(rank === 'S' ? 8 : 6, 5.8, true);
        setBanner(
          locale === 'en' ? '⚔️ Monster Ambush Hall!' : locale === 'ja' ? '⚔️ 魔物伏撃ルーム！' : '⚔️ 魔物伏擊室！清光所有敵人解封大門！',
          2.6
        );
      } else {
        spawnMonsters(rank === 'D' ? 3 : 4, 4.6, false);
      }
    };

    // Initialize starting room immediately
    spawnForRoom(roomsRef.current[currentRoomKeyRef.current]);

    let hp = maxHp;
    let potions = save.potions;
    let potionsUsed = 0;
    let lootGold = 0;
    let lootDrops = 0;
    let s1Cd = 0;
    let s2Cd = 0;
    let atkCd = 0;
    let lungeTimer = 0;
    let animClock = 0;
    let lastTime = performance.now();
    let rafId = 0;

    const dealAoeDamage = (dmg: number, range: number, color: string, critChance = 0.22) => {
      spawnRingFx(playerSprite.position, range, color);
      lungeTimer = 0.16;
      let bossJustFell = false;
      for (let i = enemies.length - 1; i >= 0; i--) {
        const en = enemies[i];
        const hitPad = en.isBoss ? 1.8 : en.isCore ? 1.4 : 0.7;
        if (en.mesh.position.distanceTo(playerSprite.position) <= range + hitPad) {
          const isCrit = Math.random() < critChance;
          const finalDmg = isCrit ? Math.round(dmg * 1.65) : dmg;
          en.hp -= finalDmg;
          en.hitFlash = 0.16;
          pushCanvasFloat(en.mesh.position, isCrit ? `CRIT -${finalDmg}!` : `-${finalDmg}`, isCrit ? '#facc15' : color, isCrit);
          if (en.hp <= 0) {
            scene.remove(en.mesh);
            enemies.splice(i, 1);
            const gGain = en.isCore
              ? dungeonDef.goldReward
              : en.isBoss
              ? Math.round(dungeonDef.goldReward * 0.65)
              : Math.round(dungeonDef.goldReward * 0.18);
            lootGold += gGain;
            lootDrops += en.isCore ? dungeonDef.dropQty : 1;
            pushCanvasFloat(en.mesh.position, `+${gGain}G`, '#fde68a', false);

            if (en.isBoss) {
              bossJustFell = true;
            } else if (en.isCore && !outcomeRef.current) {
              const res: DungeonResult = {
                outcome: 'core_destroyed',
                victory: true,
                dungeonId: dungeonInstance.id,
                dungeonName: dungeonInstance.name[locale],
                rank,
                goldEarned: lootGold,
                fameEarned: dungeonDef.fameReward,
                expEarned: dungeonDef.expReward,
                potionsUsed,
                dropId: dungeonDef.dropId,
                dropQty: lootDrops,
              };
              outcomeRef.current = res;
              setOutcome(res);
            }
          }
        }
      }

      const curKey = currentRoomKeyRef.current;
      const curRoom = roomsRef.current[curKey];

      if (bossJustFell && curRoom && curRoom.kind === 'boss') {
        setRooms((prev) => ({
          ...prev,
          [curKey]: { ...prev[curKey], bossDefeated: true },
        }));
        spawnDungeonCore();
      } else if (enemies.length === 0 && curRoom && !curRoom.cleared && curRoom.kind !== 'boss') {
        if (curRoom.kind === 'trap_chest') {
          const bonus = Math.round(dungeonDef.goldReward * 0.9);
          lootGold += bonus;
          lootDrops += 2;
          pushCanvasFloat(playerSprite.position, `🏆 +${bonus}G`, '#fde68a', true);
          setBanner(
            locale === 'en' ? '🏆 Trap Ambush Cleared! Double Treasure!' : '🏆 陷阱圍攻突破！獲得雙倍寶箱大獎！',
            2.5
          );
        }
        setRooms((prev) => ({
          ...prev,
          [curKey]: { ...prev[curKey], cleared: true },
        }));
      }
    };

    const tick = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      animClock += dt;
      doorTransitionCooldown = Math.max(0, doorTransitionCooldown - dt);
      if (bannerTimer > 0) {
        bannerTimer -= dt;
        if (bannerTimer <= 0) bannerText = '';
      }

      if (roomCommandRef.current) {
        const cmd = roomCommandRef.current;
        roomCommandRef.current = null;
        const targetRoom = roomsRef.current[cmd.nextKey];
        if (targetRoom) spawnForRoom(targetRoom, cmd.entryDir);
      }

      if (!outcomeRef.current) {
        s1Cd = Math.max(0, s1Cd - dt);
        s2Cd = Math.max(0, s2Cd - dt);
        atkCd = Math.max(0, atkCd - dt);
        lungeTimer = Math.max(0, lungeTimer - dt);

        // Smooth Q / E 360-degree camera orbit!
        if (keysRef.current['q']) camYaw -= 2.1 * dt;
        if (keysRef.current['e']) camYaw += 2.1 * dt;

        // Camera-relative Lineage-style smooth WASD movement
        let ix = 0;
        let iz = 0;
        if (keysRef.current['w'] || keysRef.current['arrowup']) iz -= 1;
        if (keysRef.current['s'] || keysRef.current['arrowdown']) iz += 1;
        if (keysRef.current['a'] || keysRef.current['arrowleft']) ix -= 1;
        if (keysRef.current['d'] || keysRef.current['arrowright']) ix += 1;
        const moving = ix !== 0 || iz !== 0;
        if (moving) {
          const len = Math.hypot(ix, iz);
          const nx = ix / len;
          const nz = iz / len;
          const cosY = Math.cos(camYaw);
          const sinY = Math.sin(camYaw);
          const wx = nx * cosY + nz * sinY;
          const wz = -nx * sinY + nz * cosY;
          const spd = 7.4; // crisp Lineage-style movement speed!
          playerSprite.position.x = Math.max(-arenaHalf, Math.min(arenaHalf, playerSprite.position.x + wx * spd * dt));
          playerSprite.position.z = Math.max(-arenaHalf, Math.min(arenaHalf, playerSprite.position.z + wz * spd * dt));
        }
        const hopY = moving ? Math.abs(Math.sin(animClock * 14)) * 0.22 : Math.sin(animClock * 3.2) * 0.05;
        const lungeBoost = lungeTimer > 0 ? 1.14 : 1.0;
        playerSprite.position.y = 1.25 + hopY;
        playerSprite.scale.set(2.5 * lungeBoost, 2.5 * lungeBoost, 1);
        // Select exact 8-direction row (S=0..SE=7 in top-down sheet -> UV row = 7 - dirIdx) & action col (0=idle,1=move,2=attack)
        let dirRow = 0; // S
        if (ix === 0 && iz > 0) dirRow = 0;       // S
        else if (ix < 0 && iz > 0) dirRow = 1;    // SW
        else if (ix < 0 && iz === 0) dirRow = 2;  // W
        else if (ix < 0 && iz < 0) dirRow = 3;    // NW
        else if (ix === 0 && iz < 0) dirRow = 4;  // N
        else if (ix > 0 && iz < 0) dirRow = 5;    // NE
        else if (ix > 0 && iz === 0) dirRow = 6;  // E
        else if (ix > 0 && iz > 0) dirRow = 7;    // SE
        const pCol = lungeTimer > 0 ? 2 : moving ? (Math.floor(animClock * 7) % 2) : 0;
        playerTex.offset.set(pCol / 4, (7 - dirRow) / 8);
        playerRing.position.set(playerSprite.position.x, 0.05, playerSprite.position.z);

        // Chest / Trap Chest Proximity Trigger!
        const curKey = currentRoomKeyRef.current;
        const curRoom = roomsRef.current[curKey];
        if (chestSprite && curRoom && !curRoom.chestOpened) {
          if (playerSprite.position.distanceTo(chestSprite.position) < 2.2) {
            scene.remove(chestSprite);
            chestSprite = null;
            if (curRoom.kind === 'trap_chest') {
              // TRAP CHEST! Slam doors shut & spawn 10-16 surrounding monsters!
              const ambushCount = rank === 'S' ? 16 : rank === 'A' ? 14 : rank === 'B' ? 12 : 10;
              spawnMonsters(ambushCount, 6.2, true);
              spawnRingFx(new THREE.Vector3(0, 0.1, 0), 7.0, '#ef4444');
              setRooms((prev) => ({
                ...prev,
                [curKey]: { ...prev[curKey], chestOpened: true, cleared: false },
              }));
              setBanner(
                locale === 'en'
                  ? `⚠️ TRAP CHEST! Doors Sealed — ${ambushCount} Monsters Ambush!`
                  : locale === 'ja'
                  ? `⚠️ 罠宝箱！扉が封鎖され ${ambushCount} 体の魔物が襲来！`
                  : `⚠️ 陷阱寶箱！大門瞬間封鎖，周遭湧出 ${ambushCount} 隻魔物圍攻！`,
                3.5
              );
            } else {
              const bonus = Math.round(dungeonDef.goldReward * 0.55);
              lootGold += bonus;
              lootDrops += 2;
              pushCanvasFloat(playerSprite.position, `💰 +${bonus}G`, '#fde68a', true);
              setRooms((prev) => ({
                ...prev,
                [curKey]: { ...prev[curKey], chestOpened: true, cleared: true },
              }));
              setBanner(
                locale === 'en' ? `✨ Treasure Chest Opened! +${bonus} G` : `✨ 開啟寶箱！獲得 +${bonus} G 與素材！`,
                2.5
              );
            }
          }
        }

        // Physical Doorway Walk-Through Detection (ONLY when room is cleared!)
        const isRoomOpen = Boolean(curRoom?.cleared) && enemies.length === 0;
        for (const door of physicalDoors) {
          door.glowMat.color.setHex(isRoomOpen ? (door.isBossGate ? 0xf43f5e : 0xfbbf24) : 0x475569);
          door.glowMat.opacity = isRoomOpen ? 0.65 + Math.sin(animClock * 5) * 0.2 : 0.22;
          if (isRoomOpen && doorTransitionCooldown <= 0) {
            if (playerSprite.position.distanceTo(door.pos) < 2.05) {
              doorTransitionCooldown = 0.55;
              const nextKey = door.nextKey;
              roomCommandRef.current = { nextKey, entryDir: door.dir };
              setCurrentRoomKey(nextKey);
              setRooms((prev) => ({
                ...prev,
                [nextKey]: { ...prev[nextKey], visited: true },
              }));
              break;
            }
          }
        }

        // Process queued combat actions
        const partyAtk = save.party.reduce((s, p) => s + Math.round(p.atk * 0.45), 0);
        const baseAtk = totalAtk + partyAtk;
        while (actionQueueRef.current.length > 0) {
          const act = actionQueueRef.current.shift()!;
          if (act === 'attack' && atkCd <= 0) {
            atkCd = 0.24;
            dealAoeDamage(Math.round(baseAtk * 1.15), 3.6, '#fde68a', 0.22);
          } else if (act === 's1' && s1Cd <= 0) {
            s1Cd = 3.0;
            dealAoeDamage(Math.round(baseAtk * 1.95), 5.2, '#60a5fa', 0.35);
          } else if (act === 's2' && s2Cd <= 0) {
            s2Cd = 6.0;
            dealAoeDamage(Math.round(baseAtk * 2.8), 6.8, '#f472b6', 0.45);
          } else if (act === 'potion' && potions > 0 && hp < maxHp) {
            potions -= 1;
            potionsUsed += 1;
            const heal = Math.round(maxHp * 0.45);
            hp = Math.min(maxHp, hp + heal);
            pushCanvasFloat(playerSprite.position, `+${heal} HP`, '#34d399', true);
          }
        }

        // Animate 8-Direction x 4-Frame RPG Monster Sheets (col 0=idle, 1=move, 2=attack, 3=hit; row 7=S facing camera)
        const monFrameIdx = Math.floor(animClock / 0.22) % 3;
        monSheetTex.offset.set(monFrameIdx / 4, 7 / 8);
        bossSheetTex.offset.set(monFrameIdx / 4, 7 / 8);
        let bossHpPct = 0;
        let coreHpPct = 0;
        for (const en of enemies) {
          if (en.hitFlash > 0) en.hitFlash -= dt;
          if (en.isCore) {
            coreHpPct = Math.max(0, Math.round((en.hp / en.maxHp) * 100));
            en.mesh.position.y = 2.0 + Math.sin(animClock * 2.8) * 0.22;
            if (en.spriteMat) en.spriteMat.color.setHex(en.hitFlash > 0 ? 0xff99aa : 0xffffff);
            continue;
          }
          if (en.isBoss) {
            bossHpPct = Math.max(0, Math.round((en.hp / en.maxHp) * 100));
          }
          if (en.spriteMat) {
            en.spriteMat.color.setHex(en.hitFlash > 0 ? 0xff7777 : en.isBoss ? 0xffd1dc : 0xffffff);
          }
          const dx = playerSprite.position.x - en.mesh.position.x;
          const dz = playerSprite.position.z - en.mesh.position.z;
          const dist = Math.hypot(dx, dz);
          const stopRange = en.isBoss ? 2.2 : 1.35;
          if (dist > stopRange) {
            en.mesh.position.x += (dx / dist) * en.speed * dt;
            en.mesh.position.z += (dz / dist) * en.speed * dt;
            en.mesh.position.y = (en.isBoss ? 2.3 : 1.1) + Math.abs(Math.sin(animClock * 8)) * 0.22;
          } else {
            en.attackCd -= dt;
            if (en.attackCd <= 0) {
              en.attackCd = en.isBoss ? 1.35 : 1.15;
              if (en.isBoss) spawnRingFx(en.mesh.position, 3.6, '#f43f5e');
              const dmg = Math.max(2, en.atk - Math.floor(totalDef * 0.38));
              hp = Math.max(0, hp - dmg);
              pushCanvasFloat(playerSprite.position, `-${dmg}`, '#f87171', en.isBoss);
              if (hp <= 0) {
                const res: DungeonResult = {
                  outcome: 'defeat',
                  victory: false,
                  dungeonId: dungeonInstance.id,
                  dungeonName: dungeonInstance.name[locale],
                  rank,
                  goldEarned: 0,
                  fameEarned: 0,
                  expEarned: 0,
                  potionsUsed,
                };
                outcomeRef.current = res;
                setOutcome(res);
              }
            }
          }
        }

        // Update FX rings
        for (let i = fxMeshes.length - 1; i >= 0; i--) {
          const fx = fxMeshes[i];
          fx.ttl -= dt;
          const prog = 1 - fx.ttl / fx.maxTtl;
          fx.mesh.scale.setScalar(1 + prog * 0.48);
          (fx.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.85 * (1 - prog));
          if (fx.ttl <= 0) {
            scene.remove(fx.mesh);
            fx.mesh.geometry.dispose();
            (fx.mesh.material as THREE.Material).dispose();
            fxMeshes.splice(i, 1);
          }
        }

        // Update Orbit Camera around player (Lineage-style smooth follow + Q/E rotation!)
        const camDist = arenaHalf > 10 ? 15.5 : 12.8;
        const camH = arenaHalf > 10 ? 14.5 : 12.2;
        const targetCamX = playerSprite.position.x * 0.45 + Math.sin(camYaw) * camDist;
        const targetCamZ = playerSprite.position.z * 0.45 + Math.cos(camYaw) * camDist;
        camera.position.x += (targetCamX - camera.position.x) * Math.min(1, dt * 8);
        camera.position.y += (camH - camera.position.y) * Math.min(1, dt * 8);
        camera.position.z += (targetCamZ - camera.position.z) * Math.min(1, dt * 8);
        camera.lookAt(playerSprite.position.x * 0.45, 0.4, playerSprite.position.z * 0.45);

        setHud({
          hp,
          maxHp,
          enemiesLeft: enemies.length,
          potions,
          potionsUsed,
          s1Cd: Number(s1Cd.toFixed(1)),
          s2Cd: Number(s2Cd.toFixed(1)),
          lootGold,
          lootDrops,
          bossHpPct,
          coreHpPct,
          bannerText,
        });
      }

      renderer.render(scene, camera);

      // 60 FPS Crisp 2D Canvas Floating Damage Numbers Overlay!
      if (dmgCanvas) {
        const dctx = dmgCanvas.getContext('2d');
        if (dctx) {
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          dctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          dctx.clearRect(0, 0, width, height);
          for (let i = canvasFloats.length - 1; i >= 0; i--) {
            const f = canvasFloats[i];
            f.age += dt;
            if (f.age >= f.maxAge) {
              canvasFloats.splice(i, 1);
              continue;
            }
            const tNorm = f.age / f.maxAge;
            const proj = f.worldPos.clone().project(camera);
            const sx = ((proj.x + 1) / 2) * width + f.vx * f.age;
            const sy = ((-proj.y + 1) / 2) * height + f.vy * f.age;
            const popScale = tNorm < 0.16 ? 0.65 + (tNorm / 0.16) * 0.55 : 1.2 - tNorm * 0.25;
            const alpha = tNorm > 0.65 ? Math.max(0, 1 - (tNorm - 0.65) / 0.35) : 1;

            dctx.save();
            dctx.globalAlpha = alpha;
            dctx.translate(sx, sy);
            dctx.scale(popScale, popScale);
            dctx.font = `900 ${f.isCrit ? 24 : 18}px "Cinzel", system-ui, sans-serif`;
            dctx.textAlign = 'center';
            dctx.textBaseline = 'middle';
            dctx.lineWidth = f.isCrit ? 5 : 4;
            dctx.strokeStyle = 'rgba(10, 6, 20, 0.92)';
            dctx.strokeText(f.text, 0, 0);
            dctx.fillStyle = f.color;
            dctx.fillText(f.text, 0, 0);
            dctx.restore();
          }
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    const onResize = () => {
      if (!container) return;
      width = Math.max(1, container.clientWidth);
      height = Math.max(1, container.clientHeight);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
      syncDmgCanvas();
    };
    window.addEventListener('resize', onResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      floorTex.dispose();
      bossGateTex.dispose();
      trapChestTex.dispose();
      dungeonCoreTex.dispose();
      playerTex.dispose();
      monSheetTex.dispose();
      bossSheetTex.dispose();
      renderer.dispose();
    };
  }, [dungeonDef, dungeonInstance.id, dungeonInstance.name, locale, maxHp, rank, save.apostle, save.party, save.potions, save.stats.level, totalAtk, totalDef]);

  const totalRooms = Object.keys(rooms).length;
  const clearedCount = Object.values(rooms).filter((r) => r.cleared).length;

  return (
    <section className="dungeon-stage" data-testid="dungeon-screen">
      <div
        ref={mountRef}
        className="dungeon-canvas-mount"
        onClick={() => actionQueueRef.current.push('attack')}
      />
      {/* Dedicated 60 FPS Canvas Floating Damage Numbers Overlay */}
      <canvas
        ref={dmgCanvasRef}
        data-testid="dungeon-dmg-canvas"
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
          zIndex: 14,
        }}
      />

      {/* Top-Left Multi-Room Minimap */}
      <div className="dungeon-minimap-card" data-testid="dungeon-minimap">
        <div className="minimap-head">
          <Compass size={13} color="#e7c278" />
          <span>
            [{rank}] {dungeonInstance.name[locale]}
          </span>
        </div>
        <div className="minimap-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
          {[0, 1, 2, 3].map((gy) =>
            [0, 1, 2].map((gx) => {
              const k = `${gx},${gy}`;
              const node = rooms[k];
              if (!node) return <div key={k} className="minimap-cell is-void" />;
              const isHere = k === currentRoomKey;
              return (
                <div
                  key={k}
                  className={`minimap-cell${isHere ? ' is-current' : ''}${node.cleared ? ' is-cleared' : ''}${
                    node.kind === 'boss' ? ' is-core' : ''
                  }${node.kind === 'treasure' || node.kind === 'trap_chest' ? ' is-treasure' : ''}`}
                  title={node.kind}
                >
                  {node.kind === 'boss'
                    ? '💀'
                    : node.kind === 'treasure' || node.kind === 'trap_chest'
                    ? '★'
                    : isHere
                    ? '●'
                    : ''}
                </div>
              );
            })
          )}
        </div>
        <div className="minimap-sub">
          {locale === 'en'
            ? `Rooms ${clearedCount}/${totalRooms} · Walk into Doors · Q/E Rotate Cam`
            : locale === 'ja'
            ? `部屋 ${clearedCount}/${totalRooms}・扉へ歩いて移動・Q/Eカメラ回転`
            : `已攻略 ${clearedCount}/${totalRooms} 房 · 走進實體門扉切換 · Q/E 旋轉視角`}
        </div>
      </div>

      {/* Top-Center HP Bar + Boss HP Bar / Dungeon Core HP Bar + Event Banner */}
      <div className="dungeon-hp-bar-wrap">
        <div className="dungeon-hp-box">
          <Heart size={15} color="#fb7185" />
          <div className="hp-track">
            <div className="hp-fill" style={{ width: `${Math.max(0, (hud.hp / hud.maxHp) * 100)}%` }} />
          </div>
          <span className="mono">
            {hud.hp}/{hud.maxHp}
          </span>
        </div>
        {hud.bossHpPct > 0 && (
          <div className="core-hp-pill" style={{ borderColor: '#ef4444', background: 'rgba(127, 29, 29, 0.78)' }}>
            <Skull size={14} color="#fca5a5" />
            <span>
              {locale === 'en' ? 'Guardian BOSS' : locale === 'ja' ? '守護者ボス' : '地下城守護者 BOSS'}: {hud.bossHpPct}%
            </span>
          </div>
        )}
        {hud.coreHpPct > 0 && (
          <div className="core-hp-pill">
            <Gem size={13} color="#38bdf8" />
            <span>
              {locale === 'en' ? 'Dungeon Core' : locale === 'ja' ? 'ダンジョンコア' : '地牢核心'}: {hud.coreHpPct}%
            </span>
          </div>
        )}
        {hud.bannerText && (
          <div
            data-testid="dungeon-event-banner"
            style={{
              marginTop: 4,
              padding: '5px 12px',
              borderRadius: 999,
              background: 'rgba(15, 10, 30, 0.88)',
              border: '1px solid rgba(250, 204, 21, 0.55)',
              color: '#fef08a',
              fontSize: 12,
              fontWeight: 700,
              textAlign: 'center',
            }}
          >
            {hud.bannerText}
          </div>
        )}
      </div>

      {/* Top-Right Real-Time Loot & Safe Retreat Panel */}
      <div className="dungeon-loot-card" data-testid="dungeon-loot-hud">
        <div className="loot-row">
          <span>ATK / DEF</span>
          <strong className="mono">
            {totalAtk} / {totalDef}
          </strong>
        </div>
        <div className="loot-row">
          <span>{locale === 'en' ? 'Loot Gold' : locale === 'ja' ? '獲得金貨' : '本趟金幣'}</span>
          <strong className="mono" style={{ color: '#fde68a' }}>
            +{hud.lootGold} G
          </strong>
        </div>
        <div className="loot-row">
          <span>{dropDef.name[locale]}</span>
          <strong className="mono">×{hud.lootDrops}</strong>
        </div>
        <button
          type="button"
          className="btn-glass-sm"
          data-testid="dungeon-retreat-btn"
          style={{ marginTop: '0.35rem', width: '100%', justifyContent: 'center' }}
          onClick={handleSafeRetreat}
        >
          <LogOut size={13} />
          <span>
            {locale === 'en'
              ? 'Retreat Safely'
              : locale === 'ja'
              ? '安全撤退'
              : '安全撤退回家'}
          </span>
        </button>
      </div>

      {/* Bottom Controls (D-Pad + Q/E Camera Orbit + Skills) */}
      <div className="dungeon-bottom-hud">
        <div className="dpad-cluster">
          <div style={{ display: 'flex', gap: 6, marginBottom: 4, justifyContent: 'center' }}>
            <button
              type="button"
              className="dpad-btn"
              data-testid="cam-rot-left"
              title="Rotate Camera Left (Q)"
              onPointerDown={() => (keysRef.current['q'] = true)}
              onPointerUp={() => (keysRef.current['q'] = false)}
              onPointerLeave={() => (keysRef.current['q'] = false)}
            >
              <RotateCcw size={14} />
            </button>
            <button
              type="button"
              className="dpad-btn"
              onPointerDown={() => (keysRef.current['w'] = true)}
              onPointerUp={() => (keysRef.current['w'] = false)}
              onPointerLeave={() => (keysRef.current['w'] = false)}
            >
              ▲
            </button>
            <button
              type="button"
              className="dpad-btn"
              data-testid="cam-rot-right"
              title="Rotate Camera Right (E)"
              onPointerDown={() => (keysRef.current['e'] = true)}
              onPointerUp={() => (keysRef.current['e'] = false)}
              onPointerLeave={() => (keysRef.current['e'] = false)}
            >
              <RotateCw size={14} />
            </button>
          </div>
          <div className="dpad-mid">
            <button
              type="button"
              className="dpad-btn"
              onPointerDown={() => (keysRef.current['a'] = true)}
              onPointerUp={() => (keysRef.current['a'] = false)}
              onPointerLeave={() => (keysRef.current['a'] = false)}
            >
              ◀
            </button>
            <button
              type="button"
              className="dpad-btn"
              onPointerDown={() => (keysRef.current['s'] = true)}
              onPointerUp={() => (keysRef.current['s'] = false)}
              onPointerLeave={() => (keysRef.current['s'] = false)}
            >
              ▼
            </button>
            <button
              type="button"
              className="dpad-btn"
              onPointerDown={() => (keysRef.current['d'] = true)}
              onPointerUp={() => (keysRef.current['d'] = false)}
              onPointerLeave={() => (keysRef.current['d'] = false)}
            >
              ▶
            </button>
          </div>
        </div>

        <div className="skill-bar">
          <button type="button" className="skill-btn" onClick={() => actionQueueRef.current.push('attack')}>
            <Swords size={16} />
            <span>ATK</span>
          </button>
          <button
            type="button"
            className="skill-btn is-q"
            disabled={hud.s1Cd > 0}
            onClick={() => actionQueueRef.current.push('s1')}
          >
            <Sparkles size={16} />
            <span>{hud.s1Cd > 0 ? `${hud.s1Cd}s` : '[1] 斬擊'}</span>
          </button>
          <button
            type="button"
            className="skill-btn is-e"
            disabled={hud.s2Cd > 0}
            onClick={() => actionQueueRef.current.push('s2')}
          >
            <Flame size={16} />
            <span>{hud.s2Cd > 0 ? `${hud.s2Cd}s` : '[2] 奧義'}</span>
          </button>
          <button
            type="button"
            className="skill-btn is-r"
            disabled={hud.potions <= 0}
            onClick={() => actionQueueRef.current.push('potion')}
          >
            <Shield size={16} />
            <span>
              {t.dungeonPotionR} ({hud.potions})
            </span>
          </button>
        </div>
      </div>

      {/* Outcome Overlay */}
      {outcome && (
        <div className="modal-backdrop">
          <div className="glass-modal" style={{ textAlign: 'center' }}>
            <h2 className="modal-title" style={{ marginBottom: '0.6rem' }}>
              {outcome.outcome === 'core_destroyed'
                ? locale === 'en'
                  ? 'Dungeon Core Destroyed!'
                  : locale === 'ja'
                  ? 'ダンジョンコア破壊・完全制覇！'
                  : '地牢核心已破壞・凱旋制霸！'
                : outcome.outcome === 'retreat'
                ? locale === 'en'
                  ? 'Safely Retreated with Loot'
                  : locale === 'ja'
                  ? '安全撤退・戦利品を持ち帰りました'
                  : '安全撤退回家・戰利品全數帶回！'
                : locale === 'en'
                ? 'Defeated! Loot Lost & Gold Halved'
                : locale === 'ja'
                ? '力尽きた…戦利品喪失＆所持金半減'
                : '討伐陣亡！掉落物全失且金幣減半'}
            </h2>
            <p className="modal-desc">
              {outcome.outcome === 'defeat'
                ? locale === 'en'
                  ? 'You fell inside the dungeon. All monster drops were lost and half your gold was dropped.'
                  : locale === 'ja'
                  ? 'ダンジョンで倒れたため魔物ドロップを全て失い、所持金が半分になりました。'
                  : '在地下城中力竭倒下，所有魔物掉落物遺失，且身上金幣減少一半。'
                : `+${outcome.goldEarned} G · +${outcome.expEarned} EXP · ${dropDef.name[locale]} ×${outcome.dropQty ?? 0}`}
            </p>
            <button type="button" className="btn-gold-lg" onClick={() => onExit(outcome)}>
              <span>{t.dungeonReturnTown}</span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
