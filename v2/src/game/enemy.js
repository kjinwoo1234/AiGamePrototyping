import RAPIER from '@dimforge/rapier3d-compat';
import { CONFIG } from '../config.js';

let nextId = 1;

// 상태: 'chase' (플레이어를 향해 걷는다)
export class Enemy {
  constructor(world, x, z) {
    this.id = nextId++;
    this.radius = CONFIG.enemy.body.radius;
    this.state = 'chase';
    this.body = world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic().setTranslation(x, this.radius, z).lockRotations(),
    );
    world.createCollider(RAPIER.ColliderDesc.ball(this.radius), this.body);
  }

  get position() {
    return this.body.translation();
  }

  update(dt, target) {
    const p = this.position;
    const dx = target.x - p.x;
    const dz = target.z - p.z;
    const len = Math.hypot(dx, dz) || 1;
    const s = CONFIG.enemy.moveSpeed;
    this.body.setLinvel({ x: (dx / len) * s, y: this.body.linvel().y, z: (dz / len) * s }, true);
  }
}
