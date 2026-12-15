// 키보드 입력. 이동 방향(-1~1)과 대시 입력을 돌려준다.
const pressed = new Set();
let dashQueued = false;

addEventListener('keydown', (e) => {
  pressed.add(e.code);
  if (e.code === 'Space' && !e.repeat) dashQueued = true;
});
addEventListener('keyup', (e) => pressed.delete(e.code));
addEventListener('blur', () => pressed.clear());

const axis = (neg, pos) =>
  (pos.some((c) => pressed.has(c)) ? 1 : 0) - (neg.some((c) => pressed.has(c)) ? 1 : 0);

export const input = {
  // x: 오른쪽 +, z: 아래(화면 앞쪽) +
  moveX: () => axis(['KeyA', 'ArrowLeft'], ['KeyD', 'ArrowRight']),
  moveZ: () => axis(['KeyW', 'ArrowUp'], ['KeyS', 'ArrowDown']),
  consumeDash() {
    const d = dashQueued;
    dashQueued = false;
    return d;
  },
};
