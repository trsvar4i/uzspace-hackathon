import { useMemo, useRef } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import type { OrbitCtl } from './ctl';

/** Локальная копия модели: положите файл в public/models/satellite.glb. */
export const LOCAL_MODEL_URL = '/models/satellite.glb';

export function TripoSatellite({ ctl, url = LOCAL_MODEL_URL }: { ctl: OrbitCtl; url?: string }) {
  const root = useRef<THREE.Group>(null);
  const loaded = useLoader(GLTFLoader, url, (loader) => {
    loader.setMeshoptDecoder(MeshoptDecoder);
  });
  const model = useMemo(() => {
    const clone = loaded.scene.clone(true);
    clone.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      object.castShadow = true;
      object.receiveShadow = true;
      if (object.material instanceof THREE.MeshStandardMaterial || object.material instanceof THREE.MeshPhysicalMaterial) {
        object.material.envMapIntensity = 1.2;
      }
    });
    const bounds = new THREE.Box3().setFromObject(clone);
    const size = bounds.getSize(new THREE.Vector3());
    const center = bounds.getCenter(new THREE.Vector3());
    clone.position.sub(center);
    const maxSize = Math.max(size.x, size.y, size.z) || 1;
    clone.scale.setScalar(1.9 / maxSize);
    return clone;
  }, [loaded.scene]);

  useFrame(() => {
    if (!root.current) return;
    root.current.position.set(ctl.sat.x, ctl.sat.y, -1.2);
    root.current.rotation.y += 0.0015;
    root.current.rotation.x = ctl.pointer.y * 0.08;
    root.current.rotation.z = -ctl.pointer.x * 0.08;
    ctl.satWorld.copy(root.current.position);
  });

  return <primitive ref={root} object={model} />;
}
