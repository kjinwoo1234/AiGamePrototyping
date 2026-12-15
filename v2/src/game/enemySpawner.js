import { CONFIG } from '../config.js';
import { Enemy } from './enemy.js';
import { events } from './events.js';
import { debugFlags } from './debugFlags.js';

// 일정 간격으로 아레나 가장자리에 적을 만든다.
export class EnemySpawner {
  constructor(session) {
    this.session = session;
    this.timer = 0;
  }

  update(dt) {
    if (debugFlags.noSpawn) return;
    this.timer += dt;
    if (this.timer < CONFIG.enemy.spawnInterval) return;
    this.timer = 0;
    if (this.session.enemies.length < CONFIG.enemy.maxCount) this.spawn();
  }

  spawn() {
    const half = this.session.arenaSize / 2 - CONFIG.enemy.spawnMargin;
    // 네 변 중 한 곳의 임의 위치
    const t = (Math.random() * 2 - 1) * half;
    const side = Math.floor(Math.random() * 4);
    const [x, z] = [[t, -half], [t, half], [-half, t], [half, t]][side];
    const enemy = new Enemy(this.session.world, x, z);
    this.session.enemies.push(enemy);
    events.emit('enemySpawned', enemy);
    return enemy;
  }
}
