// 화면 UI: 조준점, 히트 마커, 체력 바, 남은 적, 피격 깜빡임, 데미지 숫자, 시작·결과·일시정지 화면.
// 이벤트를 받아 반응한다. three를 쓰지 않는다 (3D 위치는 project 함수로 화면 위치로 바꿔 받는다)
import './hud.css';
import { CONFIG } from '../config.js';
import { on } from '../game/events.js';

const LOW_HEALTH = 0.3; // 체력이 이 비율 아래면 체력 바를 붉게
const NUMBER_RISE = 40; // 데미지 숫자가 떠오르는 높이 (픽셀)
const SHAKE_PX = 6; // 체력 바 흔들림 폭 (픽셀)

function el(parent, className, html = '') {
  const e = document.createElement('div');
  e.className = className;
  e.innerHTML = html;
  parent.appendChild(e);
  return e;
}

export class Hud {
  // onStart: 시작·다시 하기 버튼, onResume: 일시정지 화면 클릭, project: 3D 위치 → 화면 위치
  constructor({ onStart, onResume, project }) {
    this.project = project;
    const root = el(document.body, 'hud');
    this.hurt = el(root, 'hurt');
    this.crosshair = el(root, 'crosshair', '<span></span><span></span><span></span><span></span>');
    this.hitmarker = el(root, 'hitmarker', '<span></span><span></span><span></span><span></span>');
    this.enemies = el(root, 'enemies');
    this.health = el(root, 'health',
      '<div class="health-label">체력</div><div class="health-text"></div><div class="health-bar"><div class="health-fill"></div></div>');
    this.healthFill = this.health.querySelector('.health-fill');
    this.healthText = this.health.querySelector('.health-text');
    this.numbers = el(root, '');

    this.start = el(root, 'overlay', `
      <h1>기지 탈환</h1>
      <p>우주 기지에 침입한 로봇 3대를 모두 처치하세요.<br>
      엄폐물 뒤에 숨었다가 빨간 조준선이 보이면 피하세요.</p>
      <p>WASD 이동 · 마우스 시점 · 왼쪽 클릭 사격 · Esc 일시정지</p>
      <button data-action="start">시작</button>`);
    this.result = el(root, 'overlay hud-hidden', `
      <h1></h1><p class="result-text"></p><button data-action="start">다시 하기</button>`);
    this.pause = el(root, 'overlay hud-hidden', '<h1>일시정지</h1><button data-action="resume">계속하기</button>');
    root.addEventListener('click', (e) => {
      const action = e.target.dataset?.action;
      if (action === 'start') onStart();
      if (action === 'resume') onResume();
    });

    this.hitTimer = 0;
    this.hurtTimer = 0;
    this.shakeTimer = 0;
    this.floating = [];

    on('enemyHit', (e) => this.onEnemyHit(e));
    on('playerHit', () => {
      if (!this.enabled) return;
      this.hurtTimer = CONFIG.feel.hurtFlashTime;
      this.shakeTimer = CONFIG.feel.healthShakeTime;
    });
    on('gameStart', () => this.showOnly(null));
    on('gameOver', ({ win, time }) => {
      const h1 = this.result.querySelector('h1');
      h1.textContent = win ? '임무 완료' : '임무 실패';
      h1.className = win ? '' : 'lost';
      this.result.querySelector('.result-text').textContent = win
        ? `걸린 시간 ${time.toFixed(1)}초`
        : '체력이 모두 떨어졌습니다';
      this.showOnly(this.result);
    });
  }

  get enabled() {
    return !CONFIG.debug.effectsOff;
  }

  showOnly(overlay) {
    for (const o of [this.start, this.result, this.pause]) o.classList.toggle('hud-hidden', o !== overlay);
  }

  setPaused(paused) {
    this.showOnly(paused ? this.pause : null);
  }

  onEnemyHit({ point, damage, killed }) {
    if (!this.enabled) return;
    this.hitTimer = CONFIG.feel.hitmarkerTime;
    this.hitmarker.classList.toggle('kill', killed);
    const pos = this.project(point);
    if (!pos) return;
    const n = el(this.numbers, `damage-number${killed ? ' kill' : ''}`, String(damage));
    this.floating.push({ el: n, x: pos.x, y: pos.y, age: 0 });
  }

  update(realDt, game) {
    const f = CONFIG.feel;
    const p = game.player;
    const ratio = p.health / CONFIG.player.health;
    this.healthFill.style.width = `${Math.max(0, ratio) * 100}%`;
    this.healthText.textContent = Math.ceil(p.health);
    this.health.classList.toggle('low', ratio < LOW_HEALTH);
    this.enemies.textContent = `남은 적 ${game.enemiesLeft} / ${game.enemies.length}`;

    this.hitTimer -= realDt;
    this.hitmarker.style.opacity = this.hitTimer > 0 ? this.hitTimer / f.hitmarkerTime : 0;

    this.hurtTimer -= realDt;
    this.hurt.style.opacity = this.hurtTimer > 0 ? this.hurtTimer / f.hurtFlashTime : 0;

    this.shakeTimer -= realDt;
    const shaking = this.shakeTimer > 0;
    this.health.classList.toggle('flash', shaking);
    this.health.style.transform = shaking
      ? `translate(${(Math.random() * 2 - 1) * SHAKE_PX}px, ${(Math.random() * 2 - 1) * SHAKE_PX}px)`
      : '';

    this.floating = this.floating.filter((n) => {
      n.age += realDt;
      const t = n.age / f.damageNumberTime;
      if (t >= 1 || !this.enabled) {
        n.el.remove();
        return false;
      }
      n.el.style.left = `${n.x}px`;
      n.el.style.top = `${n.y - t * NUMBER_RISE}px`;
      n.el.style.opacity = 1 - t * t;
      return true;
    });
  }
}
