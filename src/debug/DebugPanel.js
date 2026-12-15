// 디버그 패널 (lil-gui). CONFIG를 읽어 폴더와 슬라이더를 자동으로 만든다.
// 이름과 범위는 CONFIG_UI에서 읽는다. 바꾼 값은 CONFIG에 바로 들어가 게임에 반영된다.
import GUI from 'lil-gui';
import { CONFIG, CONFIG_UI } from '../config.js';

const DEFAULTS = structuredClone(CONFIG);
const PRESET_KEY = 'debugPresets';

// 같은 모양의 객체끼리 값을 깊게 덮어쓴다
function assignDeep(target, source) {
  for (const key of Object.keys(target)) {
    if (!(key in source)) continue;
    if (target[key] && typeof target[key] === 'object') assignDeep(target[key], source[key]);
    else target[key] = source[key];
  }
}

function addControllers(folder, obj, ui, group, onChange) {
  for (const key of Object.keys(obj)) {
    const value = obj[key];
    const meta = ui?.[key] ?? {};
    if (Array.isArray(value)) continue; // 배치 목록은 config.js에서 고친다
    if (value && typeof value === 'object') {
      const sub = folder.addFolder(meta._name ?? key).close();
      addControllers(sub, value, meta, group, onChange);
      continue;
    }
    const c = typeof value === 'string' && value.startsWith('#')
      ? folder.addColor(obj, key)
      : folder.add(obj, key, meta.min, meta.max, meta.step);
    c.name(meta.name ?? key).onChange(() => onChange(group));
  }
}

function loadPresets() {
  try {
    return JSON.parse(localStorage.getItem(PRESET_KEY)) ?? {};
  } catch {
    return {};
  }
}

// onChange(group): 값이 바뀐 CONFIG 묶음 이름. 여러 묶음이 한꺼번에 바뀌면 'all'
// cheats: { 이름: [값을 가진 객체, 키] } 켜고 끄는 치트, cheatActions: { 이름: 함수 } 버튼 치트
// status: 실시간으로 보여 줄 값 (읽기 전용), statusNames: { 키: 화면 이름 }
export function createDebugPanel({ onChange = () => {}, cheats = {}, cheatActions = {}, status, statusNames = {} }) {
  const gui = new GUI({ title: '디버그 패널' });
  const refresh = () => {
    gui.controllersRecursive().forEach((c) => c.updateDisplay());
    onChange('all');
  };

  const actions = {
    copy: () => navigator.clipboard.writeText(JSON.stringify(CONFIG, null, 2))
      .catch((e) => console.warn('CONFIG 복사 실패:', e)),
    reset: () => { assignDeep(CONFIG, structuredClone(DEFAULTS)); refresh(); },
    hide: () => gui.show(false),
  };
  gui.add(actions, 'copy').name('CONFIG 복사');
  gui.add(actions, 'reset').name('기본값으로');
  gui.add(actions, 'hide').name('패널 숨기기 (H)');
  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyH' && !e.repeat) gui.show(gui._hidden);
  });

  for (const group of Object.keys(CONFIG)) {
    const ui = CONFIG_UI[group];
    const folder = gui.addFolder(ui?._name ?? group);
    if (group !== 'debug') folder.close();
    addControllers(folder, CONFIG[group], ui, group, onChange);
  }

  const cheatFolder = gui.addFolder('치트');
  for (const [name, [obj, key]] of Object.entries(cheats)) cheatFolder.add(obj, key).name(name);
  for (const [name, fn] of Object.entries(cheatActions)) cheatFolder.add({ fn }, 'fn').name(name);

  if (status) {
    const statusFolder = gui.addFolder('상태');
    for (const key of Object.keys(status)) {
      statusFolder.add(status, key).name(statusNames[key] ?? key).listen().disable();
    }
  }

  // 프리셋: 현재 값을 이름 붙여 localStorage에 저장하고 불러온다
  const presetFolder = gui.addFolder('프리셋');
  const preset = { name: '프리셋 1', selected: '' };
  let list;
  const rebuildList = () => {
    list?.destroy();
    const names = Object.keys(loadPresets());
    preset.selected = names.includes(preset.selected) ? preset.selected : (names[0] ?? '');
    list = presetFolder.add(preset, 'selected', names).name('저장된 프리셋');
  };
  presetFolder.add(preset, 'name').name('이름');
  presetFolder.add({
    save: () => {
      const all = loadPresets();
      all[preset.name] = structuredClone(CONFIG);
      localStorage.setItem(PRESET_KEY, JSON.stringify(all));
      preset.selected = preset.name;
      rebuildList();
    },
  }, 'save').name('현재 값 저장');
  presetFolder.add({
    load: () => {
      const data = loadPresets()[preset.selected];
      if (!data) return;
      assignDeep(CONFIG, data);
      refresh();
    },
  }, 'load').name('불러오기');
  presetFolder.add({
    remove: () => {
      const all = loadPresets();
      delete all[preset.selected];
      localStorage.setItem(PRESET_KEY, JSON.stringify(all));
      rebuildList();
    },
  }, 'remove').name('삭제');
  rebuildList();

  return gui;
}
