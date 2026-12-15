import * as THREE from 'three';
import { CONFIG } from '../config.js';

// 렌더러, 카메라, 조명. 카메라는 플레이어를 위에서 비스듬히 따라간다.
export class SceneView {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color();
    this.camera = new THREE.PerspectiveCamera(CONFIG.camera.fovDeg, 1, 0.1, 500);

    this.ambient = new THREE.HemisphereLight(0xffffff, 0x223344, 1);
    this.sun = new THREE.DirectionalLight(0xffffff, 1);
    this.sun.position.set(10, 20, 8);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.scene.add(this.ambient, this.sun, this.sun.target);

    this.resize();
    addEventListener('resize', () => this.resize());
  }

  resize() {
    this.renderer.setSize(innerWidth, innerHeight);
    this.camera.aspect = innerWidth / innerHeight;
    this.camera.updateProjectionMatrix();
  }

  update(dt, target) {
    const c = CONFIG.camera;
    const pitch = THREE.MathUtils.degToRad(c.pitchDeg);
    this.camera.fov = c.fovDeg;
    this.camera.updateProjectionMatrix();
    this.camera.position.set(target.x, target.y + Math.sin(pitch) * c.distance, target.z + Math.cos(pitch) * c.distance);
    this.camera.lookAt(target.x, target.y, target.z);

    this.scene.background.set(CONFIG.light.skyColor);
    this.ambient.intensity = CONFIG.light.ambientIntensity;
    this.sun.intensity = CONFIG.light.sunIntensity;
    // 그림자 범위를 플레이어 주변에 맞춘다
    this.sun.position.set(target.x + 10, 20, target.z + 8);
    this.sun.target.position.set(target.x, 0, target.z);
    const cam = this.sun.shadow.camera;
    cam.left = cam.bottom = -20;
    cam.right = cam.top = 20;
    cam.updateProjectionMatrix();
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }
}
