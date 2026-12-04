import { useEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import { Earth } from './Earth';
import { Moon, Stars, Sun } from './Sky';
import { Satellite } from './Satellite';
import { Beam } from './Beam';
import type { OrbitCtl } from './ctl';
import type { BeaconId } from './geo';
import { makeEnvironment } from './env';

/** Отражения на металле и стекле спутника. */
function Environment() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const tex = makeEnvironment(gl);
    scene.environment = tex; scene.environmentIntensity = 0.95;
    return () => { scene.environment = null; tex.dispose(); };
  }, [gl, scene]);
  return null;
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const LABEL_IDS: BeaconId[] = ['tashkent'];
// Подписи разнесены, чтобы не накладывались: справа, слева и справа-выше
const LABEL_SHIFT: Record<BeaconId, string> = { tashkent: 'translate(14px, -70%)' };

/** Камера: лёгкий параллакс от мыши, наклон к карте при прокрутке и подлёт к Ташкенту. */
function Rig({ ctl, onLowFps }: { ctl: OrbitCtl; onLowFps?: () => void }) {
  const sm = useRef({ x: 0, y: 0 });
  const look = useRef(new THREE.Vector3());
  const pos = useRef(new THREE.Vector3());
  const tmp = useRef(new THREE.Vector3());
  const fps = useRef({ n: 0, t: 0, done: false });

  useFrame(({ camera, size }, dt) => {
    const c = camera as THREE.PerspectiveCamera;
    const f = fps.current; f.n += 1; f.t += dt;
    if (!f.done && f.n >= 150) { f.done = true; if (f.n / f.t < 24) onLowFps?.(); }

    sm.current.x += (ctl.pointer.x - sm.current.x) * Math.min(1, dt * 2.5);
    sm.current.y += (ctl.pointer.y - sm.current.y) * Math.min(1, dt * 2.5);
    const aspect = size.width / size.height, s = ctl.scroll, d = ease(Math.min(1, ctl.dive));
    const baseFov = aspect < 0.9 ? 66 : aspect < 1.4 ? 52 : 40;
    pos.current.set(sm.current.x * 0.45, 0.5 + sm.current.y * 0.25 - s * 3.1, 12 - s * 3.4);
    look.current.set(sm.current.x * 0.15, 0.2 - s * 2.3 + (aspect < 0.9 ? 2.3 : 0), 0); // на узком экране сцена ниже, текст сверху
    if (d > 0) {
      const t = ctl.beacon.tashkent;
      tmp.current.set(t.x + 0.25, t.y + 1.15, t.z + 3.1);
      pos.current.lerp(tmp.current, d);
      look.current.lerp(t, d);
    }
    c.position.copy(pos.current);
    c.lookAt(look.current);
    c.fov = baseFov - d * 16;
    c.updateProjectionMatrix();

    // Подписи маяков: проекция мировых координат на экран, без setState
    for (const id of LABEL_IDS) {
      const el = ctl.labels[id]; if (!el) continue;
      tmp.current.copy(ctl.beacon[id]); tmp.current.y += 0.62;
      tmp.current.project(c);
      const visible = tmp.current.z < 1 && d < 0.6 && s < 0.7;
      el.style.opacity = visible ? '1' : '0';
      const sx = (tmp.current.x * 0.5 + 0.5) * size.width, left = sx > size.width - 190; // подпись уходит влево, если не помещается справа
      el.style.transform = `translate3d(${sx.toFixed(1)}px, ${((-tmp.current.y * 0.5 + 0.5) * size.height).toFixed(1)}px, 0) ${left ? 'translate(calc(-100% - 14px), -70%)' : LABEL_SHIFT[id]}`;
    }
  });
  return null;
}

export default function OrbitScene({ ctl, onLowFps, onReady }: { ctl: OrbitCtl; onLowFps?: () => void; onReady?: () => void }) {
  useEffect(() => {
    const move = (e: PointerEvent) => { ctl.pointer.x = (e.clientX / window.innerWidth) * 2 - 1; ctl.pointer.y = -((e.clientY / window.innerHeight) * 2 - 1); };
    window.addEventListener('pointermove', move);
    return () => window.removeEventListener('pointermove', move);
  }, [ctl]);

  return (
    <Canvas dpr={[1, 1.6]} camera={{ fov: 40, near: 0.1, far: 220, position: [0, 0.5, 12] }} gl={{ antialias: false, powerPreference: 'high-performance' }}
      onCreated={({ scene }) => { scene.background = new THREE.Color('#04070d'); onReady?.(); }} aria-hidden>
      <Environment />
      <ambientLight intensity={0.12} color="#7ab6ee" />
      <directionalLight position={[-6, 5, 10]} intensity={1.5} color="#ffe3c2" />
      <directionalLight position={[-9, 1, -30]} intensity={2.4} color="#ffb877" />
      <pointLight position={[2, -3, 6]} intensity={8} distance={20} color="#4aa3e8" />
      <Stars ctl={ctl} />
      <Sun ctl={ctl} />
      <Moon />
      <Earth ctl={ctl} />
      <Beam ctl={ctl} />
      <Satellite ctl={ctl} />
      <Rig ctl={ctl} onLowFps={onLowFps} />
      <EffectComposer multisampling={4}>
        <Bloom intensity={0.95} luminanceThreshold={0.82} luminanceSmoothing={0.3} mipmapBlur />
        <Vignette offset={0.3} darkness={0.6} />
      </EffectComposer>
    </Canvas>
  );
}
