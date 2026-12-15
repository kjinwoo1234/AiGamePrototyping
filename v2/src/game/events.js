// 게임 이벤트는 모두 여기서 보낸다. HUD·사운드·이펙트는 on()으로 받아 반응한다.
// 이벤트 이름: gameStart, playerHit, playerDash, enemySpawned, enemyKilled, gameOver
const listeners = new Map();

export const events = {
  on(name, fn) {
    if (!listeners.has(name)) listeners.set(name, new Set());
    listeners.get(name).add(fn);
  },
  off(name, fn) {
    listeners.get(name)?.delete(fn);
  },
  emit(name, data) {
    listeners.get(name)?.forEach((fn) => fn(data));
  },
};
