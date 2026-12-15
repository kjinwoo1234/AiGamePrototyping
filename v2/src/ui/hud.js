import './ui.css';
import { events } from '../game/events.js';

const $ = (id) => document.getElementById(id);

// 시작 화면, HUD, 결과 화면. 게임 이벤트를 받아 바뀐다.
export class Hud {
  constructor({ onStart, onRestart }) {
    $('start-button').onclick = onStart;
    $('restart-button').onclick = onRestart;

    events.on('gameStart', () => {
      $('start-screen').classList.add('hidden');
      $('result-screen').classList.add('hidden');
      $('hud').classList.remove('hidden');
    });
    events.on('playerHit', () => {
      $('hud').classList.remove('flash');
      void $('hud').offsetWidth; // 애니메이션 다시 시작
      $('hud').classList.add('flash');
    });
    events.on('gameOver', ({ result, kills }) => {
      $('result-title').textContent = result === 'won' ? `승리! 처치 ${kills}` : `패배… 처치 ${kills}`;
      $('result-screen').classList.remove('hidden');
    });
  }

  update(session) {
    $('hud-hp').textContent = Math.max(0, session.player.hp);
    $('hud-time').textContent = session.timeLeft.toFixed(1);
    $('hud-kills').textContent = session.kills;
  }
}
