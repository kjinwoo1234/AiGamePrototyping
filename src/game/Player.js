// 플레이어: 이동, 시점, 체력, 연사 간격. three를 import하지 않는다.
import { CONFIG } from '../config.js';

const DEG = Math.PI / 180;

export class Player {
  constructor(physics) {
    this.physics = physics;
    this.body = null;
  }

  spawn() {
    const c = CONFIG.player;
    if (this.body) this.physics.removeBody(this.body);
    ({ body: this.body, collider: this.collider } = this.physics.createCapsule(
      c.spawnX, c.spawnZ, c.height, c.radius, { type: 'player', player: this },
    ));
    this.height = c.height;
    this.yaw = 0; // 라디안. 0이면 -Z(방 안쪽)를 본다
    this.pitch = 0;
    this.health = c.health;
    this.state = 'alive'; // 'alive' | 'dead'
    this.fireTimer = 0;
    this.speed = 0; // 현재 이동 속도 (m/s)
  }

  get position() {
    return this.body.translation();
  }

  get eye() {
    const p = this.position;
    return { x: p.x, y: p.y - this.height / 2 + CONFIG.player.eyeHeight, z: p.z };
  }

  // 바라보는 방향 (단위 벡터)
  get aimDir() {
    const cp = Math.cos(this.pitch);
    return { x: -Math.sin(this.yaw) * cp, y: Math.sin(this.pitch), z: -Math.cos(this.yaw) * cp };
  }

  look(dx, dy) {
    const s = CONFIG.player.lookSensitivity * DEG;
    const max = CONFIG.player.maxPitch * DEG;
    this.yaw -= dx * s;
    this.pitch = Math.max(-max, Math.min(max, this.pitch - dy * s));
  }

  update(dt, axis) {
    this.fireTimer -= dt;
    if (this.state !== 'alive' || dt <= 0) {
      this.speed = 0;
      return;
    }
    const sin = Math.sin(this.yaw);
    const cos = Math.cos(this.yaw);
    let x = -sin * axis.forward + cos * axis.right;
    let z = -cos * axis.forward - sin * axis.right;
    const len = Math.hypot(x, z);
    if (len > 0) {
      x /= len;
      z /= len;
    }
    const step = CONFIG.player.moveSpeed * dt;
    this.physics.move(this.body, this.collider, x * step, z * step);
    this.speed = len > 0 ? CONFIG.player.moveSpeed : 0;
  }

  // 쏠 수 있으면 true를 돌려주고 연사 간격을 다시 센다
  tryFire() {
    if (this.state !== 'alive' || this.fireTimer > 0) return false;
    this.fireTimer = CONFIG.player.fireInterval;
    return true;
  }

  takeDamage(amount) {
    this.health = Math.max(0, this.health - amount);
    if (this.health === 0) this.state = 'dead';
  }
}
