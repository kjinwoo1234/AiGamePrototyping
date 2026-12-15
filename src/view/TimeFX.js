// 시간 연출: 맞히는 순간 히트스톱, 처치 순간 슬로모션. 이벤트를 받아 게임 시간 배율을 정한다.
import { CONFIG } from '../config.js';
import { on } from '../game/events.js';

export class TimeFX {
  constructor() {
    this.hitstop = 0; // 남은 히트스톱 (실제 초)
    this.slowmo = 0; // 남은 슬로모션 (실제 초)
    on('enemyHit', ({ killed }) => {
      if (!killed && this.enabled) this.hitstop = CONFIG.feel.hitstopTime;
    });
    on('enemyKilled', () => {
      if (this.enabled) this.slowmo = CONFIG.feel.killSlowmoTime;
    });
    on('gameReset', () => { this.hitstop = 0; this.slowmo = 0; });
  }

  get enabled() {
    return !CONFIG.debug.effectsOff;
  }

  // 실제 시간으로 줄이고, 이번 프레임의 게임 시간 배율을 돌려준다
  update(realDt) {
    if (!this.enabled) this.hitstop = this.slowmo = 0;
    if (this.hitstop > 0) {
      this.hitstop -= realDt;
      return 0;
    }
    if (this.slowmo > 0) {
      this.slowmo -= realDt;
      return CONFIG.feel.killSlowmoScale;
    }
    return 1;
  }
}
