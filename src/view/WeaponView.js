// 1인칭 총: 카메라에 붙인 권총 모델, 반동, 슬라이드 움직임, 걸을 때 흔들림, 총구 화염.
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { on } from '../game/events.js';
import { flashStar } from './glow.js';

const DEG = Math.PI / 180;
const VARIANT = '_a'; // 모델 안에 권총이 두 종류 있다. a(나무 손잡이)만 쓴다
const PARTS = ['pistol', 'slide', 'hammer', 'trigger'];

export class WeaponView {
  constructor(camera, assets, envMap) {
    this.root = new THREE.Group();
    camera.add(this.root);

    const model = assets.pistol.scene;
    // 쓸 부품만 남긴다 (탄창, 총알, b 종류는 숨김)
    model.children.forEach((o) => {
      o.visible = PARTS.some((p) => o.name === `service_pistol_${p}${VARIANT}`);
    });
    model.traverse((o) => {
      if (!o.isMesh) return;
      o.material.envMap = envMap;
      this.material = o.material;
    });
    this.slide = model.getObjectByName(`service_pistol_slide${VARIANT}`);
    this.slideBaseX = this.slide.position.x;

    // 모델은 +X 쪽으로 총구가 있다. 카메라 앞(-Z)을 보게 돌리고 가운데를 맞춘다
    const box = new THREE.Box3().setFromObject(model.getObjectByName(`service_pistol_pistol${VARIANT}`));
    const slideBox = new THREE.Box3().setFromObject(this.slide);
    const center = box.getCenter(new THREE.Vector3());
    model.position.copy(center).negate();
    const holder = new THREE.Group();
    holder.rotation.y = Math.PI / 2;
    holder.add(model);
    this.root.add(holder);

    // 총구 위치 (슬라이드 앞 끝)
    this.muzzle = new THREE.Object3D();
    this.muzzle.position.set(slideBox.max.x, slideBox.getCenter(new THREE.Vector3()).y, 0).sub(center);
    holder.add(this.muzzle);
    this.flash = new THREE.Sprite(new THREE.SpriteMaterial({
      map: flashStar(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true,
    }));
    this.flash.visible = false;
    this.light = new THREE.PointLight();
    this.muzzle.add(this.flash, this.light);

    this.kick = 0;
    this.flashTimer = 0;
    this.swayTime = 0;
    on('playerShot', () => {
      if (CONFIG.debug.effectsOff) return;
      this.kick = 1;
      this.flashTimer = CONFIG.feel.muzzleFlashTime;
      this.flash.material.rotation = Math.random() * Math.PI * 2;
    });
  }

  // 화면상의 총구 위치 (월드 좌표)
  get muzzleWorld() {
    return this.muzzle.getWorldPosition(new THREE.Vector3());
  }

  update(realDt, player) {
    const w = CONFIG.weapon;
    const f = CONFIG.feel;
    this.material.envMapIntensity = w.envBoost;
    this.kick -= this.kick * Math.min(1, f.recoilRecover * realDt);
    if (player.speed > 0) this.swayTime += realDt * w.swaySpeed;
    const swayX = Math.sin(this.swayTime) * w.swayAmount;
    const swayY = Math.abs(Math.cos(this.swayTime)) * w.swayAmount;

    this.root.position.set(w.offsetX + swayX, w.offsetY + swayY, w.offsetZ + this.kick * f.weaponKickBack);
    this.root.rotation.x = this.kick * f.weaponKickRot * DEG;
    this.root.scale.setScalar(w.scale);
    this.slide.position.x = this.slideBaseX - this.kick * f.slideTravel;

    this.flashTimer -= realDt;
    const lit = this.flashTimer > 0;
    this.flash.visible = lit;
    this.flash.scale.setScalar(f.muzzleFlashSize / w.scale);
    this.light.intensity = lit ? f.muzzleLightIntensity : 0;
    this.light.color.set(f.muzzleColor);
  }
}
