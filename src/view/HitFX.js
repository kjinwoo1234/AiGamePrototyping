// 맞힘·처치 이펙트: 불꽃, 폭발, 파편 (three.quarks), 탄흔. 이벤트를 받아 동작한다.
import * as THREE from 'three';
import {
  BatchedRenderer, ParticleSystem, RenderMode, ConeEmitter, SphereEmitter,
  ConstantValue, IntervalValue, ConstantColor, ColorOverLife, SizeOverLife, ApplyForce,
  Gradient, PiecewiseBezier, Bezier,
  Vector3 as QVector3, Vector4 as QVector4,
} from 'three.quarks';
import { CONFIG } from '../config.js';
import { on } from '../game/events.js';
import { softDot, bulletHole } from './glow.js';

const POOL_SIZE = 6; // 같은 이펙트가 겹쳐 터질 수 있게 미리 만들어 두는 개수
const GRAVITY = 9.81;
const DECAL_OFFSET = 0.005; // 탄흔을 벽에서 살짝 띄운다 (m)
const Z_AXIS = new THREE.Vector3(0, 0, 1);

const fadeOut = () => new ColorOverLife(new Gradient(
  [[new QVector3(1, 1, 1), 0], [new QVector3(1, 1, 1), 1]],
  [[1, 0], [0, 1]],
));
const toQColor = (hex) => {
  const c = new THREE.Color(hex);
  return new ConstantColor(new QVector4(c.r, c.g, c.b, 1));
};

// 한 종류의 이펙트를 POOL_SIZE개 만들어 돌아가며 쓴다
class BurstPool {
  constructor(batch, scene, makeParams, configure) {
    this.systems = [];
    this.next = 0;
    this.configure = configure;
    for (let i = 0; i < POOL_SIZE; i++) {
      const s = new ParticleSystem({
        looping: false,
        duration: 0.1,
        worldSpace: true,
        emissionOverTime: new ConstantValue(0),
        emissionBursts: [{ time: 0, count: new ConstantValue(1), cycle: 1, interval: 0.01, probability: 1 }],
        ...makeParams(),
      });
      s.stop();
      scene.add(s.emitter);
      batch.addSystem(s);
      this.systems.push(s);
    }
  }

  fire(point, normal) {
    const s = this.systems[this.next];
    this.next = (this.next + 1) % this.systems.length;
    this.configure(s);
    s.emitter.position.set(point.x, point.y, point.z);
    if (normal) s.emitter.quaternion.setFromUnitVectors(Z_AXIS, new THREE.Vector3(normal.x, normal.y, normal.z));
    s.emitter.updateMatrixWorld();
    s.restart();
  }
}

export class HitFX {
  constructor(scene) {
    this.scene = scene;
    this.batch = new BatchedRenderer();
    scene.add(this.batch);
    const glow = softDot();
    const additive = () => new THREE.MeshBasicMaterial({
      map: glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });

    // 불꽃: 맞은 면에서 튀어나와 떨어진다
    this.sparks = new BurstPool(this.batch, scene, () => ({
      shape: new ConeEmitter({ radius: 0.02, angle: Math.PI / 3 }),
      renderMode: RenderMode.StretchedBillBoard,
      rendererEmitterSettings: { speedFactor: 0.04, lengthFactor: 0 },
      material: additive(),
      startLife: new ConstantValue(1),
      startSpeed: new ConstantValue(1),
      startSize: new ConstantValue(0.03),
      startColor: new ConstantColor(new QVector4(1, 1, 1, 1)),
      behaviors: [fadeOut(), new ApplyForce(new QVector3(0, -1, 0), new ConstantValue(GRAVITY))],
    }), (s) => {
      const f = CONFIG.feel;
      s.emissionBursts[0].count = new ConstantValue(f.sparkCount);
      s.startSpeed = new IntervalValue(f.sparkSpeed * 0.4, f.sparkSpeed);
      s.startLife = new IntervalValue(f.sparkLife * 0.5, f.sparkLife);
      s.startColor = toQColor(f.sparkColor);
      s.startSize = new ConstantValue(f.sparkSize);
    });

    // 폭발: 커지며 사라지는 불덩이
    this.explosions = new BurstPool(this.batch, scene, () => ({
      shape: new SphereEmitter({ radius: 0.3 }),
      renderMode: RenderMode.BillBoard,
      material: additive(),
      startLife: new ConstantValue(1),
      startSpeed: new ConstantValue(1),
      startSize: new IntervalValue(0.4, 0.9),
      startColor: new ConstantColor(new QVector4(1, 1, 1, 1)),
      behaviors: [fadeOut(), new SizeOverLife(new PiecewiseBezier([[new Bezier(0.6, 1.2, 1.6, 1.8), 0]]))],
    }), (s) => {
      const f = CONFIG.feel;
      s.emissionBursts[0].count = new ConstantValue(f.explosionCount);
      s.startSpeed = new IntervalValue(f.explosionSpeed * 0.3, f.explosionSpeed);
      s.startLife = new IntervalValue(f.explosionLife * 0.5, f.explosionLife);
      s.startColor = toQColor(f.explosionColor);
      s.startSize = new IntervalValue(f.explosionSize * 0.4, f.explosionSize);
    });

    // 파편: 금속 조각이 튀어 떨어진다
    this.debris = new BurstPool(this.batch, scene, () => ({
      shape: new SphereEmitter({ radius: 0.2 }),
      renderMode: RenderMode.Mesh,
      instancingGeometry: new THREE.BoxGeometry(1, 0.4, 0.7),
      material: new THREE.MeshStandardMaterial({ color: 0x2a2d33, metalness: 0.8, roughness: 0.4 }),
      startLife: new ConstantValue(1),
      startSpeed: new ConstantValue(1),
      startSize: new IntervalValue(0.04, 0.12),
      startColor: new ConstantColor(new QVector4(1, 1, 1, 1)),
      behaviors: [new ApplyForce(new QVector3(0, -1, 0), new ConstantValue(GRAVITY))],
    }), (s) => {
      const f = CONFIG.feel;
      s.emissionBursts[0].count = new ConstantValue(f.debrisCount);
      s.startSpeed = new IntervalValue(f.debrisSpeed * 0.4, f.debrisSpeed);
      s.startLife = new IntervalValue(f.debrisLife * 0.6, f.debrisLife);
      s.startSize = new IntervalValue(f.debrisSize * 0.3, f.debrisSize);
    });

    // 탄흔
    this.decals = [];
    this.decalGeometry = new THREE.PlaneGeometry(1, 1);
    this.decalMaterial = new THREE.MeshBasicMaterial({
      map: bulletHole(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4,
    });

    on('bulletImpact', ({ point, normal }) => this.impact(point, normal));
    on('enemyHit', ({ point, normal }) => { if (this.enabled) this.sparks.fire(point, normal); });
    on('enemyKilled', ({ enemy }) => {
      if (!this.enabled) return;
      const p = enemy.position;
      const center = { x: p.x, y: p.y, z: p.z };
      this.explosions.fire(center);
      this.debris.fire(center);
    });
    on('gameReset', () => this.clearDecals());
  }

  get enabled() {
    return !CONFIG.debug.effectsOff;
  }

  impact(point, normal) {
    if (!this.enabled) return;
    this.sparks.fire(point, normal);
    if (CONFIG.feel.decalMax <= 0) return;
    const n = new THREE.Vector3(normal.x, normal.y, normal.z);
    const decal = new THREE.Mesh(this.decalGeometry, this.decalMaterial);
    decal.position.set(point.x, point.y, point.z).addScaledVector(n, DECAL_OFFSET);
    decal.quaternion.setFromUnitVectors(Z_AXIS, n);
    decal.rotateZ(Math.random() * Math.PI * 2);
    decal.scale.setScalar(CONFIG.feel.decalSize);
    this.scene.add(decal);
    this.decals.push(decal);
    while (this.decals.length > CONFIG.feel.decalMax) this.scene.remove(this.decals.shift());
  }

  clearDecals() {
    for (const d of this.decals) this.scene.remove(d);
    this.decals = [];
  }

  update(dt) {
    this.batch.update(dt);
  }
}
