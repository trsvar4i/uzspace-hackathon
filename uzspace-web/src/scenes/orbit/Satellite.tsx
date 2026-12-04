import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { foilBumpTexture, louverTexture, solarCellTexture } from './textures';
import type { OrbitCtl } from './ctl';

const SAT_Z = -1.2;
const dragPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -SAT_Z);
const tmp = new THREE.Vector3();
const aim = new THREE.Vector3();

type V3 = [number, number, number];
const WING_SEG = 3, SEG_W = 0.64, SEG_GAP = 0.05, SEG_D = 0.92, BOOM_END = 0.86;

/** Спутник ДЗЗ: корпус в золотой фольге, трёхсекционные панели на штангах, антенна на кардане, объектив с блендой. */
export function Satellite({ ctl }: { ctl: OrbitCtl }) {
  const root = useRef<THREE.Group>(null);
  const sway = useRef<THREE.Group>(null);
  const sensor = useRef<THREE.Group>(null);
  const dish = useRef<THREE.Group>(null);
  const wingL = useRef<THREE.Group>(null);
  const wingR = useRef<THREE.Group>(null);
  const led = useRef<THREE.MeshBasicMaterial>(null);
  const strobe = useRef<THREE.MeshBasicMaterial>(null);
  const pos = useRef(new THREE.Vector2(ctl.sat.x, ctl.sat.y));
  const goal = useRef(new THREE.Vector2(ctl.sat.x, ctl.sat.y));
  const grab = useRef(new THREE.Vector2());

  const m = useMemo(() => {
    const bump = foilBumpTexture(), louver = louverTexture(), cells = solarCellTexture();
    return {
      bump, louver, cells,
      foil: new THREE.MeshPhysicalMaterial({ color: '#d2a640', metalness: 1, roughness: 0.34, bumpMap: bump, bumpScale: 2.2, envMapIntensity: 1.25 }),
      alu: new THREE.MeshStandardMaterial({ color: '#c6cdd7', metalness: 0.95, roughness: 0.32, envMapIntensity: 1.1 }),
      black: new THREE.MeshStandardMaterial({ color: '#0c0e12', metalness: 0.55, roughness: 0.55 }),
      carbon: new THREE.MeshStandardMaterial({ color: '#15181d', metalness: 0.4, roughness: 0.45 }),
      white: new THREE.MeshStandardMaterial({ map: louver, metalness: 0.25, roughness: 0.5 }),
      glass: new THREE.MeshPhysicalMaterial({ color: '#04070c', metalness: 1, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.6 }),
      cell: new THREE.MeshPhysicalMaterial({ map: cells, metalness: 0.75, roughness: 0.22, clearcoat: 0.9, clearcoatRoughness: 0.12, envMapIntensity: 1.5 }),
      back: new THREE.MeshStandardMaterial({ color: '#cfd4da', metalness: 0.2, roughness: 0.6 }),
      gold: new THREE.MeshStandardMaterial({ color: '#b98d33', metalness: 1, roughness: 0.3 }),
      dishMat: new THREE.MeshPhysicalMaterial({ color: '#eef1f5', metalness: 0.85, roughness: 0.26, side: THREE.DoubleSide, envMapIntensity: 1.3 }),
    };
  }, []);
  useEffect(() => () => { Object.values(m).forEach((x) => (x as { dispose?: () => void }).dispose?.()); }, [m]);

  const busGeo = useMemo(() => new RoundedBoxGeometry(0.9, 0.78, 0.9, 5, 0.05), []);
  const segGeo = useMemo(() => new THREE.BoxGeometry(SEG_W, 0.02, SEG_D), []);
  const cellGeo = useMemo(() => new THREE.PlaneGeometry(SEG_W - 0.05, SEG_D - 0.05), []);

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime, r = root.current; if (!r) return;
    pos.current.lerp(goal.current, Math.min(1, dt * (ctl.sat.dragging ? 14 : 5)));
    ctl.sat.x = pos.current.x; ctl.sat.y = pos.current.y;
    r.position.set(pos.current.x + Math.sin(t * 0.21) * 0.18 + ctl.pointer.x * 0.25, pos.current.y + Math.sin(t * 0.33) * 0.07 + ctl.pointer.y * 0.12, SAT_Z);
    if (sway.current) sway.current.rotation.set(0.34 + Math.sin(t * 0.4) * 0.03, -0.55 + Math.sin(t * 0.27) * 0.05, -0.26 + Math.sin(t * 0.31) * 0.025);
    const track = Math.sin(t * 0.25) * 0.06;
    if (wingL.current) wingL.current.rotation.x = track; if (wingR.current) wingR.current.rotation.x = -track * 0.8;
    r.updateWorldMatrix(true, true);
    aim.copy(ctl.beacon.tashkent);
    if (sensor.current) { sensor.current.getWorldPosition(ctl.satWorld); sensor.current.lookAt(aim); }
    dish.current?.lookAt(aim);
    if (led.current) led.current.color.set('#ff6b57').multiplyScalar(0.4 + 2.2 * (Math.sin(t * 2.2) > 0.2 ? 1 : 0));
    if (strobe.current) strobe.current.color.set('#ffffff').multiplyScalar(Math.sin(t * 1.3) > 0.94 ? 6 : 0.15);
  });

  const down = (e: any) => {
    e.stopPropagation(); (e.target as Element).setPointerCapture?.(e.pointerId);
    ctl.sat.dragging = true; document.body.style.cursor = 'grabbing';
    if (e.ray.intersectPlane(dragPlane, tmp)) grab.current.set(tmp.x - goal.current.x, tmp.y - goal.current.y);
  };
  const move = (e: any) => {
    if (!ctl.sat.dragging) return;
    if (e.ray.intersectPlane(dragPlane, tmp)) goal.current.set(THREE.MathUtils.clamp(tmp.x - grab.current.x, -6.4, 6.4), THREE.MathUtils.clamp(tmp.y - grab.current.y, 0.7, 3.7));
  };
  const up = () => { ctl.sat.dragging = false; document.body.style.cursor = ''; };

  /** Одно крыло: привод, ферма из двух штанг с распорками и три секции панелей с шарнирами. */
  const wing = (side: 1 | -1, ref: React.RefObject<THREE.Group | null>) => (
    <group ref={ref} position={[side * 0.45, 0, 0]}>
      <mesh position={[side * 0.08, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={m.alu}><cylinderGeometry args={[0.07, 0.07, 0.16, 20]} /></mesh>
      {[-0.2, 0.2].map((z) => <mesh key={z} position={[side * 0.46, -0.012, z]} rotation={[0, 0, Math.PI / 2]} material={m.carbon}><cylinderGeometry args={[0.012, 0.012, 0.76, 8]} /></mesh>)}
      {[0.22, 0.44, 0.66].map((x) => <mesh key={x} position={[side * x, -0.012, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.carbon}><cylinderGeometry args={[0.007, 0.007, 0.4, 6]} /></mesh>)}
      {Array.from({ length: WING_SEG }, (_, k) => {
        const cx = side * (BOOM_END - 0.45 + SEG_W / 2 + 0.05 + k * (SEG_W + SEG_GAP));
        return (
          <group key={k} position={[cx, 0, 0]}>
            <mesh geometry={segGeo} material={m.back} />
            <mesh geometry={cellGeo} material={m.cell} position={[0, 0.0112, 0]} rotation={[-Math.PI / 2, 0, 0]} />
            {[[-SEG_W / 2, 0], [SEG_W / 2, 0]].map(([x], h) => <mesh key={h} position={[x, 0, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.alu}><cylinderGeometry args={[0.012, 0.012, SEG_D * 0.96, 8]} /></mesh>)}
            {[-0.38, 0.38].map((z) => <mesh key={z} position={[0, 0.001, z]} material={m.alu}><boxGeometry args={[SEG_W, 0.022, 0.014]} /></mesh>)}
          </group>
        );
      })}
    </group>
  );

  return (
    <group ref={root} scale={0.95}>
      <mesh onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
        onPointerOver={() => { if (!ctl.sat.dragging) document.body.style.cursor = 'grab'; }} onPointerOut={() => { if (!ctl.sat.dragging) document.body.style.cursor = ''; }}>
        <sphereGeometry args={[2.8, 12, 12]} /><meshBasicMaterial visible={false} />
      </mesh>
      <group ref={sway}>
        {/* корпус */}
        <mesh geometry={busGeo} material={m.foil} />
        <mesh position={[0, 0.397, 0]} material={m.white}><boxGeometry args={[0.8, 0.014, 0.8]} /></mesh>
        {[0.456, -0.456].map((z) => <mesh key={z} position={[0, 0.02, z]} material={m.white}><boxGeometry args={[0.52, 0.42, 0.012]} /></mesh>)}
        <mesh position={[0, -0.395, 0]} material={m.carbon}><boxGeometry args={[0.84, 0.02, 0.84]} /></mesh>
        {/* технические панели на лицевой грани */}
        <mesh position={[0.18, -0.16, 0.458]} material={m.black}><boxGeometry args={[0.34, 0.2, 0.012]} /></mesh>
        <mesh position={[-0.22, -0.16, 0.458]} material={m.alu}><boxGeometry args={[0.18, 0.2, 0.012]} /></mesh>
        <mesh position={[-0.22, -0.16, 0.466]}><circleGeometry args={[0.028, 14]} /><meshBasicMaterial ref={led} color="#ff6b57" toneMapped={false} /></mesh>

        {/* солнечные панели */}
        {wing(-1, wingL)}
        {wing(1, wingR)}

        {/* верх: звёздные датчики, GPS, штыревая антенна с маяком */}
        {([[-0.24, 0.43, 0.22, 0.22], [0.08, 0.43, -0.26, -0.18]] as number[][]).map(([x, y, z, tilt], i) => (
          <group key={i} position={[x, y, z]} rotation={[tilt, 0, 0]}>
            <mesh position={[0, 0.07, 0]} material={m.black}><cylinderGeometry args={[0.055, 0.075, 0.14, 20, 1, true]} /></mesh>
            <mesh position={[0, 0.142, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.alu}><torusGeometry args={[0.055, 0.008, 8, 24]} /></mesh>
            <mesh position={[0, 0.03, 0]} material={m.glass}><cylinderGeometry args={[0.05, 0.05, 0.01, 18]} /></mesh>
          </group>
        ))}
        <mesh position={[0.26, 0.418, 0.24]} material={m.alu}><cylinderGeometry args={[0.06, 0.07, 0.03, 24]} /></mesh>
        <mesh position={[-0.32, 0.4, -0.3]} material={m.alu}><cylinderGeometry args={[0.025, 0.03, 0.03, 12]} /></mesh>
        <mesh position={[-0.32, 0.68, -0.3]} material={m.alu}><cylinderGeometry args={[0.005, 0.007, 0.56, 6]} /></mesh>
        <mesh position={[-0.32, 0.97, -0.3]}><sphereGeometry args={[0.022, 12, 12]} /><meshBasicMaterial ref={strobe} color="#ffffff" toneMapped={false} /></mesh>

        {/* антенна X-диапазона на кардане: наводится на цель */}
        <group position={[0.5, 0.3, 0.12]}>
          <mesh position={[0, 0.07, 0]} material={m.alu}><cylinderGeometry args={[0.022, 0.03, 0.14, 12]} /></mesh>
          <mesh position={[0, 0.15, 0]} rotation={[0, 0, Math.PI / 2]} material={m.alu}><cylinderGeometry args={[0.03, 0.03, 0.12, 12]} /></mesh>
          <group ref={dish} position={[0, 0.22, 0]}>
            <mesh rotation={[-Math.PI / 2, 0, 0]} material={m.dishMat}><sphereGeometry args={[0.3, 48, 14, 0, Math.PI * 2, 0, Math.PI * 0.4]} /></mesh>
            <mesh position={[0, 0, 0.082]} material={m.alu}><torusGeometry args={[0.19, 0.007, 8, 48]} /></mesh>
            {[0, 1, 2].map((i) => { const a = (i * Math.PI * 2) / 3 + 0.5; return <mesh key={i} position={[Math.cos(a) * 0.085, Math.sin(a) * 0.085, 0.2]} rotation={[Math.sin(a) * 0.5, -Math.cos(a) * 0.5, 0]} material={m.carbon}><cylinderGeometry args={[0.004, 0.004, 0.24, 5]} /></mesh>; })}
            <mesh position={[0, 0, 0.31]} rotation={[Math.PI / 2, 0, 0]} material={m.gold}><coneGeometry args={[0.032, 0.07, 14]} /></mesh>
          </group>
        </group>

        {/* штанга магнитометра */}
        <mesh position={[0, -0.12, -1.0]} rotation={[Math.PI / 2, 0, 0]} material={m.carbon}><cylinderGeometry args={[0.009, 0.009, 1.1, 6]} /></mesh>
        <mesh position={[0, -0.12, -1.57]} material={m.black}><boxGeometry args={[0.07, 0.05, 0.07]} /></mesh>

        {/* двигатели ориентации по углам */}
        {([[-1, -1], [1, -1], [-1, 1], [1, 1]] as [number, number][]).map(([sx, sz], i) => (
          <group key={i} position={[sx * 0.4, -0.37, sz * 0.4]} rotation={[sz * 0.5, 0, -sx * 0.5]}>
            <mesh position={[0, -0.035, 0]} material={m.black}><coneGeometry args={[0.04, 0.09, 14, 1, true]} /></mesh>
            <mesh position={[0, 0, 0]} material={m.gold}><torusGeometry args={[0.022, 0.006, 8, 16]} /></mesh>
          </group>
        ))}

        {/* оптический прибор: кардан и блендa; наводится на цель */}
        <group position={[0, -0.4, 0]}>
          <mesh position={[0.17, -0.04, 0]} material={m.alu}><boxGeometry args={[0.03, 0.1, 0.1]} /></mesh>
          <mesh position={[-0.17, -0.04, 0]} material={m.alu}><boxGeometry args={[0.03, 0.1, 0.1]} /></mesh>
          <group ref={sensor} position={[0, -0.09, 0]}>
            <mesh position={[0, 0, 0.3]} rotation={[Math.PI / 2, 0, 0]} material={m.carbon}><cylinderGeometry args={[0.15, 0.17, 0.6, 32]} /></mesh>
            <mesh position={[0, 0, 0.62]} rotation={[0, 0, 0]} material={m.black}><cylinderGeometry args={[0.2, 0.2, 0.012, 32]} /></mesh>
            <mesh position={[0, 0, 0.6]} rotation={[Math.PI / 2, 0, 0]} material={m.alu}><torusGeometry args={[0.2, 0.012, 10, 48]} /></mesh>
            <mesh position={[0, 0, 0.56]} rotation={[Math.PI / 2, 0, 0]} material={m.black}><cylinderGeometry args={[0.18, 0.18, 0.1, 32, 1, true]} /></mesh>
            <mesh position={[0, 0, 0.43]} material={m.glass}><circleGeometry args={[0.155, 40]} /></mesh>
            <mesh position={[0, 0, 0.428]}><torusGeometry args={[0.155, 0.006, 8, 48]} /><meshBasicMaterial color="#7cc4fa" toneMapped={false} /></mesh>
          </group>
        </group>
      </group>
    </group>
  );
}
