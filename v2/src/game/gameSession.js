import RAPIER from '@dimforge/rapier3d-compat';
import { CONFIG } from '../config.js';
import { Player } from './player.js';
import { EnemySpawner } from './enemySpawner.js';
import { events } from './events.js';

// 한 판. 물리 세계, 플레이어, 적, 남은 시간, 승패를 가진다.
// 상태: 'ready' | 'playing' | 'won' | 'lost'
export class GameSession {
  constructor() {
    this.world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
    this.arenaSize = CONFIG.arena.size;
    this.createArena();
    this.player = new Player(this.world);
    this.enemies = [];
    this.spawner = new EnemySpawner(this);
    this.timeLeft = CONFIG.game.timeLimit;
    this.kills = 0;
    this.state = 'ready';
  }

  createArena() {
    const half = this.arenaSize / 2;
    const h = CONFIG.arena.wallHeight;
    this.world.createCollider(RAPIER.ColliderDesc.cuboid(half, 0.1, half).setTranslation(0, -0.1, 0));
    for (const [x, z, hx, hz] of [
      [0, -half, half, 0.1],
      [0, half, half, 0.1],
      [-half, 0, 0.1, half],
      [half, 0, 0.1, half],
    ]) {
      this.world.createCollider(RAPIER.ColliderDesc.cuboid(hx, h / 2, hz).setTranslation(x, h / 2, z));
    }
  }

  start() {
    this.state = 'playing';
    events.emit('gameStart', this);
  }

  update(dt) {
    if (this.state !== 'playing') return;

    this.player.update(dt);
    this.spawner.update(dt);
    const target = this.player.position;
    for (const e of this.enemies) e.update(dt, target);

    this.world.timestep = dt;
    this.world.step();

    this.checkContacts();

    this.timeLeft = Math.max(0, this.timeLeft - dt);
    if (this.player.state === 'dead') this.end('lost');
    else if (this.timeLeft === 0) this.end('won');
  }

  // 대시 중에 닿은 적은 처치, 아니면 플레이어가 맞는다.
  checkContacts() {
    const p = this.player.position;
    for (const e of [...this.enemies]) {
      const q = e.position;
      if (Math.hypot(p.x - q.x, p.z - q.z) > this.player.radius + e.radius + 0.05) continue;
      if (this.player.state === 'dash') this.killEnemy(e);
      else this.player.takeHit();
    }
  }

  killEnemy(enemy) {
    this.enemies.splice(this.enemies.indexOf(enemy), 1);
    this.world.removeRigidBody(enemy.body);
    this.kills += 1;
    events.emit('enemyKilled', enemy);
  }

  end(result) {
    if (this.state !== 'playing') return;
    this.state = result;
    events.emit('gameOver', { result, kills: this.kills });
  }

  dispose() {
    this.world.free();
  }
}
