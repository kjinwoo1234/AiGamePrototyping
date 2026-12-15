// 적 로봇: 모델과 애니메이션, 맞으면 번쩍임, 조준선, 총알 궤적.
import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { CONFIG } from '../config.js';
import { on } from '../game/events.js';

const FADE = 0.15; // 애니메이션 전환 시간 (초)

// 길이 1짜리 선(얇은 상자)을 from→to로 늘인다
function stretch(mesh, from, to) {
  const dir = new THREE.Vector3().subVectors(to, from);
  mesh.position.copy(from).addScaledVector(dir, 0.5);
  mesh.scale.set(1, 1, dir.length());
  mesh.lookAt(to);
}

class RobotView {
  constructor(enemy, assets, scene, beamGeometry) {
    this.enemy = enemy;
    this.root = cloneSkinned(assets.robot.scene);
    this.root.updateMatrixWorld(true); // 크기를 재기 전에 뼈대 위치를 갱신한다
    const size = new THREE.Box3().setFromObject(this.root).getSize(new THREE.Vector3());
    this.root.scale.setScalar(CONFIG.enemy.height / size.y);
    this.materials = [];
    this.root.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true;
      o.material = o.material.clone(); // 적마다 따로 번쩍이게
      o.material.userData.baseColor = o.material.color.clone();
      this.materials.push(o.material);
    });
    scene.add(this.root);

    this.mixer = new THREE.AnimationMixer(this.root);
    this.actions = {};
    for (const clip of assets.robot.animations) this.actions[clip.name] = this.mixer.clipAction(clip);
    const death = this.actions.Death;
    death.setLoop(THREE.LoopOnce);
    death.clampWhenFinished = true;
    this.current = null;
    this.play('Idle');

    const beamMat = () => new THREE.MeshBasicMaterial({
      blending: THREE.AdditiveBlending, transparent: true, depthWrite: false,
    });
    this.laser = new THREE.Mesh(beamGeometry, beamMat());
    this.tracer = new THREE.Mesh(beamGeometry, beamMat());
    this.laser.visible = this.tracer.visible = false;
    scene.add(this.laser, this.tracer);
    this.flashTimer = 0;
    this.tracerTimer = 0;
  }

  play(name) {
    if (this.current === name) return;
    const next = this.actions[name];
    next.reset().fadeIn(FADE).play();
    if (this.current) this.actions[this.current].fadeOut(FADE);
    this.current = name;
  }

  // 총구 위치: 몸 앞쪽
  get gun() {
    const e = this.enemy;
    const p = e.position;
    const fwd = CONFIG.enemy.gunForward;
    return new THREE.Vector3(
      p.x + Math.sin(e.yaw) * fwd,
      p.y - e.height / 2 + CONFIG.enemy.gunHeight,
      p.z + Math.cos(e.yaw) * fwd,
    );
  }

  update(dt, playerEye) {
    const e = this.enemy;
    const p = e.position;
    this.root.position.set(p.x, p.y - e.height / 2, p.z);
    this.root.rotation.y = e.yaw;
    if (!e.alive) this.play('Death');
    else if (e.moving) this.play('Running');
    else this.play('Idle');
    this.mixer.update(dt);

    // 맞으면 잠깐 하얗게
    this.flashTimer -= dt;
    const flash = this.flashTimer > 0 ? 1 : 0;
    const tint = new THREE.Color(CONFIG.enemy.tint);
    for (const m of this.materials) {
      m.color.copy(m.userData.baseColor).multiply(tint);
      m.emissive.setScalar(flash);
    }

    // 조준 중이면 빨간 조준선
    const fx = !CONFIG.debug.effectsOff;
    this.laser.visible = e.aiming && fx;
    if (this.laser.visible) {
      this.laser.material.color.set(CONFIG.feel.laserColor);
      stretch(this.laser, this.gun, this.stopShort(this.gun, playerEye));
      this.laser.scale.x = this.laser.scale.y = 1;
    }
    this.tracerTimer -= dt;
    this.tracer.visible = this.tracerTimer > 0 && fx;
  }

  // 선이 카메라를 뚫고 화면을 덮지 않게 목표 조금 앞에서 멈춘다
  stopShort(from, to) {
    const end = new THREE.Vector3(to.x, to.y, to.z);
    const dir = end.clone().sub(from);
    const len = dir.length();
    return from.clone().addScaledVector(dir, Math.max(0, len - CONFIG.feel.beamStopShort) / len);
  }

  fireTracer(to) {
    this.tracer.material.color.set(CONFIG.feel.sparkColor);
    stretch(this.tracer, this.gun, this.stopShort(this.gun, to));
    this.tracerTimer = CONFIG.feel.tracerTime;
  }

  dispose(scene) {
    scene.remove(this.root, this.laser, this.tracer);
    this.mixer.stopAllAction();
    for (const m of this.materials) m.dispose();
    this.laser.material.dispose();
    this.tracer.material.dispose();
  }
}

export class EnemyView {
  constructor(scene, assets) {
    this.scene = scene;
    this.assets = assets;
    this.robots = new Map(); // enemy → RobotView
    this.beamGeometry = new THREE.BoxGeometry(CONFIG.feel.beamWidth, CONFIG.feel.beamWidth, 1);
    on('gameReset', ({ game }) => this.build(game.enemies));
    on('enemyHit', ({ enemy }) => {
      if (!CONFIG.debug.effectsOff) this.robots.get(enemy).flashTimer = CONFIG.feel.enemyFlashTime;
    });
    on('enemyShot', ({ enemy, to }) => this.robots.get(enemy).fireTracer(to));
  }

  build(enemies) {
    for (const r of this.robots.values()) r.dispose(this.scene);
    this.robots.clear();
    for (const e of enemies) this.robots.set(e, new RobotView(e, this.assets, this.scene, this.beamGeometry));
  }

  gunPosition(enemy) {
    return this.robots.get(enemy).gun;
  }

  update(dt, playerEye) {
    for (const r of this.robots.values()) r.update(dt, playerEye);
  }
}
