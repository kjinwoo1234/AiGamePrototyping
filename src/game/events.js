// 게임 이벤트를 한 곳에서 보낸다. HUD, 사운드, 이펙트는 on()으로 받아서 반응한다.
const bus = new EventTarget();

export function emit(name, detail) {
  bus.dispatchEvent(new CustomEvent(name, { detail }));
}

export function on(name, handler) {
  bus.addEventListener(name, (e) => handler(e.detail));
}
