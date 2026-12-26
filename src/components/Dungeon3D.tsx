import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Compass, Flame, Gem, Heart, LogOut, Shield, Sparkles, Swords } from 'lucide-react';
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

interface FloatingDmg {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
}

interface RoomNode {
  key: string;
  gx: number;
  gy: number;
  kind: 'start' | 'combat' | 'treasure' | 'core';
  cleared: boolean;
  visited: boolean;
}

type DoorDir = 'north' | 'south' | 'east' | 'west';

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

/** Procedural 2-frame animated 2D monster sprite texture (idle / hop-attack) */
function createMonsterSpriteTextures(rank: DungeonRank): [THREE.CanvasTexture, THREE.CanvasTexture] {
  const palette: Record<DungeonRank, { body: string; rim: string; eye: string }> = {
    D: { body: '#34d399', rim: '#065f46', eye: '#fef08a' },
    C: { body: '#8b5cf6', rim: '#3b0764', eye: '#fda4af' },
    B: { body: '#f97316', rim: '#7c2d12', eye: '#fde047' },
    A: { body: '#38bdf8', rim: '#0c4a6e', eye: '#fef9c3' },
    S: { body: '#f43f5e', rim: '#4c0519', eye: '#fde047' },
  };
  const pal = palette[rank];

  const makeFrame = (frame: 0 | 1): THREE.CanvasTexture => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    const squashX = frame === 0 ? 1.0 : 0.88;
    const squashY = frame === 0 ? 0.92 : 1.1;
    const yOff = frame === 0 ? 8 : -6;

    ctx.save();
    ctx.translate(64, 72 + yOff);
    ctx.scale(squashX, squashY);

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.beginPath();
    ctx.ellipse(0, 34, 34, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cute/fierce RPG monster silhouette
    ctx.fillStyle = pal.body;
    ctx.strokeStyle = pal.rim;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-36, 22);
    ctx.quadraticCurveTo(-42, -26, 0, -34);
    ctx.quadraticCurveTo(42, -26, 36, 22);
    ctx.quadraticCurveTo(0, 34, -36, 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Horns / crown ears for higher ranks
    if (rank !== 'D') {
      ctx.fillStyle = pal.rim;
      ctx.beginPath();
      ctx.moveTo(-24, -22);
      ctx.lineTo(-34, -44);
      ctx.lineTo(-10, -30);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(24, -22);
      ctx.lineTo(34, -44);
      ctx.lineTo(10, -30);
      ctx.fill();
    }

    // Glowing eyes
    ctx.fillStyle = pal.eye;
    ctx.beginPath();
    ctx.ellipse(-14, -4, 7, frame === 0 ? 8 : 5, 0, 0, Math.PI * 2);
    ctx.ellipse(14, -4, 7, frame === 0 ? 8 : 5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(-13, -4, 3, 0, Math.PI * 2);
    ctx.arc(15, -4, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  return [makeFrame(0), makeFrame(1)];
}

function buildDungeonGrid(): Record<string, RoomNode> {
  // 5-room Zelda-style connected square grid:
  //        [1,0 Core]
  // [0,1] - [1,1] - [2,1]
  //        [1,2 Start]
  const nodes: RoomNode[] = [
    { key: '1,2', gx: 1, gy: 2, kind: 'start', cleared: true, visited: true },
    { key: '1,1', gx: 1, gy: 1, kind: 'combat', cleared: false, visited: false },
    { key: '0,1', gx: 0, gy: 1, kind: 'treasure', cleared: false, visited: false },
    { key: '2,1', gx: 2, gy: 1, kind: 'combat', cleared: false, visited: false },
    { key: '1,0', gx: 1, gy: 0, kind: 'core', cleared: false, visited: false },
  ];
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
  const keysRef = useRef<Record<string, boolean>>({});
  const actionQueueRef = useRef<('attack' | 'q' | 'e' | 'potion')[]>([]);
  const roomCommandRef = useRef<string | null>(null);

  const [rooms, setRooms] = useState<Record<string, RoomNode>>(() => buildDungeonGrid());
  const roomsRef = useRef(rooms);
  roomsRef.current = rooms;

  const [currentRoomKey, setCurrentRoomKey] = useState<string>('1,2');
  const currentRoomKeyRef = useRef('1,2');
  currentRoomKeyRef.current = currentRoomKey;

  const maxHp = 100 + save.stats.level * 18 + totalDef * 2;
  const [hud, setHud] = useState({
    hp: maxHp,
    maxHp,
    enemiesLeft: 0,
    potions: save.potions,
    potionsUsed: 0,
    qCd: 0,
    eCd: 0,
    lootGold: 0,
    lootDrops: 0,
    coreHpPct: 100,
  });
  const hudRef = useRef(hud);
  hudRef.current = hud;

  const [floats, setFloats] = useState<FloatingDmg[]>([]);
  const [outcome, setOutcome] = useState<DungeonResult | null>(null);
  const outcomeRef = useRef<DungeonResult | null>(null);

  const currentRoom = rooms[currentRoomKey];

  const availableDoors = useMemo(() => {
    if (!currentRoom || !currentRoom.cleared) return {} as Partial<Record<DoorDir, string>>;
    const dirs: Array<[DoorDir, number, number]> = [
      ['north', 0, -1],
      ['south', 0, 1],
      ['west', -1, 0],
      ['east', 1, 0],
    ];
    const out: Partial<Record<DoorDir, string>> = {};
    for (const [dir, dx, dy] of dirs) {
      const nk = `${currentRoom.gx + dx},${currentRoom.gy + dy}`;
      if (rooms[nk]) out[dir] = nk;
    }
    return out;
  }, [currentRoom, rooms]);

  const handleEnterDoor = (nextKey: string) => {
    if (outcomeRef.current) return;
    roomCommandRef.current = nextKey;
    setCurrentRoomKey(nextKey);
    setRooms((prev) => ({
      ...prev,
      [nextKey]: { ...prev[nextKey], visited: true },
    }));
  };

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
      } else if (k === 'q') actionQueueRef.current.push('q');
      else if (k === 'e') actionQueueRef.current.push('e');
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
    if (!container) return;

    const renderer = createFourTierRenderer();
    if (!renderer) return;

    let disposed = false;
    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0c0a14');
    scene.fog = new THREE.Fog('#0c0a14', 18, 36);

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 100);
    camera.position.set(0, 12.5, 11.5);
    camera.lookAt(0, 0, 0);

    scene.add(new THREE.AmbientLight(0xd8c8ff, 0.9));
    const dirLight = new THREE.DirectionalLight(0xffe7b8, 1.25);
    dirLight.position.set(6, 14, 8);
    scene.add(dirLight);
    const ptLight = new THREE.PointLight(dungeonDef.accentHex, 2.2, 22);
    ptLight.position.set(0, 5, 0);
    scene.add(ptLight);

    // Arena floor & corner torch pillars
    const floorTex = createStoneFloorTexture(dungeonDef.floorHex);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 18),
      new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.9, metalness: 0.08 })
    );
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);

    const pillarGeo = new THREE.CylinderGeometry(0.45, 0.55, 4.2, 10);
    const pillarMat = new THREE.MeshStandardMaterial({ color: '#272038', roughness: 0.85 });
    [
      [-7.2, -7.2],
      [7.2, -7.2],
      [-7.2, 7.2],
      [7.2, 7.2],
    ].forEach(([px, pz]) => {
      const p = new THREE.Mesh(pillarGeo, pillarMat);
      p.position.set(px, 2.1, pz);
      scene.add(p);
    });

    // Player 2.5D Animated Sprite Billboard (walk bounce, attack lunge, facing flip)
    const texLoader = new THREE.TextureLoader();
    const playerTex = texLoader.load(`./assets/sprites/${save.apostle}.webp`);
    playerTex.colorSpace = THREE.SRGBColorSpace;
    const playerMat = new THREE.SpriteMaterial({ map: playerTex, transparent: true });
    const playerSprite = new THREE.Sprite(playerMat);
    playerSprite.scale.set(2.3, 2.6, 1);
    playerSprite.position.set(0, 1.35, 3.2);
    scene.add(playerSprite);

    const ringGeo = new THREE.RingGeometry(0.85, 1.05, 32);
    const ringMat = new THREE.MeshBasicMaterial({ color: '#e7c278', side: THREE.DoubleSide });
    const playerRing = new THREE.Mesh(ringGeo, ringMat);
    playerRing.rotation.x = -Math.PI / 2;
    playerRing.position.set(0, 0.04, 3.2);
    scene.add(playerRing);

    const sheetByRank: Record<DungeonRank, string> = {
      D: './assets/sprites/dungeon/monster_slime_sheet.png',
      C: './assets/sprites/dungeon/monster_goblin_sheet.png',
      B: './assets/sprites/dungeon/monster_skeleton_sheet.png',
      A: './assets/sprites/dungeon/monster_golem_sheet.png',
      S: './assets/sprites/dungeon/monster_golem_sheet.png',
    };
    const monSheetTex = texLoader.load(sheetByRank[rank]);
    monSheetTex.colorSpace = THREE.SRGBColorSpace;
    monSheetTex.wrapS = THREE.RepeatWrapping;
    monSheetTex.repeat.set(1 / 3, 1);

    const coreSheetTex = texLoader.load('./assets/sprites/dungeon/dungeon_crystal_sheet.png');
    coreSheetTex.colorSpace = THREE.SRGBColorSpace;
    coreSheetTex.wrapS = THREE.RepeatWrapping;
    coreSheetTex.repeat.set(1 / 3, 1);

    interface EnemyEnt {
      mesh: THREE.Object3D;
      spriteMat?: THREE.SpriteMaterial;
      isCore: boolean;
      hp: number;
      maxHp: number;
      atk: number;
      speed: number;
      attackCd: number;
      hitFlash: number;
    }

    const enemies: EnemyEnt[] = [];
    const fxMeshes: { mesh: THREE.Mesh; ttl: number; maxTtl: number }[] = [];

    const clearRoomEntities = () => {
      enemies.forEach((e) => scene.remove(e.mesh));
      enemies.length = 0;
    };

    const spawnForRoom = (room: RoomNode) => {
      clearRoomEntities();
      playerSprite.position.set(0, 1.35, 3.5);
      if (room.cleared || room.kind === 'start') {
        setHud((h) => ({ ...h, enemiesLeft: 0 }));
        return;
      }

      if (room.kind === 'core') {
        // Hand-painted 3-frame Dungeon Core Crystal Sprite (intact -> cracked -> bursting) + 2 guardians
        const coreMat = new THREE.SpriteMaterial({ map: coreSheetTex, transparent: true });
        const coreSprite = new THREE.Sprite(coreMat);
        coreSprite.scale.set(3.2, 3.2, 1);
        coreSprite.position.set(0, 1.7, -2.6);
        scene.add(coreSprite);

        const coreMaxHp = Math.round((150 + save.stats.level * 22) * dungeonDef.enemyHpMult);
        enemies.push({
          mesh: coreSprite,
          spriteMat: coreMat,
          isCore: true,
          hp: coreMaxHp,
          maxHp: coreMaxHp,
          atk: 0,
          speed: 0,
          attackCd: 99,
          hitFlash: 0,
        });

        // 2 Core Guardians
        for (let i = 0; i < 2; i++) {
          const smat = new THREE.SpriteMaterial({ map: monSheetTex, transparent: true });
          const sp = new THREE.Sprite(smat);
          sp.scale.set(2.2, 2.2, 1);
          sp.position.set(i === 0 ? -3.4 : 3.4, 1.15, -1.2);
          scene.add(sp);
          const hp = Math.round((68 + save.stats.level * 11) * dungeonDef.enemyHpMult);
          enemies.push({
            mesh: sp,
            spriteMat: smat,
            isCore: false,
            hp,
            maxHp: hp,
            atk: Math.round((10 + save.stats.level * 2) * dungeonDef.enemyAtkMult),
            speed: 2.3,
            attackCd: 1.0,
            hitFlash: 0,
          });
        }
      } else {
        const count = room.kind === 'treasure' ? 2 : 3;
        for (let i = 0; i < count; i++) {
          const smat = new THREE.SpriteMaterial({ map: monSheetTex, transparent: true });
          const sp = new THREE.Sprite(smat);
          sp.scale.set(2.15, 2.15, 1);
          const angle = (i / count) * Math.PI * 2 + 0.5;
          sp.position.set(Math.cos(angle) * 4.2, 1.1, Math.sin(angle) * 3.2 - 1.5);
          scene.add(sp);
          const hp = Math.round((60 + save.stats.level * 10) * dungeonDef.enemyHpMult);
          enemies.push({
            mesh: sp,
            spriteMat: smat,
            isCore: false,
            hp,
            maxHp: hp,
            atk: Math.round((9 + save.stats.level * 2) * dungeonDef.enemyAtkMult),
            speed: 2.1 + (i % 2) * 0.35,
            attackCd: 0.9,
            hitFlash: 0,
          });
        }
      }
      setHud((h) => ({ ...h, enemiesLeft: enemies.length, coreHpPct: 100 }));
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

    const pushFloat = (worldPos: THREE.Vector3, text: string, color: string) => {
      const p = worldPos.clone().project(camera);
      const sx = ((p.x + 1) / 2) * container.clientWidth;
      const sy = ((-p.y + 1) / 2) * container.clientHeight;
      const id = Date.now() + Math.random();
      setFloats((prev) => [...prev.slice(-8), { id, x: sx, y: sy, text, color }]);
      setTimeout(() => setFloats((prev) => prev.filter((f) => f.id !== id)), 720);
    };

    let hp = maxHp;
    let potions = save.potions;
    let potionsUsed = 0;
    let lootGold = 0;
    let lootDrops = 0;
    let qCd = 0;
    let eCd = 0;
    let atkCd = 0;
    let lungeTimer = 0;
    let animClock = 0;
    let lastTime = performance.now();
    let rafId = 0;

    const dealAoeDamage = (dmg: number, range: number, color: string) => {
      spawnRingFx(playerSprite.position, range, color);
      lungeTimer = 0.18;
      for (let i = enemies.length - 1; i >= 0; i--) {
        const en = enemies[i];
        if (en.mesh.position.distanceTo(playerSprite.position) <= range + (en.isCore ? 1.2 : 0.6)) {
          en.hp -= dmg;
          en.hitFlash = 0.16;
          pushFloat(en.mesh.position, `-${dmg}`, color);
          if (en.hp <= 0) {
            scene.remove(en.mesh);
            enemies.splice(i, 1);
            const gGain = en.isCore ? dungeonDef.goldReward : Math.round(dungeonDef.goldReward * 0.28);
            lootGold += gGain;
            lootDrops += en.isCore ? dungeonDef.dropQty : 1;

            if (en.isCore && !outcomeRef.current) {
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

      // Check room cleared
      const curKey = currentRoomKeyRef.current;
      const curRoom = roomsRef.current[curKey];
      if (enemies.length === 0 && curRoom && !curRoom.cleared && curRoom.kind !== 'core') {
        if (curRoom.kind === 'treasure') {
          const bonus = Math.round(dungeonDef.goldReward * 0.45);
          lootGold += bonus;
          pushFloat(playerSprite.position, `+${bonus}G`, '#fde68a');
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

      if (roomCommandRef.current) {
        const nextKey = roomCommandRef.current;
        roomCommandRef.current = null;
        const targetRoom = roomsRef.current[nextKey];
        if (targetRoom) spawnForRoom(targetRoom);
      }

      if (!outcomeRef.current) {
        qCd = Math.max(0, qCd - dt);
        eCd = Math.max(0, eCd - dt);
        atkCd = Math.max(0, atkCd - dt);
        lungeTimer = Math.max(0, lungeTimer - dt);

        // Player movement + animated walk hop
        let mx = 0;
        let mz = 0;
        if (keysRef.current['w'] || keysRef.current['arrowup']) mz -= 1;
        if (keysRef.current['s'] || keysRef.current['arrowdown']) mz += 1;
        if (keysRef.current['a'] || keysRef.current['arrowleft']) mx -= 1;
        if (keysRef.current['d'] || keysRef.current['arrowright']) mx += 1;
        const moving = mx !== 0 || mz !== 0;
        if (moving) {
          const len = Math.hypot(mx, mz);
          const spd = 6.2;
          playerSprite.position.x = Math.max(-7.6, Math.min(7.6, playerSprite.position.x + (mx / len) * spd * dt));
          playerSprite.position.z = Math.max(-7.6, Math.min(7.6, playerSprite.position.z + (mz / len) * spd * dt));
        }
        const hopY = moving ? Math.abs(Math.sin(animClock * 13)) * 0.28 : Math.sin(animClock * 3.2) * 0.06;
        const lungeBoost = lungeTimer > 0 ? 1.16 : 1.0;
        playerSprite.position.y = 1.35 + hopY;
        playerSprite.scale.set((mx < 0 ? -2.3 : 2.3) * lungeBoost, 2.6 * lungeBoost, 1);
        playerRing.position.set(playerSprite.position.x, 0.04, playerSprite.position.z);

        // Process queued combat actions
        const partyAtk = save.party.reduce((s, p) => s + Math.round(p.atk * 0.45), 0);
        const baseAtk = totalAtk + partyAtk;
        while (actionQueueRef.current.length > 0) {
          const act = actionQueueRef.current.shift()!;
          if (act === 'attack' && atkCd <= 0) {
            atkCd = 0.28;
            dealAoeDamage(Math.round(baseAtk * 1.1), 3.4, '#fde68a');
          } else if (act === 'q' && qCd <= 0) {
            qCd = 3.2;
            dealAoeDamage(Math.round(baseAtk * 1.85), 4.8, '#60a5fa');
          } else if (act === 'e' && eCd <= 0) {
            eCd = 6.5;
            dealAoeDamage(Math.round(baseAtk * 2.6), 6.2, '#f472b6');
          } else if (act === 'potion' && potions > 0 && hp < maxHp) {
            potions -= 1;
            potionsUsed += 1;
            const heal = Math.round(maxHp * 0.45);
            hp = Math.min(maxHp, hp + heal);
            pushFloat(playerSprite.position, `+${heal} HP`, '#34d399');
          }
        }

        // Animate 3-frame hand-painted sprite sheets for monsters & Dungeon Core
        const monFrameIdx = Math.floor(animClock / 0.22) % 3;
        monSheetTex.offset.x = monFrameIdx / 3;
        let coreHpPct = 0;
        for (const en of enemies) {
          if (en.hitFlash > 0) en.hitFlash -= dt;
          if (en.isCore) {
            coreHpPct = Math.max(0, Math.round((en.hp / en.maxHp) * 100));
            const coreFrame = coreHpPct > 65 ? 0 : coreHpPct > 30 ? 1 : 2;
            coreSheetTex.offset.x = coreFrame / 3;
            en.mesh.position.y = 1.7 + Math.sin(animClock * 2.5) * 0.18;
            if (en.spriteMat) {
              en.spriteMat.color.setHex(en.hitFlash > 0 ? 0xff99aa : 0xffffff);
            }
            continue;
          }
          if (en.spriteMat) {
            en.spriteMat.color.setHex(en.hitFlash > 0 ? 0xff7777 : 0xffffff);
          }
          const dx = playerSprite.position.x - en.mesh.position.x;
          const dz = playerSprite.position.z - en.mesh.position.z;
          const dist = Math.hypot(dx, dz);
          if (dist > 1.35) {
            en.mesh.position.x += (dx / dist) * en.speed * dt;
            en.mesh.position.z += (dz / dist) * en.speed * dt;
            en.mesh.position.y = 1.1 + Math.abs(Math.sin(animClock * 8)) * 0.2;
          } else {
            en.attackCd -= dt;
            if (en.attackCd <= 0) {
              en.attackCd = 1.15;
              const dmg = Math.max(2, en.atk - Math.floor(totalDef * 0.38));
              hp = Math.max(0, hp - dmg);
              pushFloat(playerSprite.position, `-${dmg}`, '#f87171');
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
          fx.mesh.scale.setScalar(1 + prog * 0.45);
          (fx.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.85 * (1 - prog));
          if (fx.ttl <= 0) {
            scene.remove(fx.mesh);
            fx.mesh.geometry.dispose();
            (fx.mesh.material as THREE.Material).dispose();
            fxMeshes.splice(i, 1);
          }
        }

        setHud({
          hp,
          maxHp,
          enemiesLeft: enemies.length,
          potions,
          potionsUsed,
          qCd: Number(qCd.toFixed(1)),
          eCd: Number(eCd.toFixed(1)),
          lootGold,
          lootDrops,
          coreHpPct,
        });
      }

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    const onResize = () => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      floorTex.dispose();
      playerTex.dispose();
      monSheetTex.dispose();
      coreSheetTex.dispose();
      renderer.dispose();
    };
  }, [dungeonDef, dungeonInstance.id, dungeonInstance.name, locale, maxHp, rank, save.apostle, save.party, save.potions, save.stats.level, totalAtk, totalDef]);

  const clearedCount = Object.values(rooms).filter((r) => r.cleared).length;

  return (
    <section className="dungeon-stage" data-testid="dungeon-screen">
      <div
        ref={mountRef}
        className="dungeon-canvas-mount"
        onClick={() => actionQueueRef.current.push('attack')}
      />

      {/* Top-Left Zelda-Style Multi-Room Minimap */}
      <div className="dungeon-minimap-card" data-testid="dungeon-minimap">
        <div className="minimap-head">
          <Compass size={13} color="#e7c278" />
          <span>
            [{rank}] {dungeonInstance.name[locale]}
          </span>
        </div>
        <div className="minimap-grid">
          {[0, 1, 2].map((gy) =>
            [0, 1, 2].map((gx) => {
              const k = `${gx},${gy}`;
              const node = rooms[k];
              if (!node) return <div key={k} className="minimap-cell is-void" />;
              const isHere = k === currentRoomKey;
              return (
                <div
                  key={k}
                  className={`minimap-cell${isHere ? ' is-current' : ''}${node.cleared ? ' is-cleared' : ''}${
                    node.kind === 'core' ? ' is-core' : ''
                  }${node.kind === 'treasure' ? ' is-treasure' : ''}`}
                  title={node.kind}
                >
                  {node.kind === 'core' ? '◆' : node.kind === 'treasure' ? '★' : isHere ? '●' : ''}
                </div>
              );
            })
          )}
        </div>
        <div className="minimap-sub">
          {locale === 'en'
            ? `Rooms ${clearedCount}/5 · Destroy ◆ Core`
            : locale === 'ja'
            ? `部屋 ${clearedCount}/5・◆コア破壊`
            : `已攻略 ${clearedCount}/5 房・破壞 ◆ 地牢核心`}
        </div>
      </div>

      {/* Top-Center HP Bar */}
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
        {currentRoom?.kind === 'core' && hud.coreHpPct > 0 && (
          <div className="core-hp-pill">
            <Gem size={13} color="#fda4af" />
            <span>
              {locale === 'en' ? 'Dungeon Core' : locale === 'ja' ? 'ダンジョンコア' : '地牢核心'}: {hud.coreHpPct}%
            </span>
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
              ? 'Retreat Safely (Keep Loot)'
              : locale === 'ja'
              ? '安全撤退（戦利品持帰）'
              : '中途撤退回家（帶回戰利品）'}
          </span>
        </button>
      </div>

      {/* Room Navigation Doors (unlocked when room is cleared!) */}
      {availableDoors.north && (
        <button
          type="button"
          className="dungeon-door-btn is-north"
          data-testid="door-north"
          onClick={() => handleEnterDoor(availableDoors.north!)}
        >
          ▲ {rooms[availableDoors.north].kind === 'core' ? '◆ 地牢核心室' : '前往北側房間'}
        </button>
      )}
      {availableDoors.south && (
        <button
          type="button"
          className="dungeon-door-btn is-south"
          data-testid="door-south"
          onClick={() => handleEnterDoor(availableDoors.south!)}
        >
          ▼ 返回南側房間
        </button>
      )}
      {availableDoors.west && (
        <button
          type="button"
          className="dungeon-door-btn is-west"
          data-testid="door-west"
          onClick={() => handleEnterDoor(availableDoors.west!)}
        >
          ◀ 西側寶箱房
        </button>
      )}
      {availableDoors.east && (
        <button
          type="button"
          className="dungeon-door-btn is-east"
          data-testid="door-east"
          onClick={() => handleEnterDoor(availableDoors.east!)}
        >
          ▶ 東側怪物房
        </button>
      )}

      {/* Floating Damage Numbers */}
      <div className="floating-dmg-layer" aria-hidden="true">
        {floats.map((f) => (
          <span key={f.id} className="floating-dmg" style={{ left: f.x, top: f.y, color: f.color }}>
            {f.text}
          </span>
        ))}
      </div>

      {/* Bottom Controls */}
      <div className="dungeon-bottom-hud">
        <div className="dpad-cluster">
          <button
            type="button"
            className="dpad-btn"
            onPointerDown={() => (keysRef.current['w'] = true)}
            onPointerUp={() => (keysRef.current['w'] = false)}
          >
            ▲
          </button>
          <div className="dpad-mid">
            <button
              type="button"
              className="dpad-btn"
              onPointerDown={() => (keysRef.current['a'] = true)}
              onPointerUp={() => (keysRef.current['a'] = false)}
            >
              ◀
            </button>
            <button
              type="button"
              className="dpad-btn"
              onPointerDown={() => (keysRef.current['s'] = true)}
              onPointerUp={() => (keysRef.current['s'] = false)}
            >
              ▼
            </button>
            <button
              type="button"
              className="dpad-btn"
              onPointerDown={() => (keysRef.current['d'] = true)}
              onPointerUp={() => (keysRef.current['d'] = false)}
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
            disabled={hud.qCd > 0}
            onClick={() => actionQueueRef.current.push('q')}
          >
            <Sparkles size={16} />
            <span>{hud.qCd > 0 ? `${hud.qCd}s` : t.dungeonSkillQ}</span>
          </button>
          <button
            type="button"
            className="skill-btn is-e"
            disabled={hud.eCd > 0}
            onClick={() => actionQueueRef.current.push('e')}
          >
            <Flame size={16} />
            <span>{hud.eCd > 0 ? `${hud.eCd}s` : t.dungeonSkillE}</span>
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

      {/* Outcome Overlay (Core Destroyed / Safe Retreat / Defeat Penalty) */}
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
            {outcome.outcome === 'core_destroyed' && (
              <p className="modal-hint">
                {locale === 'en'
                  ? 'This dungeon core will take 5 days to regenerate before it can be challenged again.'
                  : locale === 'ja'
                  ? 'このダンジョンのコア再生には5日かかります（他のダンジョンは挑戦可能です）。'
                  : '此座地牢核心需 5 天再生冷卻，期間仍可自由挑戰其他地牢！'}
              </p>
            )}
            <button type="button" className="btn-gold-lg" onClick={() => onExit(outcome)}>
              <span>{t.dungeonReturnTown}</span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
