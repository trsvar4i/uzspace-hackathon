import * as THREE from 'three';

/**
 * Карта окружения для отражений на металле: чёрный космос, яркая «софтбокс»-подсветка со стороны камеры,
 * синеватый отсвет Земли снизу и горячее пятно Солнца. Без неё металл и стекло выглядят матовым пластиком.
 */
export function makeEnvironment(gl: THREE.WebGLRenderer): THREE.Texture {
  const scene = new THREE.Scene();
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { uSun: { value: new THREE.Vector3(-0.2, 0.05, -1).normalize() }, uKey: { value: new THREE.Vector3(-0.55, 0.6, 0.6).normalize() }, uRim: { value: new THREE.Vector3(0.8, 0.2, 0.5).normalize() } },
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `
      varying vec3 vD; uniform vec3 uSun; uniform vec3 uKey; uniform vec3 uRim;
      void main() {
        vec3 d = normalize(vD);
        vec3 col = mix(vec3(0.10, 0.27, 0.52) * 0.9, vec3(0.006, 0.008, 0.02), smoothstep(-0.7, 0.35, d.y));
        col += vec3(12.0, 9.0, 6.0) * pow(max(dot(d, uSun), 0.0), 90.0) + vec3(1.4, 1.0, 0.7) * pow(max(dot(d, uSun), 0.0), 6.0);
        col += vec3(2.6, 2.5, 2.4) * pow(max(dot(d, uKey), 0.0), 14.0);
        col += vec3(0.5, 0.8, 1.4) * pow(max(dot(d, uRim), 0.0), 18.0);
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 48, 24), mat));
  const pmrem = new THREE.PMREMGenerator(gl);
  const tex = pmrem.fromScene(scene, 0.03, 0.1, 200).texture;
  pmrem.dispose(); mat.dispose();
  return tex;
}
