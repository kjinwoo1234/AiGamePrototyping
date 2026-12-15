// 효과음: 이벤트마다 소리를 낸다. 같은 소리는 낼 때마다 음 높이를 조금씩 바꾼다.
// 적 쪽 소리는 위치가 있는 소리(PositionalAudio)로 낸다. 파일 출처는 CREDITS.md
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { on } from '../game/events.js';

const FILES = ['player_shot', 'enemy_shot', 'bullet_hit', 'hit_marker', 'enemy_death', 'player_hurt'];
const REF_DISTANCE = 4; // 위치 소리가 이 거리(m)부터 작아진다

export class SoundFX {
  constructor(camera, scene) {
    this.listener = new THREE.AudioListener();
    camera.add(this.listener);
    this.scene = scene;
    this.buffers = {};
    const loader = new THREE.AudioLoader();
    for (const name of FILES) loader.load(`sounds/${name}.mp3`, (b) => { this.buffers[name] = b; });

    on('playerShot', () => this.play('player_shot'));
    on('enemyHit', ({ point, killed }) => {
      this.play('hit_marker');
      if (!killed) this.playAt('bullet_hit', point);
    });
    on('bulletImpact', ({ point }) => this.playAt('bullet_hit', point, CONFIG.feel.impactVolume));
    on('enemyKilled', ({ position }) => this.playAt('enemy_death', position));
    on('enemyShot', ({ from }) => this.playAt('enemy_shot', from));
    on('playerHit', () => this.play('player_hurt'));
  }

  // 브라우저는 클릭한 뒤에만 소리를 낼 수 있다. 시작 버튼을 누를 때 부른다
  unlock() {
    this.listener.context.resume();
  }

  setup(sound, name, volume) {
    const f = CONFIG.feel;
    if (CONFIG.debug.effectsOff || !this.buffers[name]) return false;
    sound.setBuffer(this.buffers[name]);
    sound.setVolume(f.volume * volume);
    sound.setPlaybackRate(1 + (Math.random() * 2 - 1) * f.pitchVariation);
    return true;
  }

  play(name, volume = 1) {
    const sound = new THREE.Audio(this.listener);
    if (!this.setup(sound, name, volume)) return;
    sound.onEnded = () => sound.disconnect();
    sound.play();
  }

  playAt(name, position, volume = 1) {
    const sound = new THREE.PositionalAudio(this.listener);
    if (!this.setup(sound, name, volume)) return;
    sound.setRefDistance(REF_DISTANCE);
    sound.position.set(position.x, position.y, position.z);
    this.scene.add(sound);
    sound.onEnded = () => {
      sound.disconnect();
      this.scene.remove(sound);
    };
    sound.play();
  }
}
