// 물리 세계: 레벨 충돌체, 캐릭터 이동, 레이캐스트. three를 import하지 않는다.
import RAPIER from '@dimforge/rapier3d-compat';
import { CONFIG } from '../config.js';

const CONTROLLER_OFFSET = 0.02; // 캐릭터가 벽과 띄우는 최소 간격 (m, 물리 엔진용 고정값)
const WALL_THICKNESS = 0.5;

export class PhysicsWorld {
  static async create() {
    await RAPIER.init();
    return new PhysicsWorld();
  }

  constructor() {
    this.world = new RAPIER.World({ x: 0, y: 0, z: 0 });
    this.controller = this.world.createCharacterController(CONTROLLER_OFFSET);
    this.owners = new Map(); // 충돌체 handle → { type: 'level' | 'player' | 'enemy', ... }
    this.levelBody = null;
  }

  // CONFIG.level로 바닥, 벽, 엄폐물, 드럼통 충돌체를 만든다
  buildLevel() {
    if (this.levelBody) this.removeBody(this.levelBody);
    const L = CONFIG.level;
    const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
    const box = (x, y, z, hx, hy, hz) => this.addCollider(
      RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z), body, { type: 'level' },
    );
    const hw = L.width / 2;
    const hd = L.depth / 2;
    const t = WALL_THICKNESS / 2;
    const hh = L.wallHeight / 2;
    box(0, -t, 0, hw + WALL_THICKNESS, t, hd + WALL_THICKNESS); // 바닥
    box(0, L.wallHeight + t, 0, hw + WALL_THICKNESS, t, hd + WALL_THICKNESS); // 천장
    box(-hw - t, hh, 0, t, hh, hd); // 왼쪽 벽
    box(hw + t, hh, 0, t, hh, hd); // 오른쪽 벽
    box(0, hh, -hd - t, hw, hh, t); // 안쪽 벽
    box(0, hh, hd + t, hw, hh, t); // 뒤쪽 벽
    for (const c of L.covers) box(c.x, c.h / 2, c.z, c.w / 2, c.h / 2, c.d / 2);
    for (const b of L.barrels) {
      this.addCollider(
        RAPIER.ColliderDesc.cylinder(L.barrelHeight / 2, L.barrelRadius).setTranslation(b.x, L.barrelHeight / 2, b.z),
        body, { type: 'level' },
      );
    }
    this.levelBody = body;
  }

  addCollider(desc, body, owner) {
    const collider = this.world.createCollider(desc, body);
    this.owners.set(collider.handle, owner);
    return collider;
  }

  // 서 있는 캡슐 캐릭터 (플레이어, 적). 몸 중심은 바닥에서 height/2 위
  createCapsule(x, z, height, radius, owner) {
    const body = this.world.createRigidBody(
      RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(x, height / 2, z),
    );
    const collider = this.addCollider(RAPIER.ColliderDesc.capsule(height / 2 - radius, radius), body, owner);
    return { body, collider };
  }

  removeBody(body) {
    for (let i = 0; i < body.numColliders(); i++) this.owners.delete(body.collider(i).handle);
    this.world.removeRigidBody(body);
  }

  // 벽에 막히면 미끄러지며 수평 이동한다
  move(body, collider, dx, dz) {
    this.controller.computeColliderMovement(collider, { x: dx, y: 0, z: dz });
    const m = this.controller.computedMovement();
    const p = body.translation();
    body.setNextKinematicTranslation({ x: p.x + m.x, y: p.y, z: p.z + m.z });
  }

  // origin에서 dir(단위 벡터) 방향으로 쏜다. 맞은 곳의 점, 법선, 거리, 주인을 돌려준다
  raycast(origin, dir, maxDist, excludeCollider) {
    const ray = new RAPIER.Ray(origin, dir);
    const hit = this.world.castRayAndGetNormal(ray, maxDist, true, undefined, undefined, excludeCollider);
    if (!hit) return null;
    const d = hit.timeOfImpact;
    return {
      point: { x: origin.x + dir.x * d, y: origin.y + dir.y * d, z: origin.z + dir.z * d },
      normal: hit.normal,
      distance: d,
      owner: this.owners.get(hit.collider.handle),
    };
  }

  step(dt) {
    if (dt <= 0) return;
    this.world.timestep = dt;
    this.world.step();
  }
}
