import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Flame, Heart, LogOut, Shield, Sparkles, Swords } from 'lucide-react';
import { DropId, DungeonRank, SaveState } from '../types';
import { Translations } from '../i18n';
import { DUNGEONS, getEffectiveCombatStats } from '../data/gameData';

interface DungeonResult {
  victory: boolean;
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
  save: SaveState;
  rank: DungeonRank;
  onExit: (result: DungeonResult) => void;
}

interface FloatingDmg {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
}

// 4-Tier Safe WebGL Renderer Factory (never crashes on headless or low-end GPUs)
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

function createStoneFloorTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#1c1926';
  ctx.fillRect(0, 0, 512, 512);

  // Stone bricks
  const rows = 8;
  const cols = 4;
  const rw = 512 / cols;
  const rh = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (rw * 0.5);
    for (let col = -1; col <= cols; col++) {
      const shade = 28 + ((r * 17 + col * 31) % 14);
      ctx.fillStyle = `rgb(${shade}, ${shade - 3}, ${shade + 10})`;
      ctx.fillRect(col * rw + offset + 3, r * rh + 3, rw - 6, rh - 6);
    }
  }

  // Subtle arcane center ring
  ctx.strokeStyle = 'rgba(214, 179, 106, 0.28)';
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

export const Dungeon3D: React.FC<Dungeon3DProps> = ({ t, save, rank, onExit }) => {
  const dungeonDef = DUNGEONS.find((d) => d.rank === rank) || DUNGEONS[0];
  const { totalAtk, totalDef } = getEffectiveCombatStats(save);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const keysRef = useRef<Record<string, boolean>>({});
  const actionQueueRef = useRef<('attack' | 'q' | 'e' | 'potion')[]>([]);

  const maxHp = 100 + save.stats.level * 18 + totalDef * 2;
  const [hud, setHud] = useState({
    hp: maxHp,
    maxHp,
    wave: 1,
    enemiesLeft: 3,
    potions: save.potions,
    qCd: 0,
    eCd: 0,
  });
  const [floats, setFloats] = useState<FloatingDmg[]>([]);
  const [outcome, setOutcome] = useState<DungeonResult | null>(null);
  const outcomeRef = useRef<DungeonResult | null>(null);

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
    const mount = mountRef.current;
    if (!mount) return;

    const renderer = createFourTierRenderer();
    if (!renderer) {
      // Tier 4 fallback: instant auto-resolve if WebGL is completely unavailable
      const fallbackRes: DungeonResult = {
        victory: true,
        rank,
        goldEarned: dungeonDef.goldReward,
        fameEarned: dungeonDef.fameReward,
        expEarned: dungeonDef.expReward,
        potionsUsed: 0,
        dropId: dungeonDef.dropId,
        dropQty: dungeonDef.dropQty,
      };
      outcomeRef.current = fallbackRes;
      setOutcome(fallbackRes);
      return;
    }

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0c0a14);
    scene.fog = new THREE.FogExp2(0x0c0a14, 0.045);

    const w = Math.max(1, mount.clientWidth);
    const h = Math.max(1, mount.clientHeight);
    const camera = new THREE.PerspectiveCamera(44, w / h, 0.1, 80);
    camera.position.set(0, 12.5, 11.5);
    camera.lookAt(0, 0, 0);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.domElement.className = 'dungeon-canvas';
    renderer.domElement.setAttribute('data-testid', 'dungeon-3d-canvas');
    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);

    // Ambient + 4 Flickering Torchlights
    scene.add(new THREE.AmbientLight(0x7c72a8, 0.72));
    const dirLight = new THREE.DirectionalLight(0xfff1d6, 0.9);
    dirLight.position.set(4, 14, 6);
    scene.add(dirLight);

    // Stone floor
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 24),
      new THREE.MeshStandardMaterial({ map: createStoneFloorTexture(), roughness: 0.9, metalness: 0.08 })
    );
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);

    // Arena border walls + 4 torch pillars
    const pillarGeo = new THREE.CylinderGeometry(0.55, 0.65, 3.6, 8);
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x2c263d, roughness: 0.85 });
    const flameGeo = new THREE.SphereGeometry(0.28, 10, 10);
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xffb347 });
    const torches: { light: THREE.PointLight; flame: THREE.Mesh; phase: number }[] = [];
    const corners: [number, number][] = [
      [-7.5, -7.5],
      [7.5, -7.5],
      [-7.5, 7.5],
      [7.5, 7.5],
    ];
    corners.forEach(([cx, cz], i) => {
      const p = new THREE.Mesh(pillarGeo, pillarMat);
      p.position.set(cx, 1.8, cz);
      scene.add(p);

      const flame = new THREE.Mesh(flameGeo, flameMat);
      flame.position.set(cx, 3.9, cz);
      scene.add(flame);

      const light = new THREE.PointLight(0xff9e3d, 8.5, 16, 1.5);
      light.position.set(cx, 4.1, cz);
      scene.add(light);
      torches.push({ light, flame, phase: i * 1.6 });
    });

    // Player billboard sprite + shadow ring
    const texLoader = new THREE.TextureLoader();
    const playerTex = texLoader.load(`./assets/sprites/${save.apostle}.webp`);
    playerTex.colorSpace = THREE.SRGBColorSpace;
    const playerGroup = new THREE.Group();
    const playerSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: playerTex, transparent: true }));
    playerSprite.scale.set(2.2, 2.2, 1);
    playerSprite.position.y = 1.15;
    playerGroup.add(playerSprite);

    const playerRing = new THREE.Mesh(
      new THREE.RingGeometry(0.55, 0.72, 24),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide })
    );
    playerRing.rotation.x = -Math.PI / 2;
    playerRing.position.y = 0.04;
    playerGroup.add(playerRing);
    scene.add(playerGroup);

    // Recruited Guild AI Allies
    interface AllyEnt {
      mesh: THREE.Group;
      atk: number;
      cd: number;
    }
    const allies: AllyEnt[] = save.party.map((ally, idx) => {
      const g = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.ConeGeometry(0.55, 1.45, 8),
        new THREE.MeshStandardMaterial({ color: ally.accent, roughness: 0.5 })
      );
      body.position.y = 0.75;
      g.add(body);
      const halo = new THREE.Mesh(
        new THREE.RingGeometry(0.42, 0.55, 16),
        new THREE.MeshBasicMaterial({ color: ally.accent, side: THREE.DoubleSide })
      );
      halo.rotation.x = -Math.PI / 2;
      halo.position.y = 0.04;
      g.add(halo);
      g.position.set(idx === 0 ? -2.2 : 2.2, 0, 2.2);
      scene.add(g);
      return { mesh: g, atk: ally.atk, cd: 0 };
    });

    // Combat FX rings
    const fxRings: { mesh: THREE.Mesh; life: number; maxLife: number }[] = [];
    const spawnFx = (pos: THREE.Vector3, color: number, radius: number) => {
      const m = new THREE.Mesh(
        new THREE.RingGeometry(radius * 0.25, radius, 28),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
      );
      m.rotation.x = -Math.PI / 2;
      m.position.set(pos.x, 0.08, pos.z);
      scene.add(m);
      fxRings.push({ mesh: m, life: 0, maxLife: 0.36 });
    };

    // Floating damage projector
    let floatId = 1;
    const pushFloat = (worldPos: THREE.Vector3, text: string, color: string) => {
      const v = worldPos.clone();
      v.y += 1.6;
      v.project(camera);
      const sx = (v.x * 0.5 + 0.5) * mount.clientWidth;
      const sy = (-v.y * 0.5 + 0.5) * mount.clientHeight;
      const id = floatId++;
      setFloats((prev) => [...prev.slice(-10), { id, x: sx, y: sy, text, color }]);
      setTimeout(() => {
        setFloats((prev) => prev.filter((f) => f.id !== id));
      }, 650);
    };

    // Enemies per wave
    interface EnemyEnt {
      mesh: THREE.Mesh;
      hp: number;
      maxHp: number;
      speed: number;
      atk: number;
      atkCd: number;
      isBoss: boolean;
    }
    let enemies: EnemyEnt[] = [];

    const spawnWave = (waveNum: number) => {
      const count = waveNum === 1 ? 3 : waveNum === 2 ? 4 : 3;
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + waveNum;
        const dist = 6.2 + (i % 2) * 1.4;
        const m = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.65, 0),
          new THREE.MeshStandardMaterial({
            color: waveNum === 1 ? 0x8b5cf6 : 0xec4899,
            emissive: 0x2e1065,
            roughness: 0.45,
          })
        );
        m.position.set(Math.cos(angle) * dist, 0.75, Math.sin(angle) * dist);
        scene.add(m);
        const eHp = Math.round((48 + waveNum * 22) * dungeonDef.enemyHpMult);
        enemies.push({
          mesh: m,
          hp: eHp,
          maxHp: eHp,
          speed: 2.1 + waveNum * 0.25,
          atk: Math.round((8 + waveNum * 3) * dungeonDef.enemyAtkMult),
          atkCd: 0.8,
          isBoss: false,
        });
      }
      if (waveNum === 3) {
        const boss = new THREE.Mesh(
          new THREE.OctahedronGeometry(1.25, 0),
          new THREE.MeshStandardMaterial({
            color: dungeonDef.accentHex,
            emissive: 0x7f1d1d,
            roughness: 0.3,
            metalness: 0.35,
          })
        );
        boss.position.set(0, 1.35, -6.5);
        scene.add(boss);
        const bossHp = Math.round(195 * dungeonDef.enemyHpMult);
        enemies.push({
          mesh: boss,
          hp: bossHp,
          maxHp: bossHp,
          speed: 2.35,
          atk: Math.round(16 * dungeonDef.enemyAtkMult),
          atkCd: 1.0,
          isBoss: true,
        });
      }
    };

    let currentWave = 1;
    spawnWave(1);

    let hp = maxHp;
    let potions = save.potions;
    let potionsUsed = 0;
    let atkCd = 0;
    let qCd = 0;
    let eCd = 0;
    const baseAtk = totalAtk + Math.round(save.stats.magic * 0.35) + (save.classId === 'unassigned' ? 0 : 8);

    const onCanvasClick = () => {
      actionQueueRef.current.push('attack');
    };
    renderer.domElement.addEventListener('pointerdown', onCanvasClick);

    const ro = new ResizeObserver(() => {
      const nw = Math.max(1, mount.clientWidth);
      const nh = Math.max(1, mount.clientHeight);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    });
    ro.observe(mount);

    let rafId = 0;
    let lastTime = performance.now();
    let hudTimer = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (!outcomeRef.current) {
        atkCd = Math.max(0, atkCd - dt);
        qCd = Math.max(0, qCd - dt);
        eCd = Math.max(0, eCd - dt);

        // Flicker torches
        const sec = now / 1000;
        torches.forEach((tr) => {
          tr.light.intensity = 7.8 + Math.sin(sec * 9 + tr.phase) * 1.4;
          tr.flame.scale.setScalar(0.92 + Math.sin(sec * 12 + tr.phase) * 0.14);
        });

        // Player movement
        const keys = keysRef.current;
        let mx = 0;
        let mz = 0;
        if (keys['w'] || keys['arrowup']) mz -= 1;
        if (keys['s'] || keys['arrowdown']) mz += 1;
        if (keys['a'] || keys['arrowleft']) mx -= 1;
        if (keys['d'] || keys['arrowright']) mx += 1;
        if (mx !== 0 || mz !== 0) {
          const len = Math.hypot(mx, mz);
          const speed = 5.4;
          playerGroup.position.x = Math.max(-9.2, Math.min(9.2, playerGroup.position.x + (mx / len) * speed * dt));
          playerGroup.position.z = Math.max(-9.2, Math.min(9.2, playerGroup.position.z + (mz / len) * speed * dt));
        }

        // Camera smooth follow
        camera.position.x += (playerGroup.position.x * 0.55 - camera.position.x) * Math.min(1, dt * 5);
        camera.position.z += (playerGroup.position.z * 0.55 + 11.2 - camera.position.z) * Math.min(1, dt * 5);
        camera.lookAt(playerGroup.position.x * 0.4, 0.4, playerGroup.position.z * 0.4);

        // Process queued actions
        while (actionQueueRef.current.length > 0) {
          const act = actionQueueRef.current.shift()!;
          if (act === 'attack' && atkCd <= 0) {
            atkCd = 0.32;
            spawnFx(playerGroup.position, 0xfbbf24, 3.2);
            enemies.forEach((en) => {
              if (en.mesh.position.distanceTo(playerGroup.position) <= 3.9) {
                const dmg = Math.round(baseAtk * (0.9 + Math.random() * 0.25));
                en.hp -= dmg;
                pushFloat(en.mesh.position, `-${dmg}`, '#FDE68A');
              }
            });
          } else if (act === 'q' && qCd <= 0) {
            qCd = 3.5;
            spawnFx(playerGroup.position, 0x60a5fa, 5.2);
            enemies.forEach((en) => {
              if (en.mesh.position.distanceTo(playerGroup.position) <= 5.6) {
                const dmg = Math.round(baseAtk * 1.85);
                en.hp -= dmg;
                pushFloat(en.mesh.position, `-${dmg}!`, '#93C5FD');
              }
            });
          } else if (act === 'e' && eCd <= 0) {
            eCd = 7.0;
            spawnFx(playerGroup.position, 0xf472b6, 7.2);
            enemies.forEach((en) => {
              if (en.mesh.position.distanceTo(playerGroup.position) <= 7.8) {
                const dmg = Math.round(baseAtk * 2.8);
                en.hp -= dmg;
                pushFloat(en.mesh.position, `★-${dmg}`, '#F9A8D4');
              }
            });
          } else if (act === 'potion' && potions > 0 && hp < maxHp) {
            potions -= 1;
            potionsUsed += 1;
            const heal = Math.round(maxHp * 0.45);
            hp = Math.min(maxHp, hp + heal);
            spawnFx(playerGroup.position, 0x34d399, 2.2);
            pushFloat(playerGroup.position, `+${heal}`, '#6EE7B7');
          }
        }

        // Guild Allies AI
        allies.forEach((ally) => {
          ally.cd = Math.max(0, ally.cd - dt);
          if (enemies.length > 0) {
            const target = enemies[0];
            const dir = new THREE.Vector3().subVectors(target.mesh.position, ally.mesh.position);
            dir.y = 0;
            const dist = dir.length();
            if (dist > 2.2) {
              dir.normalize();
              ally.mesh.position.x += dir.x * 3.8 * dt;
              ally.mesh.position.z += dir.z * 3.8 * dt;
            } else if (ally.cd <= 0) {
              ally.cd = 1.05;
              target.hp -= ally.atk;
              spawnFx(target.mesh.position, 0x38bdf8, 1.8);
              pushFloat(target.mesh.position, `-${ally.atk}`, '#7DD3FC');
            }
          }
        });

        // Enemies chase + attack player
        for (let i = enemies.length - 1; i >= 0; i--) {
          const en = enemies[i];
          if (en.hp <= 0) {
            scene.remove(en.mesh);
            enemies.splice(i, 1);
            continue;
          }
          en.mesh.rotation.y += dt * (en.isBoss ? 1.8 : 2.6);
          const dir = new THREE.Vector3().subVectors(playerGroup.position, en.mesh.position);
          dir.y = 0;
          const dist = dir.length();
          if (dist > 1.45) {
            dir.normalize();
            en.mesh.position.x += dir.x * en.speed * dt;
            en.mesh.position.z += dir.z * en.speed * dt;
          } else {
            en.atkCd -= dt;
            if (en.atkCd <= 0) {
              en.atkCd = 1.15;
              const dmg = Math.max(2, en.atk - Math.round(save.stats.def * 0.35));
              hp = Math.max(0, hp - dmg);
              pushFloat(playerGroup.position, `-${dmg}`, '#FB7185');
            }
          }
        }

        // Update FX rings
        for (let i = fxRings.length - 1; i >= 0; i--) {
          const fx = fxRings[i];
          fx.life += dt;
          const p = fx.life / fx.maxLife;
          if (p >= 1) {
            scene.remove(fx.mesh);
            fxRings.splice(i, 1);
          } else {
            fx.mesh.scale.setScalar(1 + p * 0.65);
            (fx.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.85;
          }
        }

        // Check wave progression / defeat
        if (hp <= 0) {
          const res: DungeonResult = {
            victory: false,
            rank,
            goldEarned: 35,
            fameEarned: 3,
            expEarned: 15,
            potionsUsed,
          };
          outcomeRef.current = res;
          setOutcome(res);
        } else if (enemies.length === 0) {
          if (currentWave < 3) {
            currentWave += 1;
            spawnWave(currentWave);
          } else {
            const res: DungeonResult = {
              victory: true,
              rank,
              goldEarned: dungeonDef.goldReward + save.stats.level * 20,
              fameEarned: dungeonDef.fameReward,
              expEarned: dungeonDef.expReward,
              potionsUsed,
              dropId: dungeonDef.dropId,
              dropQty: dungeonDef.dropQty,
            };
            outcomeRef.current = res;
            setOutcome(res);
          }
        }

        hudTimer += dt;
        if (hudTimer >= 0.08) {
          hudTimer = 0;
          setHud({
            hp,
            maxHp,
            wave: currentWave,
            enemiesLeft: enemies.length,
            potions,
            qCd: Number(qCd.toFixed(1)),
            eCd: Number(eCd.toFixed(1)),
          });
        }
      }

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onCanvasClick);
      renderer.dispose();
    };
  }, [save, maxHp]);

  const holdKey = (key: string, down: boolean) => {
    keysRef.current[key] = down;
  };

  return (
    <section className="dungeon-stage" data-testid="dungeon-screen">
      <div ref={mountRef} className="dungeon-mount" />

      {/* Floating Damage Numbers */}
      <div className="dungeon-floats" aria-hidden="true">
        {floats.map((f) => (
          <span key={f.id} className="dmg-float" style={{ left: f.x, top: f.y, color: f.color }}>
            {f.text}
          </span>
        ))}
      </div>

      {/* Top HUD */}
      <div className="dungeon-hud-top">
        <div className="glass-pill">
          <Swords size={15} />
          <strong>{t.dungeonTitle}</strong>
          <span className="wave-tag">{t.dungeonWave.replace('{w}', String(hud.wave))}</span>
        </div>

        <div className="glass-pill hp-pill">
          <Heart size={15} color="#FB7185" />
          <div className="hp-track">
            <div className="hp-fill" style={{ width: `${Math.max(0, (hud.hp / hud.maxHp) * 100)}%` }} />
          </div>
          <span>
            {hud.hp}/{hud.maxHp}
          </span>
        </div>

        <button
          type="button"
          className="btn-glass-sm"
          data-testid="dungeon-retreat-btn"
          onClick={() =>
            onExit({
              victory: false,
              rank,
              goldEarned: 20,
              fameEarned: 2,
              expEarned: 10,
              potionsUsed: Math.max(0, save.potions - hud.potions),
            })
          }
        >
          <LogOut size={14} />
          <span>{t.dungeonRetreat}</span>
        </button>
      </div>

      {/* Bottom Action Bar + Touch Pad */}
      <div className="dungeon-hud-bottom">
        <div className="touch-dpad">
          <button type="button" onPointerDown={() => holdKey('w', true)} onPointerUp={() => holdKey('w', false)} onPointerLeave={() => holdKey('w', false)}>▲</button>
          <div className="touch-dpad-mid">
            <button type="button" onPointerDown={() => holdKey('a', true)} onPointerUp={() => holdKey('a', false)} onPointerLeave={() => holdKey('a', false)}>◀</button>
            <button type="button" onPointerDown={() => holdKey('s', true)} onPointerUp={() => holdKey('s', false)} onPointerLeave={() => holdKey('s', false)}>▼</button>
            <button type="button" onPointerDown={() => holdKey('d', true)} onPointerUp={() => holdKey('d', false)} onPointerLeave={() => holdKey('d', false)}>▶</button>
          </div>
        </div>

        <div className="skill-bar">
          <span className="atk-hint">{t.dungeonAtkHint}</span>
          <div className="skill-btns">
            <button type="button" className="skill-btn" data-testid="dungeon-atk-btn" onClick={() => actionQueueRef.current.push('attack')}>
              <Swords size={16} />
              <span>ATK</span>
            </button>
            <button type="button" className="skill-btn is-q" disabled={hud.qCd > 0} onClick={() => actionQueueRef.current.push('q')}>
              <Sparkles size={16} />
              <span>{hud.qCd > 0 ? `${hud.qCd}s` : t.dungeonSkillQ}</span>
            </button>
            <button type="button" className="skill-btn is-e" disabled={hud.eCd > 0} onClick={() => actionQueueRef.current.push('e')}>
              <Flame size={16} />
              <span>{hud.eCd > 0 ? `${hud.eCd}s` : t.dungeonSkillE}</span>
            </button>
            <button type="button" className="skill-btn is-r" disabled={hud.potions <= 0} onClick={() => actionQueueRef.current.push('potion')}>
              <Shield size={16} />
              <span>
                {t.dungeonPotionR} ({hud.potions})
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Victory / Defeat Overlay */}
      {outcome && (
        <div className="modal-backdrop" data-testid="dungeon-outcome-modal">
          <div className="glass-modal">
            <h2 className="modal-title">
              {outcome.victory ? t.dungeonVictoryTitle : t.dungeonDefeatTitle}
            </h2>
            <div className="delta-pills" style={{ margin: '1rem 0' }}>
              <span className="delta-pill pos">+{outcome.goldEarned} G</span>
              <span className="delta-pill pos">+{outcome.fameEarned} {t.statFame}</span>
              <span className="delta-pill pos">+{outcome.expEarned} EXP</span>
            </div>
            <button
              type="button"
              className="btn-gold-lg"
              data-testid="dungeon-return-btn"
              onClick={() => onExit(outcome)}
            >
              {t.dungeonReturnTown}
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
