import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { BEACONS, CENTER, EARTH_R, REGION, basisAt, llToVec, type BeaconId } from './geo';
import { EARTH_C, MAP_TARGET, SUN_POS, type OrbitCtl } from './ctl';
import { makeRegionTexture, makeWorldTexture } from './world';

const earthVert = /* glsl */ `
varying vec3 vLocal; varying vec3 vWN; varying vec3 vWP;
void main() {
  vLocal = normalize(position);
  vWN = normalize(mat3(modelMatrix) * normal);
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWP = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

const noiseLib = /* glsl */ `
float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm(vec3 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * noise(p); p *= 2.03; a *= 0.5; } return s; }`;

const earthFrag = /* glsl */ `
precision highp float;
varying vec3 vLocal; varying vec3 vWN; varying vec3 vWP;
uniform vec3 uSun; uniform sampler2D uWorld; uniform vec3 uCities[1];
${noiseLib}
void main() {
  vec3 n = normalize(vWN);
  vec3 view = normalize(cameraPosition - vWP);
  float lam = dot(n, uSun);
  float day = smoothstep(-0.10, 0.42, lam);

  float lon = atan(vLocal.x, vLocal.z);
  float lat = asin(clamp(vLocal.y, -1.0, 1.0));
  vec2 uv = vec2(lon / 6.2831853 + 0.5, lat / 3.1415926 + 0.5);
  vec4 w = texture2D(uWorld, uv);
  float land = smoothstep(0.35, 0.65, w.r);
  float border = w.g;

  // Океан: глубокий синий, на мелководье у берега светлее
  vec3 oceanDeep = mix(vec3(0.004, 0.012, 0.03), vec3(0.015, 0.075, 0.17), day);
  vec3 oceanShallow = mix(vec3(0.006, 0.02, 0.05), vec3(0.04, 0.17, 0.27), day);
  float coast = smoothstep(0.0, 0.5, w.r) * (1.0 - land);
  vec3 ocean = mix(oceanDeep, oceanShallow, coast * 1.5);

  // Суша: степь и пустыня Центральной Азии, зелёные пояса, ледяные шапки
  float f = fbm(vLocal * 7.0);
  float absLat = abs(lat) * 57.29578;
  vec3 steppe = mix(vec3(0.20, 0.23, 0.13), vec3(0.40, 0.34, 0.20), f);
  vec3 green = mix(vec3(0.07, 0.16, 0.08), vec3(0.14, 0.25, 0.12), f);
  vec3 groundDay = mix(green, steppe, smoothstep(0.25, 0.65, fbm(vLocal * 2.4 + 5.0)));
  groundDay = mix(groundDay, vec3(0.82, 0.86, 0.9), smoothstep(62.0, 74.0, absLat));
  vec3 ground = mix(vec3(0.012, 0.018, 0.02), groundDay, day);
  vec3 col = mix(ocean, ground, land);

  // Блик солнца на воде
  vec3 r = reflect(-uSun, n);
  float glint = pow(max(dot(r, view), 0.0), 90.0) * (1.0 - land) * day;
  col += vec3(1.0, 0.85, 0.6) * glint * 1.4;

  // Границы стран едва заметны
  col += vec3(0.75, 0.85, 0.95) * border * 0.07 * (0.4 + day);

  // Огни городов на ночной стороне (только над сушей)
  float night = 1.0 - smoothstep(-0.05, 0.25, lam);
  float cluster = smoothstep(0.55, 0.75, fbm(vLocal * 9.0 + 11.0));
  float dots = smoothstep(0.78, 0.9, noise(vLocal * 110.0)) * cluster * land;
  float d0 = acos(clamp(dot(vLocal, normalize(uCities[0])), -1.0, 1.0));
  float hot = exp(-d0 * d0 * 9000.0);
  col += vec3(1.0, 0.72, 0.38) * (dots * 0.9 + hot * 1.6) * night;

  // Терминатор и ореол по краю диска
  float band = exp(-pow(lam / 0.10, 2.0));
  col += vec3(1.0, 0.45, 0.18) * band * 0.2;
  float rim = pow(1.0 - max(dot(view, n), 0.0), 3.0);
  col += vec3(0.20, 0.55, 0.9) * rim * (0.25 + 0.75 * day) * 0.8;

  gl_FragColor = vec4(col, 1.0);
}`;

const cloudFrag = /* glsl */ `
precision highp float;
varying vec3 vLocal; varying vec3 vWN; varying vec3 vWP;
uniform vec3 uSun; uniform float uTime;
${noiseLib}
void main() {
  vec3 n = normalize(vWN);
  float lam = dot(n, uSun);
  float day = smoothstep(-0.1, 0.35, lam);
  vec3 p = vLocal * 3.6 + vec3(uTime * 0.004, 0.0, uTime * 0.002);
  float c = fbm(p) * 0.75 + fbm(p * 2.6) * 0.25;
  float a = smoothstep(0.52, 0.74, c) * 0.62;
  vec3 col = mix(vec3(0.03, 0.05, 0.08), vec3(0.95, 0.97, 1.0), 0.25 + 0.75 * clamp(lam * 0.9 + 0.35, 0.0, 1.0));
  gl_FragColor = vec4(col, a * (0.15 + 0.85 * day));
}`;

const atmoFrag = /* glsl */ `
varying vec3 vWN; varying vec3 vWP;
uniform vec3 uSun;
void main() {
  vec3 n = normalize(vWN);
  vec3 view = normalize(cameraPosition - vWP);
  float facing = dot(-n, view);
  float edge = pow(clamp(1.0 - facing, 0.0, 1.0), 2.6);
  float sunSide = clamp(dot(normalize(-n), uSun) * 0.5 + 0.5, 0.0, 1.0);
  vec3 azure = vec3(0.18, 0.55, 0.95);
  vec3 warm = vec3(1.0, 0.55, 0.22);
  vec3 col = mix(azure, warm, pow(sunSide, 5.0));
  gl_FragColor = vec4(col * edge * (0.45 + 0.9 * sunSide), edge * 0.9);
}`;

/** Поворот Земли: центр карты региона оказывается в нужной точке кадра, север — вверх. */
function earthQuaternion(): THREE.Quaternion {
  const { E, N, U } = basisAt(CENTER.lat, CENTER.lon);
  const L = new THREE.Matrix4().makeBasis(E, N, U);
  const d0 = MAP_TARGET.clone().sub(EARTH_C).normalize();
  const Nw = new THREE.Vector3(0, 1, 0).sub(d0.clone().multiplyScalar(d0.y)).normalize();
  const Ew = new THREE.Vector3().crossVectors(Nw, d0);
  const W = new THREE.Matrix4().makeBasis(Ew, Nw, d0);
  return new THREE.Quaternion().setFromRotationMatrix(W.multiply(L.clone().transpose()));
}

function Beacon({ id, ctl }: { id: BeaconId; ctl: OrbitCtl }) {
  const b = BEACONS.find((x) => x.id === id)!;
  const group = useRef<THREE.Group>(null);
  const ring = useRef<THREE.Mesh>(null);
  const ringMat = useRef<THREE.MeshBasicMaterial>(null);
  const quat = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), llToVec(b.lat, b.lon, 1).normalize()), [b]);
  const pos = useMemo(() => llToVec(b.lat, b.lon, EARTH_R * 1.0012), [b]);

  useFrame(({ clock }) => {
    const g = group.current; if (!g) return;
    g.getWorldPosition(ctl.beacon[id]);
    const r = ring.current;
    if (r && ringMat.current) { const t = (clock.elapsedTime * 0.42) % 1; r.scale.setScalar(0.8 + t * 2.8); ringMat.current.opacity = 0.7 * (1 - t); }
  });

  return (
    <group position={pos} quaternion={quat}>
      <group ref={group} scale={1.15}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.13, 24]} /><meshBasicMaterial color="#ff6b57" transparent opacity={0.95} /></mesh>
        <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}><ringGeometry args={[0.16, 0.2, 40]} /><meshBasicMaterial ref={ringMat} color="#ff6b57" transparent depthWrite={false} blending={THREE.AdditiveBlending} /></mesh>
        <mesh position={[0, 0.17, 0]}><cylinderGeometry args={[0.012, 0.012, 0.34, 6]} /><meshBasicMaterial color="#ffffff" /></mesh>
        <mesh position={[0, 0.42, 0]}><cylinderGeometry args={[0.1, 0.1, 0.2, 20]} /><meshStandardMaterial color="#fca5a5" metalness={0.7} roughness={0.3} /></mesh>
        <mesh position={[0, 0.521, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.052, 20]} /><meshBasicMaterial color="#ffffff" /></mesh>
      </group>
    </group>
  );
}

export function Earth({ ctl }: { ctl: OrbitCtl }) {
  const quat = useMemo(earthQuaternion, []);
  const world = useMemo(makeWorldTexture, []);
  const region = useMemo(makeRegionTexture, []);
  useEffect(() => () => { world.dispose(); region.dispose(); }, [world, region]);
  const sunDir = useMemo(() => SUN_POS.clone().sub(EARTH_C).normalize(), []);
  const cities = useMemo(() => BEACONS.map((b) => llToVec(b.lat, b.lon, 1)), []);
  const cloudMat = useRef<THREE.ShaderMaterial>(null);
  useFrame(({ clock }) => { if (cloudMat.current) cloudMat.current.uniforms.uTime.value = clock.elapsedTime; });

  const patch = useMemo(() => {
    const SX = 96, SY = 56, pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let j = 0; j <= SY; j++) for (let i = 0; i <= SX; i++) {
      const u = i / SX, v = j / SY;
      const lon = REGION.lonW + (REGION.lonE - REGION.lonW) * u, lat = REGION.latN - (REGION.latN - REGION.latS) * v;
      const p = llToVec(lat, lon, EARTH_R * 1.001);
      pos.push(p.x, p.y, p.z); uv.push(u, 1 - v);
    }
    for (let j = 0; j < SY; j++) for (let i = 0; i < SX; i++) { const a = j * (SX + 1) + i; idx.push(a, a + 1, a + SX + 1, a + 1, a + SX + 2, a + SX + 1); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    return g;
  }, []);

  return (
    <group position={EARTH_C} quaternion={quat}>
      <mesh>
        <sphereGeometry args={[EARTH_R, 192, 192]} />
        <shaderMaterial vertexShader={earthVert} fragmentShader={earthFrag} uniforms={{ uSun: { value: sunDir }, uWorld: { value: world }, uCities: { value: cities } }} />
      </mesh>
      <mesh geometry={patch} renderOrder={1}>
        <meshBasicMaterial map={region} transparent depthWrite={false} toneMapped={false} side={THREE.DoubleSide} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} />
      </mesh>
      <mesh scale={1.007} renderOrder={2}>
        <sphereGeometry args={[EARTH_R, 96, 96]} />
        <shaderMaterial ref={cloudMat} vertexShader={earthVert} fragmentShader={cloudFrag} uniforms={{ uSun: { value: sunDir }, uTime: { value: 0 } }} transparent depthWrite={false} />
      </mesh>
      <mesh scale={1.035}>
        <sphereGeometry args={[EARTH_R, 96, 96]} />
        <shaderMaterial vertexShader={earthVert} fragmentShader={atmoFrag} uniforms={{ uSun: { value: sunDir } }} side={THREE.BackSide} transparent blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      {BEACONS.map((b) => <Beacon key={b.id} id={b.id} ctl={ctl} />)}
    </group>
  );
}
