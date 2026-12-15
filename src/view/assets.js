// 모델과 텍스처를 한 번에 불러온다. 출처는 CREDITS.md
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const texLoader = new THREE.TextureLoader();

// Poly Haven PBR 텍스처: diff(색), nor_gl(법선), arm(AO·거칠기·금속)
function loadPbr(name) {
  const load = (suffix, srgb) => {
    const t = texLoader.load(`textures/${name}_${suffix}_1k.jpg`);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const arm = load('arm', false);
  return new THREE.MeshStandardMaterial({
    map: load('diff', true),
    normalMap: load('nor_gl', false),
    aoMap: arm,
    roughnessMap: arm,
    metalnessMap: arm,
    metalness: 1,
    roughness: 1,
  });
}

export async function loadAssets() {
  const gltf = new GLTFLoader();
  const [pistol, barrel, robot] = await Promise.all([
    gltf.loadAsync('models/service_pistol.glb'),
    gltf.loadAsync('models/Barrel_01.glb'),
    gltf.loadAsync('models/RobotExpressive.glb'),
  ]);
  return {
    floorMaterial: loadPbr('metal_plate'),
    wallMaterial: loadPbr('blue_metal_plate'),
    pistol,
    barrel,
    robot,
  };
}
