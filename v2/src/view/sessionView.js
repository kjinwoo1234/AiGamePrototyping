import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { debugFlags } from '../game/debugFlags.js';

// 한 판의 메시들. GameSession의 값을 읽어 메시를 따라가게 한다.
// 모델(glb)이 아직 없어서 기본 도형으로 대신한다.
export class SessionView {
  constructor(scene, session) {
    this.scene = scene;
    this.session = session;
    this.root = new THREE.Group();
    scene.add(this.root);

    this.groundMat = new THREE.MeshStandardMaterial();
    this.wallMat = new THREE.MeshStandardMaterial();
    this.playerMat = new THREE.MeshStandardMaterial();
    this.enemyMat = new THREE.MeshStandardMaterial();
    this.createArena();

    const { radius, height } = session.player;
    this.playerMesh = this.shadowed(new THREE.Mesh(new THREE.CapsuleGeometry(radius, height - radius * 2, 8, 16), this.playerMat));
    // 바라보는 방향 표시 (코)
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.15, 0.3), this.playerMat);
    nose.position.set(0, height * 0.25, radius);
    this.playerMesh.add(nose);
    this.root.add(this.playerMesh);

    this.enemyGeo = new THREE.SphereGeometry(CONFIG.enemy.body.radius, 20, 12);
    this.enemyMeshes = new Map(); // enemy.id → mesh

    // Rapier 충돌체 표시
    this.colliderLines = new THREE.LineSegments(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ vertexColors: true, depthTest: false }),
    );
    this.colliderLines.renderOrder = 1;
    this.colliderLines.frustumCulled = false;
    this.root.add(this.colliderLines);
  }

  shadowed(mesh) {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  createArena() {
    const size = this.session.arenaSize;
    const h = CONFIG.arena.wallHeight;
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(size, size), this.groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.root.add(ground);
    const grid = new THREE.GridHelper(size, size, 0x000000, 0x000000);
    grid.material.opacity = 0.15;
    grid.material.transparent = true;
    this.root.add(grid);
    for (const [x, z, w, d] of [
      [0, -size / 2, size, 0.2],
      [0, size / 2, size, 0.2],
      [-size / 2, 0, 0.2, size],
      [size / 2, 0, 0.2, size],
    ]) {
      const wall = this.shadowed(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), this.wallMat));
      wall.position.set(x, h / 2, z);
      this.root.add(wall);
    }
  }

  update() {
    const { player, enemies, world } = this.session;
    this.groundMat.color.set(CONFIG.arena.groundColor);
    this.wallMat.color.set(CONFIG.arena.wallColor);
    this.enemyMat.color.set(CONFIG.enemy.color);

    // 맞은 뒤 무적 동안 깜빡인다
    const blink = player.invincibleLeft > 0 && Math.floor(player.invincibleLeft * 10) % 2 === 0;
    this.playerMat.color.set(blink || player.state === 'dead' ? CONFIG.player.hitColor : CONFIG.player.color);
    const p = player.position;
    this.playerMesh.position.set(p.x, p.y, p.z);
    this.playerMesh.rotation.y = Math.atan2(player.faceX, player.faceZ);

    // 적 메시: 새로 생긴 적은 만들고, 사라진 적은 지운다
    const alive = new Set();
    for (const e of enemies) {
      alive.add(e.id);
      let mesh = this.enemyMeshes.get(e.id);
      if (!mesh) {
        mesh = this.shadowed(new THREE.Mesh(this.enemyGeo, this.enemyMat));
        this.enemyMeshes.set(e.id, mesh);
        this.root.add(mesh);
      }
      const q = e.position;
      mesh.position.set(q.x, q.y, q.z);
    }
    for (const [id, mesh] of this.enemyMeshes) {
      if (alive.has(id)) continue;
      this.root.remove(mesh);
      this.enemyMeshes.delete(id);
    }

    this.colliderLines.visible = debugFlags.showColliders;
    if (debugFlags.showColliders) {
      const { vertices, colors } = world.debugRender();
      const g = this.colliderLines.geometry;
      g.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
      g.setAttribute('color', new THREE.BufferAttribute(colors, 4));
    }
  }

  dispose() {
    this.scene.remove(this.root);
    this.root.traverse((o) => {
      o.geometry?.dispose();
      o.material?.dispose?.();
    });
  }
}
