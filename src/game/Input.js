// 키보드·마우스 입력을 모은다. 게임은 매 프레임 이 값을 읽는다.
export class Input {
  constructor() {
    this.keys = new Set();
    this.lookX = 0;
    this.lookY = 0;
    this.fireQueued = false;
    this.enabled = false; // 게임 중일 때만 쏘기를 받는다
    // 자동 확인(테스트)에서는 마우스 잠금 없이도 쏘기를 받는다
    this.allowUnlocked = navigator.webdriver === true;

    window.addEventListener('keydown', (e) => this.keys.add(e.code));
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear());
    window.addEventListener('mousemove', (e) => {
      if (document.pointerLockElement) this.look(e.movementX, e.movementY);
    });
    window.addEventListener('mousedown', (e) => {
      if (e.button !== 0 || !this.enabled) return;
      if (document.pointerLockElement || this.allowUnlocked) this.fireQueued = true;
    });
  }

  // 마우스 이동량 (픽셀). 테스트에서는 window.__test.look()으로 직접 넣는다
  look(dx, dy) {
    this.lookX += dx;
    this.lookY += dy;
  }

  consumeLook() {
    const out = { x: this.lookX, y: this.lookY };
    this.lookX = 0;
    this.lookY = 0;
    return out;
  }

  consumeFire() {
    const fire = this.fireQueued;
    this.fireQueued = false;
    return fire;
  }

  // 앞(+1)/뒤(-1), 오른쪽(+1)/왼쪽(-1)
  get moveAxis() {
    const k = this.keys;
    const forward = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0);
    const right = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
    return { forward, right };
  }
}
