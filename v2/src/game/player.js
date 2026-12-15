import RAPIER from '@dimforge/rapier3d-compat';
import { CONFIG } from '../config.js';
import { input } from './input.js';
import { events } from './events.js';
import { debugFlags } from './debugFlags.js';

// 상태: 'idle' | 'move' | 'dash' | 'hit' | 'dead'
export class Player {
  constructor(world) {
    const { radius, height } = CONFIG.player.body;
    this.radius = radius;
    this.height = height;
    this.body = world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic().setTranslation(0, height / 2, 0).lockRotations(),
    );
    world.createCollider(RAPIER.ColliderDesc.capsule(height / 2 - radius, radius), this.body);

    this.hp = CONFIG.player.maxHp;
    this.state = 'idle';
    this.stateTime = 0; // 현재 상태가 된 뒤 지난 시간
    this.dashCooldownLeft = 0;
    this.invincibleLeft = 0;
    this.faceX = 0; // 바라보는 방향
    this.faceZ = 1;
  }

  get position() {
    return this.body.translation();
  }

  get speed() {
    const v = this.body.linvel();
    return Math.hypot(v.x, v.z);
  }

  setState(state) {
    this.state = state;
    this.stateTime = 0;
  }

  update(dt) {
    this.stateTime += dt;
    this.dashCooldownLeft = Math.max(0, this.dashCooldownLeft - dt);
    this.invincibleLeft = Math.max(0, this.invincibleLeft - dt);
    if (this.state === 'dead') {
      this.body.setLinvel({ x: 0, y: this.body.linvel().y, z: 0 }, true);
      return;
    }

    let x = input.moveX();
    let z = input.moveZ();
    const len = Math.hypot(x, z);
    if (len > 0) {
      x /= len;
      z /= len;
      this.faceX = x;
      this.faceZ = z;
    }

    if (input.consumeDash() && this.dashCooldownLeft === 0 && this.state !== 'dash') {
      this.setState('dash');
      this.dashCooldownLeft = CONFIG.player.dashCooldown;
      events.emit('playerDash');
    }

    if (this.state === 'dash' && this.stateTime >= CONFIG.player.dashTime) this.setState('idle');
    if (this.state === 'hit' && this.stateTime >= CONFIG.player.hitInvincibleTime) this.setState('idle');

    let vx, vz;
    if (this.state === 'dash') {
      vx = this.faceX * CONFIG.player.dashSpeed;
      vz = this.faceZ * CONFIG.player.dashSpeed;
    } else {
      vx = x * CONFIG.player.moveSpeed;
      vz = z * CONFIG.player.moveSpeed;
      if (this.state !== 'hit') this.setStateIfChanged(len > 0 ? 'move' : 'idle');
    }
    this.body.setLinvel({ x: vx, y: this.body.linvel().y, z: vz }, true);
  }

  setStateIfChanged(state) {
    if (this.state !== state) this.setState(state);
  }

  takeHit() {
    if (this.state === 'dead' || this.invincibleLeft > 0 || debugFlags.invincible) return;
    this.hp -= 1;
    this.invincibleLeft = CONFIG.player.hitInvincibleTime;
    this.setState(this.hp <= 0 ? 'dead' : 'hit');
    events.emit('playerHit', { hp: this.hp });
  }
}
