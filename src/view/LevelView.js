// 우주 기지 방: 바닥, 벽, 천장, 엄폐물, 드럼통, 조명. CONFIG.level로 만들고 다시 시작할 때 새로 만든다.
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { on } from '../game/events.js';

const DEG = Math.PI / 180;

// 상자의 각 면 UV를 실제 크기(m)에 맞춰 늘려서 무늬 크기가 어디서나 같게 한다
function tiledBox(w, h, d) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.getAttribute('uv');
  const tile = CONFIG.level.tileSize;
  const faces = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; // +x, -x, +y, -y, +z, -z
  faces.forEach(([su, sv], f) => {
    for (let i = f * 4; i < f * 4 + 4; i++) uv.setXY(i, uv.getX(i) * su / tile, uv.getY(i) * sv / tile);
  });
  return g;
}

export class LevelView {
  constructor(scene, assets) {
    this.scene = scene;
    this.assets = assets;
    this.group = new THREE.Group();
    scene.add(this.group);
    this.lampMaterial = new THREE.MeshStandardMaterial({ color: 0x000000 });
    this.accentMaterial = new THREE.MeshStandardMaterial({ color: 0x000000 });
    this.stripMaterial = new THREE.MeshStandardMaterial({ color: 0x000000 });
    this.build();
    on('gameReset', () => this.build());
  }

  build() {
    for (const child of [...this.group.children]) {
      child.traverse((o) => { if (o.isMesh && !o.userData.shared) o.geometry.dispose(); });
      if (child.isLight) child.dispose();
    }
    this.group.clear();
    this.lamps = [];

    const L = CONFIG.level;
    const { floorMaterial, wallMaterial } = this.assets;
    const add = (mesh, x, y, z) => {
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.group.add(mesh);
      return mesh;
    };
    const hw = L.width / 2;
    const hd = L.depth / 2;
    const thin = L.stripHeight;

    add(new THREE.Mesh(tiledBox(L.width, thin, L.depth), floorMaterial), 0, -thin / 2, 0);
    add(new THREE.Mesh(tiledBox(L.width, thin, L.depth), floorMaterial), 0, L.wallHeight + thin / 2, 0);
    add(new THREE.Mesh(tiledBox(thin, L.wallHeight, L.depth), wallMaterial), -hw - thin / 2, L.wallHeight / 2, 0);
    add(new THREE.Mesh(tiledBox(thin, L.wallHeight, L.depth), wallMaterial), hw + thin / 2, L.wallHeight / 2, 0);
    add(new THREE.Mesh(tiledBox(L.width, L.wallHeight, thin), wallMaterial), 0, L.wallHeight / 2, -hd - thin / 2);
    add(new THREE.Mesh(tiledBox(L.width, L.wallHeight, thin), wallMaterial), 0, L.wallHeight / 2, hd + thin / 2);

    for (const c of L.covers) add(new THREE.Mesh(tiledBox(c.w, c.h, c.d), wallMaterial), c.x, c.h / 2, c.z);

    // 드럼통: 모델을 설정한 높이에 맞춰 키운다
    const barrelSrc = this.assets.barrel.scene;
    const size = new THREE.Box3().setFromObject(barrelSrc).getSize(new THREE.Vector3());
    for (const b of L.barrels) {
      const barrel = barrelSrc.clone();
      barrel.scale.setScalar(L.barrelHeight / size.y);
      barrel.traverse((o) => {
        if (!o.isMesh) return;
        o.castShadow = o.receiveShadow = true;
        o.userData.shared = true; // 모델 지오메트리는 드럼통끼리 같이 쓰므로 지우지 않는다
      });
      barrel.position.set(b.x, 0, b.z);
      this.group.add(barrel);
    }

    // 천장 조명: 빛나는 기구 + 그림자를 만드는 스포트라이트
    for (const p of L.lamps) {
      add(new THREE.Mesh(new THREE.BoxGeometry(L.lampLength, thin, L.lampLength / 4), this.lampMaterial),
        p.x, L.wallHeight - thin, p.z).castShadow = false;
      const lamp = new THREE.SpotLight();
      lamp.castShadow = true;
      lamp.position.set(p.x, CONFIG.light.lampHeight, p.z);
      lamp.target.position.set(p.x, 0, p.z);
      this.group.add(lamp, lamp.target);
      this.lamps.push(lamp);
    }

    // 벽의 경고등과 벽 아래 띠 조명 (빛 번짐으로 빛나 보이는 면)
    const wallPos = (side, at, inset) => ({
      left: [-hw + inset, at, Math.PI / 2],
      right: [hw - inset, at, -Math.PI / 2],
      back: [at, -hd + inset, 0],
      front: [at, hd - inset, Math.PI],
    })[side];
    for (const a of L.accents) {
      const [x, z, ry] = wallPos(a.side, a.at, thin);
      const m = add(new THREE.Mesh(new THREE.BoxGeometry(L.accentSize, L.accentSize / 3, thin), this.accentMaterial),
        x, L.accentHeight, z);
      m.rotation.y = ry;
      m.castShadow = false;
    }
    for (const [w, d, x, z] of [[thin, L.depth, -hw + thin, 0], [thin, L.depth, hw - thin, 0],
      [L.width, thin, 0, -hd + thin], [L.width, thin, 0, hd - thin]]) {
      add(new THREE.Mesh(new THREE.BoxGeometry(w, thin, d), this.stripMaterial), x, L.stripY, z).castShadow = false;
    }
  }

  // 조명 색과 세기는 매 프레임 CONFIG에서 읽는다
  update() {
    const l = CONFIG.light;
    for (const lamp of this.lamps) {
      lamp.color.set(l.lampColor);
      lamp.intensity = l.lampIntensity;
      lamp.distance = l.lampDistance;
      lamp.angle = l.lampAngle * DEG;
      lamp.penumbra = l.lampPenumbra;
      lamp.position.y = l.lampHeight;
      lamp.shadow.bias = l.shadowBias;
      if (lamp.shadow.mapSize.x !== CONFIG.render.shadowMapSize) {
        lamp.shadow.mapSize.setScalar(CONFIG.render.shadowMapSize);
        lamp.shadow.map?.dispose();
        lamp.shadow.map = null;
      }
    }
    this.lampMaterial.emissive.set(l.lampColor);
    this.lampMaterial.emissiveIntensity = l.lampGlow;
    this.accentMaterial.emissive.set(l.accentColor);
    this.accentMaterial.emissiveIntensity = l.accentIntensity;
    this.stripMaterial.emissive.set(l.stripColor);
    this.stripMaterial.emissiveIntensity = l.stripIntensity;
  }
}
