import GUI from 'lil-gui';
import Stats from 'stats-gl';
import { CONFIG } from '../config.js';
import { debugFlags } from '../game/debugFlags.js';

const DEFAULTS = structuredClone(CONFIG);
const PRESET_KEY = 'configPresets';
// 다시 시작해야 적용되는 묶음 (물리 몸체와 아레나를 새로 만들 때 읽는다)
const RESTART_PATHS = ['arena', 'player.body', 'enemy.body'];

// 오른쪽 위 lil-gui 패널과 왼쪽 위 stats-gl.
export class DebugPanel {
  constructor(renderer, game) {
    this.game = game; // { session, restart() }
    this.stats = new Stats({ trackGPU: true });
    this.stats.init(renderer);
    document.body.appendChild(this.stats.dom);

    const gui = (this.gui = new GUI({ title: '디버그 패널 (H)' }));
    gui.add(this, 'copyConfig').name('CONFIG 복사');
    gui.add(this, 'resetConfig').name('기본값으로');
    gui.add(this, 'toggle').name('패널 숨기기');
    addEventListener('keydown', (e) => e.code === 'KeyH' && this.toggle());

    this.addConfigFolders(gui, CONFIG, '');
    this.addDebugFolder();
    this.addCheatFolder();
    this.addStatusFolder();
    this.addPresetFolder();
  }

  addConfigFolders(parent, obj, path) {
    for (const [key, value] of Object.entries(obj)) {
      const p = path ? `${path}.${key}` : key;
      if (typeof value === 'object') {
        const title = RESTART_PATHS.includes(p) ? `${key} (다시 시작 때 적용)` : key;
        const folder = parent.addFolder(title);
        if (path === '') folder.close();
        this.addConfigFolders(folder, value, p);
      } else if (typeof value === 'string' && value.startsWith('#')) {
        parent.addColor(obj, key);
      } else if (typeof value === 'number') {
        const c = parent.add(obj, key, 0, Math.max(1, value * 4));
        if (/count|max/i.test(key)) c.step(1);
      } else {
        parent.add(obj, key);
      }
    }
  }

  addDebugFolder() {
    const f = this.gui.addFolder('디버그');
    f.add(debugFlags, 'showColliders').name('충돌체 표시');
    f.add(debugFlags, 'invincible').name('무적');
    f.add(debugFlags, 'noSpawn').name('적 생성 끄기');
    f.add(debugFlags, 'timeScale', 0.1, 2, 0.05).name('시간 배율');
  }

  addCheatFolder() {
    const s = () => this.game.session;
    const cheats = {
      spawn5: () => { for (let i = 0; i < 5; i++) s().spawner.spawn(); },
      fullHp: () => { s().player.hp = CONFIG.player.maxHp; },
      skipTime: () => { s().timeLeft = Math.min(s().timeLeft, 3); },
      win: () => s().end('won'),
      lose: () => s().end('lost'),
    };
    const f = this.gui.addFolder('치트');
    f.add(cheats, 'spawn5').name('적 5마리 소환');
    f.add(cheats, 'fullHp').name('체력 가득');
    f.add(cheats, 'skipTime').name('남은 시간 3초로');
    f.add(cheats, 'win').name('바로 승리');
    f.add(cheats, 'lose').name('바로 패배');
  }

  addStatusFolder() {
    this.status = { 상태: '', 속도: 0, 체력: 0, 적수: 0, 게임: '', FPS: 0 };
    const f = this.gui.addFolder('상태');
    for (const key of Object.keys(this.status)) f.add(this.status, key).listen().disable();
  }

  addPresetFolder() {
    const f = this.gui.addFolder('프리셋');
    const ui = { 이름: '프리셋1', 선택: '' };
    const load = () => JSON.parse(localStorage.getItem(PRESET_KEY) || '{}');
    let select;
    const refresh = () => {
      select?.destroy();
      select = f.add(ui, '선택', Object.keys(load()));
    };
    f.add(ui, '이름');
    f.add({ save: () => {
      localStorage.setItem(PRESET_KEY, JSON.stringify({ ...load(), [ui.이름]: CONFIG }));
      ui.선택 = ui.이름;
      refresh();
    } }, 'save').name('현재 값 저장');
    f.add({ apply: () => {
      const preset = load()[ui.선택];
      if (preset) this.applyConfig(preset);
    } }, 'apply').name('선택한 프리셋 불러오기');
    refresh();
  }

  copyConfig() {
    navigator.clipboard.writeText(JSON.stringify(CONFIG, null, 2));
  }

  resetConfig() {
    this.applyConfig(DEFAULTS);
  }

  applyConfig(source) {
    const assign = (target, src) => {
      for (const key of Object.keys(target)) {
        if (!(key in src)) continue;
        if (typeof target[key] === 'object') assign(target[key], src[key]);
        else target[key] = src[key];
      }
    };
    assign(CONFIG, structuredClone(source));
    this.gui.controllersRecursive().forEach((c) => c.updateDisplay());
  }

  toggle() {
    this.gui.show(this.gui._hidden);
  }

  update(fps) {
    const { player, enemies, state } = this.game.session;
    Object.assign(this.status, {
      상태: player.state,
      속도: Number(player.speed.toFixed(2)),
      체력: player.hp,
      적수: enemies.length,
      게임: state,
      FPS: Math.round(fps),
    });
    this.stats.update();
  }
}
