// 카메라 연출: 쏠 때 반동, 맞거나 처치할 때 화면 흔들림. 이벤트를 받아 동작한다.
import { CONFIG } from '../config.js';
import { on } from '../game/events.js';

const DEG = Math.PI / 180;

// 부드럽게 흔들리는 -1~1 값 (사인파 두 개를 곱해 규칙적으로 안 보이게 한다)
function wobble(t, seed) {
  return Math.sin(t + seed * 12.9898) * Math.sin(t * 1.618 + seed * 4.1414);
}

export class CameraFX {
  constructor() {
    this.trauma = 0; // 흔들림 양 (0~1)
    this.recoil = 0; // 반동 각도 (라디안)
    this.time = 0;
    this.pitch = 0;
    this.yaw = 0;
    this.roll = 0;
    on('playerShot', () => {
      this.shake(CONFIG.feel.shakeShot);
      if (!CONFIG.debug.effectsOff) this.recoil += CONFIG.feel.recoilPitch * DEG;
    });
    on('playerHit', () => this.shake(CONFIG.feel.shakeHurt));
    on('enemyKilled', () => this.shake(CONFIG.feel.shakeKill));
    on('gameReset', () => { this.trauma = 0; this.recoil = 0; });
  }

  shake(amount) {
    if (CONFIG.debug.effectsOff) return;
    this.trauma = Math.min(1, this.trauma + amount);
  }

  // realDt: 히트스톱·슬로모션에 영향받지 않는 실제 시간
  update(realDt) {
    const f = CONFIG.feel;
    if (CONFIG.debug.effectsOff) {
      this.trauma = 0;
      this.recoil = 0;
    }
    this.time += realDt;
    this.recoil -= this.recoil * Math.min(1, f.recoilRecover * realDt);
    this.trauma = Math.max(0, this.trauma - f.shakeDecay * realDt);
    const amount = this.trauma * this.trauma * f.shakeMaxAngle * DEG;
    const t = this.time * f.shakeFrequency;
    this.pitch = this.recoil + amount * wobble(t, 1);
    this.yaw = amount * wobble(t, 2);
    this.roll = amount * wobble(t, 3);
  }
}
