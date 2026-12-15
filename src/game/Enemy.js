// 적: 엄폐 지점 사이를 옮겨 다니며, 플레이어가 보이면 조준한 뒤 쏜다. three를 import하지 않는다.
// 상태: 'wait'(시작 대기) → 'aim'(조준) → 'cooldown'(쏜 뒤 쉼) → 'move'(다음 지점으로) … 'hit'(맞고 멈춤), 'dead'
import { CONFIG } from '../config.js';

const DEG = Math.PI / 180;
const ARRIVE_DISTANCE = 0.25; // 이 거리 안이면 도착으로 본다 (m)
const STUCK_TIME = 1.5; // 이만큼 거의 못 움직이면 도착으로 본다 (초)

export class Enemy {
  constructor(physics, route, index) {
    const c = CONFIG.enemy;
    this.physics = physics;
    this.index = index;
    this.route = route;
    this.spot = 0;
    this.height = c.height;
    ({ body: this.body, collider: this.collider } = physics.createCapsule(
      route[0].x, route[0].z, c.height, c.radius, { type: 'enemy', enemy: this },
    ));
    this.health = c.health;
    this.yaw = Math.PI; // 처음엔 플레이어 쪽(+Z)을 본다. 바라보는 방향 = (sin yaw, cos yaw)
    this.state = 'wait';
    this.timer = c.startDelay;
    this.shotsLeft = c.shotsPerPeek;
    this.lostTimer = 0;
    this.stuckTimer = 0;
    this.moving = false;
    this.aiming = false; // 조준선을 보여 줄지
  }

  get position() {
    return this.body ? this.body.translation() : this.deathPosition;
  }

  get eye() {
    const p = this.position;
    return { x: p.x, y: p.y - this.height / 2 + CONFIG.enemy.eyeHeight, z: p.z };
  }

  get alive() {
    return this.state !== 'dead';
  }

  // game: canSee(enemy), fire(enemy), player.position 을 쓴다
  update(dt, game) {
    this.moving = false;
    this.aiming = false;
    if (!this.alive || dt <= 0) return;
    const c = CONFIG.enemy;
    const sees = game.canSee(this);

    switch (this.state) {
      case 'wait':
      case 'hit':
        this.timer -= dt;
        if (this.timer <= 0) this.startAim();
        break;
      case 'aim':
        if (!sees) {
          this.lostTimer += dt;
          if (this.lostTimer >= c.lostSightTime) this.goToNextSpot();
          break;
        }
        this.lostTimer = 0;
        this.turnTo(game.player.position, dt);
        this.aiming = true;
        this.timer -= dt;
        if (this.timer <= 0) {
          game.enemyFire(this);
          this.shotsLeft--;
          this.state = 'cooldown';
          this.timer = c.fireCooldown;
        }
        break;
      case 'cooldown':
        this.turnTo(game.player.position, dt);
        this.timer -= dt;
        if (this.timer <= 0) {
          if (this.shotsLeft > 0) this.startAim();
          else this.goToNextSpot();
        }
        break;
      case 'move':
        this.moveToSpot(dt);
        break;
    }
  }

  startAim() {
    this.state = 'aim';
    this.timer = CONFIG.enemy.aimTime;
    this.lostTimer = 0;
  }

  goToNextSpot() {
    this.spot = (this.spot + 1 + Math.floor(Math.random() * (this.route.length - 1))) % this.route.length;
    this.state = 'move';
    this.stuckTimer = 0;
  }

  moveToSpot(dt) {
    const target = this.route[this.spot];
    const p = this.position;
    const dx = target.x - p.x;
    const dz = target.z - p.z;
    const dist = Math.hypot(dx, dz);
    const step = Math.min(dist, CONFIG.enemy.moveSpeed * dt);
    if (dist < ARRIVE_DISTANCE || this.stuckTimer > STUCK_TIME) {
      this.shotsLeft = CONFIG.enemy.shotsPerPeek;
      this.startAim();
      return;
    }
    this.physics.move(this.body, this.collider, (dx / dist) * step, (dz / dist) * step);
    this.turnTo(target, dt);
    this.moving = true;
    // 지난 프레임보다 거의 안 움직였으면 막힌 것으로 센다
    if (this.lastDist !== undefined && this.lastDist - dist < step * 0.2) this.stuckTimer += dt;
    else this.stuckTimer = 0;
    this.lastDist = dist;
  }

  turnTo(target, dt) {
    const p = this.position;
    const want = Math.atan2(target.x - p.x, target.z - p.z);
    let diff = want - this.yaw;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    const maxTurn = CONFIG.enemy.turnSpeed * DEG * dt;
    this.yaw += Math.max(-maxTurn, Math.min(maxTurn, diff));
  }

  takeDamage(amount) {
    if (!this.alive) return;
    this.health = Math.max(0, this.health - amount);
    if (this.health === 0) {
      this.state = 'dead';
      this.deathPosition = { ...this.body.translation() };
      this.physics.removeBody(this.body); // 쓰러진 적은 더 이상 총알을 막지 않는다
      this.body = null;
      return;
    }
    // 이동 중이 아니면 잠깐 멈췄다가 다시 조준한다
    if (this.state !== 'move') {
      this.state = 'hit';
      this.timer = CONFIG.enemy.hitStunTime;
    }
  }

  dispose() {
    if (this.body) this.physics.removeBody(this.body);
    this.body = null;
  }
}
