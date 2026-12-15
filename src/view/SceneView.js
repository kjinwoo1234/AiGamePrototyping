// 그리기 기본: 렌더러, 1인칭 카메라, 환경광, 안개, 후처리.
// CONFIG는 매 프레임 읽어 바로 반영한다.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  EffectComposer, RenderPass, EffectPass,
  BloomEffect, VignetteEffect, ToneMappingEffect, ToneMappingMode,
} from 'postprocessing';
import { CONFIG } from '../config.js';

export class SceneView {
  constructor(container) {
    const renderer = new THREE.WebGLRenderer({ powerPreference: 'high-performance' });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    container.appendChild(renderer.domElement);
    this.renderer = renderer;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color();
    this.scene.fog = new THREE.FogExp2(0x000000, 0);
    this.camera = new THREE.PerspectiveCamera();
    this.camera.rotation.order = 'YXZ';
    this.scene.add(this.camera); // 카메라에 붙인 총이 그려지게 장면에 넣는다

    // 환경광: 외부 파일 없이 RoomEnvironment로 만든 환경 맵
    const pmrem = new THREE.PMREMGenerator(renderer);
    this.envMap = pmrem.fromScene(new RoomEnvironment()).texture;
    this.scene.environment = this.envMap;
    pmrem.dispose();

    // 후처리: 톤 매핑은 마지막 패스에서 한다 (postprocessing 권장 방식)
    this.composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType });
    this.bloom = new BloomEffect({ mipmapBlur: true });
    this.vignette = new VignetteEffect();
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.composer.addPass(new EffectPass(
      this.camera, this.bloom, this.vignette,
      new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC }),
    ));

    this.resize = this.resize.bind(this);
    window.addEventListener('resize', this.resize);
    this.resize();
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, CONFIG.render.pixelRatioMax));
    this.renderer.setSize(w, h);
    this.composer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  applyConfig() {
    const { scene, camera, light, render } = CONFIG;
    this.scene.background.set(scene.background);
    this.scene.fog.color.set(scene.fogColor);
    this.scene.fog.density = scene.fogDensity;
    this.scene.environmentIntensity = light.envIntensity;

    const cam = this.camera;
    if (cam.fov !== camera.fov || cam.near !== camera.near || cam.far !== camera.far) {
      cam.fov = camera.fov;
      cam.near = camera.near;
      cam.far = camera.far;
      cam.updateProjectionMatrix();
    }

    if (this.composer.multisampling !== render.multisampling) {
      this.composer.multisampling = render.multisampling;
    }
    const ratio = Math.min(window.devicePixelRatio, render.pixelRatioMax);
    if (this.renderer.getPixelRatio() !== ratio) this.resize();
    this.bloom.intensity = render.bloomIntensity;
    this.bloom.luminanceMaterial.threshold = render.bloomThreshold;
    this.bloom.luminanceMaterial.smoothing = render.bloomSmoothing;
    this.bloom.mipmapBlurPass.radius = render.bloomRadius;
    this.vignette.offset = render.vignetteOffset;
    this.vignette.darkness = render.vignetteDarkness;
  }

  // 플레이어 눈 위치와 시점에 카메라를 맞추고, 반동·흔들림(cameraFX)을 더한다
  update(player, cameraFX) {
    this.applyConfig();
    const eye = player.eye;
    this.camera.position.set(eye.x, eye.y, eye.z);
    this.camera.rotation.set(
      player.pitch + cameraFX.pitch,
      player.yaw + cameraFX.yaw,
      cameraFX.roll,
    );
  }

  // 3D 위치를 화면 픽셀 위치로 바꾼다 (화면 뒤쪽이면 null)
  project(point) {
    const v = new THREE.Vector3(point.x, point.y, point.z).project(this.camera);
    if (v.z > 1) return null;
    return { x: (v.x + 1) / 2 * window.innerWidth, y: (1 - v.y) / 2 * window.innerHeight };
  }

  render(dt) {
    if (CONFIG.debug.effectsOff) {
      // 연출 끄기: 후처리 없이 렌더러의 톤 매핑만 쓴다
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.render(this.scene, this.camera);
    } else {
      this.renderer.toneMapping = THREE.NoToneMapping;
      this.composer.render(dt);
    }
  }
}
