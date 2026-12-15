// 시작점: 초기화와 게임 루프
import Stats from 'stats-gl';
import { CONFIG } from './config.js';
import { on } from './game/events.js';
import { PhysicsWorld } from './game/PhysicsWorld.js';
import { Input } from './game/Input.js';
import { Game } from './game/Game.js';
import { loadAssets } from './view/assets.js';
import { SceneView } from './view/SceneView.js';
import { LevelView } from './view/LevelView.js';
import { WeaponView } from './view/WeaponView.js';
import { EnemyView } from './view/EnemyView.js';
import { HitFX } from './view/HitFX.js';
import { CameraFX } from './view/CameraFX.js';
import { TimeFX } from './view/TimeFX.js';
import { SoundFX } from './view/SoundFX.js';
import { Hud } from './ui/Hud.js';
import { ColliderView } from './debug/ColliderView.js';
import { createDebugPanel } from './debug/DebugPanel.js';

const [physics, assets] = await Promise.all([PhysicsWorld.create(), loadAssets()]);
const view = new SceneView(document.body);
const input = new Input();
const game = new Game(physics);

const level = new LevelView(view.scene, assets);
const weapon = new WeaponView(view.camera, assets, view.envMap);
const enemyView = new EnemyView(view.scene, assets);
enemyView.build(game.enemies);
const hitFX = new HitFX(view.scene);
const cameraFX = new CameraFX();
const timeFX = new TimeFX();
const sound = new SoundFX(view.camera, view.scene);
const colliders = new ColliderView(view.scene);

// 마우스 잠금: 자동 확인(테스트) 중에는 요청하지 않는다
const canvas = view.renderer.domElement;
const lockPointer = () => {
  if (!navigator.webdriver) canvas.requestPointerLock()?.catch?.(() => {});
};
const startGame = () => {
  sound.unlock();
  game.start();
  input.enabled = true;
  lockPointer();
};
const hud = new Hud({
  onStart: startGame,
  onResume: () => {
    game.paused = false;
    hud.setPaused(false);
    lockPointer();
  },
  project: (p) => view.project(p),
});
// 게임 중에 마우스 잠금이 풀리면 (Esc) 일시정지
document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement || game.state !== 'playing') return;
  game.paused = true;
  hud.setPaused(true);
});
on('gameOver', () => {
  input.enabled = false;
  document.exitPointerLock?.();
});

const stats = new Stats({ trackGPU: true });
document.body.appendChild(stats.dom);
stats.init(view.renderer);

const status = { state: '', health: 0, enemiesLeft: 0, speed: 0, time: 0 };
createDebugPanel({
  cheats: {
    '무적': [game.cheats, 'invincible'],
    '적 사격 끄기': [game.cheats, 'enemiesHoldFire'],
  },
  cheatActions: {
    '체력 가득': () => { game.player.health = CONFIG.player.health; },
    '바로 승리': () => game.end(true),
    '바로 패배': () => game.end(false),
    '다시 시작': startGame,
  },
  status,
  statusNames: { state: '게임 상태', health: '체력', enemiesLeft: '남은 적', speed: '이동 속도', time: '경과 시간' },
});

// 자동 확인(테스트)용 입력과 상태 읽기
window.__test = {
  look: (dx, dy) => input.look(dx, dy),
  state: () => ({
    state: game.state,
    health: game.player.health,
    enemiesLeft: game.enemiesLeft,
    position: { ...game.player.position },
    yaw: game.player.yaw,
    enemies: game.enemies.map((e) => ({ state: e.state, health: e.health, position: { ...e.position } })),
  }),
  // i번째 적의 가슴을 바로 바라본다
  aimAt: (i) => {
    const p = game.player;
    const e = game.enemies[i];
    const from = p.eye;
    const to = e.position;
    const dx = to.x - from.x;
    const dz = to.z - from.z;
    p.yaw = Math.atan2(-dx, -dz);
    p.pitch = Math.atan2(to.y - from.y, Math.hypot(dx, dz));
  },
};

let last = performance.now();
view.renderer.setAnimationLoop((now) => {
  const realDt = Math.min((now - last) / 1000, CONFIG.world.maxStep) * CONFIG.debug.timeScale;
  last = now;
  const dt = realDt * timeFX.update(realDt); // 히트스톱·슬로모션이 들어간 게임 시간

  game.update(dt, input);
  cameraFX.update(realDt);
  view.update(game.player, cameraFX);
  level.update();
  weapon.update(realDt, game.player);
  enemyView.update(dt, game.player.eye);
  hitFX.update(dt);
  hud.update(realDt, game);
  colliders.update(physics.world, CONFIG.debug.showColliders);
  view.render(realDt);
  stats.update();

  Object.assign(status, {
    state: game.paused ? 'paused' : game.state,
    health: game.player.health,
    enemiesLeft: game.enemiesLeft,
    speed: game.player.speed,
    time: Number(game.time.toFixed(1)),
  });
});
