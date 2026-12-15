// 게임 진행: 시작, 사격 판정, 승리·패배. three를 import하지 않는다.
// 상태: 'ready'(시작 화면) | 'playing' | 'won' | 'lost'
// 이벤트: gameStart, playerShot, enemyHit, bulletImpact, enemyKilled, enemyShot, playerHit, gameOver
import { CONFIG } from '../config.js';
import { emit } from './events.js';
import { Player } from './Player.js';
import { Enemy } from './Enemy.js';

const SIGHT_MARGIN = 0.5; // 시야 확인 광선을 목표보다 조금 더 길게 쏜다 (m)
const MISS_SPREAD = 1.2; // 빗나간 적 총알이 플레이어 옆으로 벗어나는 폭 (m)

function normalize(v) {
  const len = Math.hypot(v.x, v.y, v.z) || 1;
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

export class Game {
  constructor(physics) {
    this.physics = physics;
    this.player = new Player(physics);
    this.enemies = [];
    this.state = 'ready';
    this.paused = false;
    this.cheats = { invincible: false, enemiesHoldFire: false };
    this.reset();
  }

  // 레벨, 플레이어, 적을 CONFIG 값으로 새로 만든다
  reset() {
    this.physics.buildLevel();
    this.player.spawn();
    for (const e of this.enemies) e.dispose();
    this.enemies = CONFIG.enemy.routes.map((route, i) => new Enemy(this.physics, route, i));
    this.time = 0;
    this.physics.step(CONFIG.world.maxStep); // 새 충돌체가 레이캐스트에 잡히게 한 번 진행
    emit('gameReset', { game: this });
  }

  start() {
    if (this.state !== 'ready') this.reset();
    this.state = 'playing';
    this.paused = false;
    emit('gameStart', { game: this });
  }

  get enemiesLeft() {
    return this.enemies.filter((e) => e.alive).length;
  }

  update(dt, input) {
    const look = input.consumeLook();
    const fire = input.consumeFire();
    if (this.state !== 'playing' || this.paused) return;

    this.player.look(look.x, look.y);
    this.player.update(dt, input.moveAxis);
    if (fire && this.player.tryFire()) this.playerFire();
    for (const e of this.enemies) e.update(dt, this);
    this.physics.step(dt);
    this.time += dt;

    if (this.enemiesLeft === 0) this.end(true);
    else if (this.player.state === 'dead') this.end(false);
  }

  end(win) {
    if (this.state !== 'playing') return;
    this.state = win ? 'won' : 'lost';
    emit('gameOver', { win, time: this.time });
  }

  playerFire() {
    const origin = this.player.eye;
    const dir = this.player.aimDir;
    const hit = this.physics.raycast(origin, dir, CONFIG.player.range, this.player.collider);
    emit('playerShot', { origin, dir, hitPoint: hit?.point });
    if (!hit) return;
    const enemy = hit.owner?.type === 'enemy' ? hit.owner.enemy : null;
    if (enemy?.alive) {
      const damage = CONFIG.player.damage;
      enemy.takeDamage(damage);
      emit('enemyHit', { enemy, point: hit.point, normal: hit.normal, damage, killed: !enemy.alive });
      if (!enemy.alive) emit('enemyKilled', { enemy, position: enemy.position });
    } else {
      emit('bulletImpact', { point: hit.point, normal: hit.normal });
    }
  }

  // 적의 눈에서 플레이어 눈까지 막힌 것이 없으면 true
  canSee(enemy) {
    if (this.player.state !== 'alive') return false;
    const from = enemy.eye;
    const to = this.player.eye;
    const d = { x: to.x - from.x, y: to.y - from.y, z: to.z - from.z };
    const dist = Math.hypot(d.x, d.y, d.z);
    const hit = this.physics.raycast(from, normalize(d), dist + SIGHT_MARGIN, enemy.collider);
    return hit?.owner?.type === 'player';
  }

  enemyFire(enemy) {
    if (this.cheats.enemiesHoldFire) return;
    const c = CONFIG.enemy;
    const from = enemy.eye;
    const target = this.player.eye;
    const dist = Math.hypot(target.x - from.x, target.z - from.z);
    const t = Math.min(1, dist / c.farDistance);
    const chance = c.hitChanceNear + (c.hitChanceFar - c.hitChanceNear) * t;
    const hits = Math.random() < chance && this.canSee(enemy);

    let to = target;
    if (!hits) {
      // 빗나가면 플레이어 옆을 지나 벽이나 바닥에 맞는다
      const aim = {
        x: target.x + (Math.random() - 0.5) * MISS_SPREAD * 2,
        y: target.y + (Math.random() - 0.5) * MISS_SPREAD,
        z: target.z + (Math.random() - 0.5) * MISS_SPREAD * 2,
      };
      const dir = normalize({ x: aim.x - from.x, y: aim.y - from.y, z: aim.z - from.z });
      const wall = this.physics.raycast(from, dir, CONFIG.player.range, enemy.collider);
      to = wall && wall.owner?.type !== 'player' ? wall.point : aim;
      if (wall && wall.owner?.type === 'level') emit('bulletImpact', { point: wall.point, normal: wall.normal, fromEnemy: true });
    }
    emit('enemyShot', { enemy, from, to, hits });

    if (hits && !this.cheats.invincible) {
      this.player.takeDamage(c.damage);
      emit('playerHit', { damage: c.damage, from, health: this.player.health });
    }
  }
}
