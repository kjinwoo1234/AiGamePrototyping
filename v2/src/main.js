// 시작점. 초기화와 게임 루프.
import RAPIER from '@dimforge/rapier3d-compat';
import { GameSession } from './game/gameSession.js';
import { debugFlags } from './game/debugFlags.js';
import { SceneView } from './view/sceneView.js';
import { SessionView } from './view/sessionView.js';
import { Hud } from './ui/hud.js';
import { DebugPanel } from './debug/debugPanel.js';

await RAPIER.init();

const sceneView = new SceneView(document.getElementById('game-canvas'));

const game = {
  session: null,
  view: null,
  // 새 판을 만든다. 아레나 크기 같은 값은 여기서 다시 읽힌다.
  newSession() {
    this.view?.dispose();
    this.session?.dispose();
    this.session = new GameSession();
    this.view = new SessionView(sceneView.scene, this.session);
  },
  restart() {
    this.newSession();
    this.session.start();
  },
};
game.newSession();
window.game = game; // 테스트와 콘솔 확인용

const hud = new Hud({ onStart: () => game.session.start(), onRestart: () => game.restart() });
const debugPanel = new DebugPanel(sceneView.renderer, game);

let last = performance.now();
let fps = 60;
sceneView.renderer.setAnimationLoop((now) => {
  const realDt = Math.min((now - last) / 1000, 1 / 20); // 탭 전환 뒤 큰 dt 막기
  last = now;
  fps += (1 / Math.max(realDt, 1e-4) - fps) * 0.1;
  const dt = realDt * debugFlags.timeScale;

  game.session.update(dt);
  game.view.update(dt);
  sceneView.update(dt, game.session.player.position);
  hud.update(game.session);
  sceneView.render();
  debugPanel.update(fps);
});
