import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { BedDouble, Compass, FlaskConical, Home as HomeIcon, Image as ImageIcon, MapPin, ScrollText } from 'lucide-react';
import type { Locale, SaveState } from '../types';
import type { Translations } from '../i18n';
import { HOUSE_TIERS, TOWNS } from '../data/gameData';

interface HomeInterior25DProps {
  t: Translations;
  locale: Locale;
  save: SaveState;
  toast: string | null;
  onGoTown: () => void;
  onSleepHome: () => void;
  onOpenAlchemy: () => void;
  onOpenInventory: () => void;
  onOpenQuests: () => void;
  onOpenCg: () => void;
  onBuyOrUpgradeHouse: () => void;
}

interface RoomSpot {
  id: 'bed' | 'workbench' | 'wardrobe' | 'door';
  x: number;
  z: number;
  radius: number;
  icon: string;
  label: Record<Locale, string>;
}

const ROOM_SPOTS: RoomSpot[] = [
  { id: 'bed', x: -3.2, z: -2.0, radius: 1.85, icon: '🛏️', label: { 'zh-TW': '溫暖床鋪（睡至隔日 09:00 AM）', en: 'Sleep Until 09:00 AM', ja: 'ベッドで翌朝09:00まで就寝' } },
  { id: 'workbench', x: 3.1, z: -2.0, radius: 1.85, icon: '⚗️', label: { 'zh-TW': '居家鍊金工作台', en: 'Home Alchemy Table', ja: '自宅錬金テーブル' } },
  { id: 'wardrobe', x: 0.0, z: -2.6, radius: 1.8, icon: '🎒', label: { 'zh-TW': '衣櫃與裝備鏡', en: 'Wardrobe & Bag', ja: '衣装ダンス・バッグ' } },
  { id: 'door', x: 0.0, z: 3.1, radius: 1.9, icon: '🚪', label: { 'zh-TW': '踏出家門 → 前往 2.5D 城鎮', en: 'Step Outside to Town', ja: '玄関から街へ出る' } },
];

export const HomeInterior25D: React.FC<HomeInterior25DProps> = ({
  t,
  locale,
  save,
  toast,
  onGoTown,
  onSleepHome,
  onOpenAlchemy,
  onOpenInventory,
  onOpenQuests,
  onOpenCg,
  onBuyOrUpgradeHouse,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const posRef = useRef({ x: 0.0, z: 0.6 });
  const targetRef = useRef<{ x: number; z: number } | null>(null);
  const keysRef = useRef<Record<string, boolean>>({});
  const [nearSpot, setNearSpot] = useState<RoomSpot | null>(null);

  const townDef = TOWNS.find((tw) => tw.id === save.town) || TOWNS[0];
  const localTier = save.ownedHouses?.[save.town] ?? 1;
  const nextTier = HOUSE_TIERS.find((h) => h.tier === localTier + 1) || null;

  const activateSpot = (sp: RoomSpot) => {
    if (sp.id === 'bed') onSleepHome();
    else if (sp.id === 'workbench') onOpenAlchemy();
    else if (sp.id === 'wardrobe') onOpenInventory();
    else if (sp.id === 'door') onGoTown();
  };

  useEffect(() => {
    const onKD = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      keysRef.current[k] = true;
      if (k === 'f' || k === 'enter') {
        const p = posRef.current;
        const hit = ROOM_SPOTS.find((s) => Math.hypot(s.x - p.x, s.z - p.z) <= s.radius);
        if (hit) activateSpot(hit);
      }
    };
    const onKU = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = false;
    };
    window.addEventListener('keydown', onKD);
    window.addEventListener('keyup', onKU);
    return () => {
      window.removeEventListener('keydown', onKD);
      window.removeEventListener('keyup', onKU);
    };
  });

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#191326');

    const aspect = el.clientWidth / Math.max(1, el.clientHeight);
    const frustumSize = 8.4;
    const camera = new THREE.OrthographicCamera(
      (-frustumSize * aspect) / 2,
      (frustumSize * aspect) / 2,
      frustumSize / 2,
      -frustumSize / 2,
      0.1,
      60
    );
    camera.position.set(0, 8.2, 9.6);
    camera.lookAt(0, 0.4, -0.2);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(el.clientWidth, el.clientHeight);
    renderer.shadowMap.enabled = true;
    el.innerHTML = '';
    el.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight('#ffe9c4', '#2e1f3d', 1.25));
    const lamp = new THREE.PointLight('#ffca7a', 3.4, 16);
    lamp.position.set(0, 4.2, -1.0);
    scene.add(lamp);

    // Cozy Wooden Plank Floor
    const floorCanvas = document.createElement('canvas');
    floorCanvas.width = 128;
    floorCanvas.height = 128;
    const fctx = floorCanvas.getContext('2d')!;
    fctx.fillStyle = '#8b623f';
    fctx.fillRect(0, 0, 128, 128);
    fctx.fillStyle = '#755031';
    for (let y = 0; y < 128; y += 16) fctx.fillRect(0, y, 128, 2);
    const floorTex = new THREE.CanvasTexture(floorCanvas);
    floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping;
    floorTex.repeat.set(5, 4);
    floorTex.colorSpace = THREE.SRGBColorSpace;

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(10.5, 7.6),
      new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.85 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    // Warm Violet-Gold Carpet Rug with Gold Trim
    const rugBorder = new THREE.Mesh(
      new THREE.PlaneGeometry(4.64, 3.24),
      new THREE.MeshStandardMaterial({ color: '#d4af37', roughness: 0.75 })
    );
    rugBorder.rotation.x = -Math.PI / 2;
    rugBorder.position.set(0, 0.012, 0.1);
    scene.add(rugBorder);
    const rug = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 3.0),
      new THREE.MeshStandardMaterial({ color: '#4c2c7a', roughness: 0.9 })
    );
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(0, 0.018, 0.1);
    scene.add(rug);

    // Hand-Painted Cozy Home Backdrop Wall (reusing home_room.webp!)
    const backWallTex = new THREE.TextureLoader().load('./assets/backgrounds/home_room.webp');
    backWallTex.colorSpace = THREE.SRGBColorSpace;
    const backWall = new THREE.Mesh(
      new THREE.PlaneGeometry(11.4, 5.0),
      new THREE.MeshStandardMaterial({ map: backWallTex, roughness: 0.9 })
    );
    backWall.position.set(0, 2.4, -3.75);
    scene.add(backWall);

    // Side Walls
    const sideMat = new THREE.MeshStandardMaterial({ color: '#3b2844', roughness: 0.92 });
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 4.8, 7.8), sideMat);
    leftWall.position.set(-5.25, 2.4, 0);
    scene.add(leftWall);
    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 4.8, 7.8), sideMat);
    rightWall.position.set(5.25, 2.4, 0);
    scene.add(rightWall);

    // Interactive Floor Beacons + Clean Floating Labels for Bed / Workbench / Wardrobe / Exit Door
    for (const sp of ROOM_SPOTS) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.42, 0.58, 24),
        new THREE.MeshBasicMaterial({
          color: sp.id === 'door' ? '#34D399' : '#FACC15',
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.8,
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(sp.x, 0.03, sp.z);
      scene.add(ring);

      const lc = document.createElement('canvas');
      lc.width = 256;
      lc.height = 56;
      const lctx = lc.getContext('2d')!;
      lctx.fillStyle = 'rgba(15, 11, 30, 0.86)';
      lctx.beginPath();
      lctx.roundRect(8, 8, 240, 40, 12);
      lctx.fill();
      lctx.strokeStyle = sp.id === 'door' ? '#34D399' : '#FACC15';
      lctx.lineWidth = 2.5;
      lctx.stroke();
      lctx.font = 'bold 20px sans-serif';
      lctx.fillStyle = '#FEF08A';
      lctx.textAlign = 'center';
      lctx.textBaseline = 'middle';
      lctx.fillText(`${sp.icon} ${sp.label[locale].split(/[（(→]/)[0].trim()}`, 128, 28);
      const ltex = new THREE.CanvasTexture(lc);
      ltex.colorSpace = THREE.SRGBColorSpace;
      const lSp = new THREE.Sprite(new THREE.SpriteMaterial({ map: ltex, transparent: true }));
      if (sp.id === 'door') {
        lSp.scale.set(1.75, 0.38, 1);
        lSp.position.set(sp.x, 0.45, sp.z + 0.45);
      } else {
        lSp.scale.set(2.15, 0.46, 1);
        lSp.position.set(sp.x, 1.35, sp.z - 0.1);
      }
      scene.add(lSp);
    }

    // REAL Cyber Pantheon Chosen Character 8-Dir Sprite (Gemini / Claude / ChatGPT / DeepSeek)!
    const heroTex = new THREE.TextureLoader().load(`./assets/sprites/apostles/${save.apostle}_8dir.png`);
    heroTex.colorSpace = THREE.SRGBColorSpace;
    heroTex.magFilter = THREE.NearestFilter;
    heroTex.minFilter = THREE.NearestFilter;
    heroTex.repeat.set(0.25, 0.125);
    heroTex.offset.set(0, 0.875);
    const heroSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: heroTex, transparent: true }));
    heroSprite.scale.set(1.75, 1.75, 1);
    scene.add(heroSprite);

    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.45, 20),
      new THREE.MeshBasicMaterial({ color: '#090614', transparent: true, opacity: 0.4 })
    );
    shadow.rotation.x = -Math.PI / 2;
    scene.add(shadow);

    // Click-to-Walk inside Home
    const raycaster = new THREE.Raycaster();
    const ptr = new THREE.Vector2();
    const onPD = (e: PointerEvent) => {
      const r = renderer.domElement.getBoundingClientRect();
      ptr.x = ((e.clientX - r.left) / r.width) * 2 - 1;
      ptr.y = -((e.clientY - r.top) / r.height) * 2 + 1;
      raycaster.setFromCamera(ptr, camera);
      const hits = raycaster.intersectObject(floor);
      if (hits.length > 0) {
        targetRef.current = {
          x: Math.max(-4.4, Math.min(4.4, hits[0].point.x)),
          z: Math.max(-2.9, Math.min(3.2, hits[0].point.z)),
        };
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPD);

    const onResize = () => {
      if (!el) return;
      const a = el.clientWidth / Math.max(1, el.clientHeight);
      camera.left = (-frustumSize * a) / 2;
      camera.right = (frustumSize * a) / 2;
      camera.top = frustumSize / 2;
      camera.bottom = -frustumSize / 2;
      camera.updateProjectionMatrix();
      renderer.setSize(el.clientWidth, el.clientHeight);
    };
    window.addEventListener('resize', onResize);

    let raf = 0;
    let last = performance.now();
    let walkAnim = 0;
    let lastSync = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      let vx = 0;
      let vz = 0;
      if (keysRef.current['w'] || keysRef.current['arrowup']) vz -= 1;
      if (keysRef.current['s'] || keysRef.current['arrowdown']) vz += 1;
      if (keysRef.current['a'] || keysRef.current['arrowleft']) vx -= 1;
      if (keysRef.current['d'] || keysRef.current['arrowright']) vx += 1;

      if (vx !== 0 || vz !== 0) {
        targetRef.current = null;
      } else if (targetRef.current) {
        const dx = targetRef.current.x - posRef.current.x;
        const dz = targetRef.current.z - posRef.current.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.2) {
          vx = dx / dist;
          vz = dz / dist;
        } else {
          targetRef.current = null;
        }
      }

      if (Math.hypot(vx, vz) > 0.05) {
        const len = Math.hypot(vx, vz);
        const speed = keysRef.current['shift'] ? 5.8 : 3.8;
        posRef.current.x = Math.max(-4.4, Math.min(4.4, posRef.current.x + (vx / len) * speed * dt));
        posRef.current.z = Math.max(-2.9, Math.min(3.2, posRef.current.z + (vz / len) * speed * dt));
        walkAnim += dt * 8.5;
        const col = Math.floor(walkAnim) % 4;
        const ang = Math.atan2(vz, vx);
        const dirRow = ((Math.round(ang / (Math.PI / 4)) + 6) % 8);
        heroTex.offset.set(col * 0.25, 1 - (dirRow + 1) * 0.125);
      }

      heroSprite.position.set(posRef.current.x, 0.85, posRef.current.z);
      shadow.position.set(posRef.current.x, 0.02, posRef.current.z);

      renderer.render(scene, camera);

      if (now - lastSync > 120) {
        lastSync = now;
        const hit = ROOM_SPOTS.find((s) => Math.hypot(s.x - posRef.current.x, s.z - posRef.current.z) <= s.radius) || null;
        setNearSpot((prev) => (prev?.id === hit?.id ? prev : hit));
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPD);
      renderer.dispose();
    };
  }, [save.apostle, locale]);

  return (
    <section className="hd2d-town-stage" data-testid="home-screen">
      <div ref={mountRef} className="hd2d-canvas-host" />

      {/* Top-Left Cozy Home Status */}
      <div className="hd2d-hud-topleft">
        <div className="hd2d-portrait-card">
          <img
            src={`./assets/portraits/${save.apostle}.webp`}
            alt={t.apostleNames[save.apostle]}
            className="hd2d-portrait-img"
          />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: '0.86rem', color: '#FEF08A' }}>
              🏡 {save.playerName} の自宅 · {t.townNames[townDef.id]}
            </div>
            <div style={{ fontSize: '0.75rem', color: '#CBD5E1', marginTop: 2 }}>
              WASD / 點擊地板走動 · 走到前門踏出城鎮！
            </div>
          </div>
        </div>
      </div>

      {/* Top-Right Quick Home Actions */}
      <div className="hd2d-quick-bar">
        <button type="button" className="btn-gold-xs" data-testid="go-town-btn" onClick={onGoTown}>
          <Compass size={13} /> 踏出家門逛城鎮
        </button>
        <button type="button" className="btn-glass-xs" data-testid="home-rest-btn" onClick={onSleepHome}>
          <BedDouble size={13} /> 睡覺至 09:00 AM
        </button>
        <button type="button" className="btn-glass-xs" onClick={onOpenAlchemy}>
          <FlaskConical size={13} /> 鍊金工作台
        </button>
        {nextTier && (
          <button type="button" className="btn-glass-xs" onClick={onBuyOrUpgradeHouse}>
            <HomeIcon size={13} /> 升級房屋 ({nextTier.cost}G)
          </button>
        )}
        <button type="button" className="btn-glass-xs" onClick={onOpenQuests}>
          <ScrollText size={13} /> 任務
        </button>
        <button type="button" className="btn-glass-xs" onClick={onOpenCg}>
          <ImageIcon size={13} /> 畫冊 ({save.unlockedCgs.length}/4)
        </button>
      </div>

      {/* Proximity [F] Interact Prompt */}
      {nearSpot && (
        <div className="hd2d-interact-pill" data-testid="home-interact-prompt">
          <button type="button" className="btn-gold-lg" onClick={() => activateSpot(nearSpot)}>
            <MapPin size={16} />
            <span>[F] {nearSpot.icon} {nearSpot.label[locale]}</span>
          </button>
        </div>
      )}

      {toast && <div className="stage-toast">{toast}</div>}
    </section>
  );
};
