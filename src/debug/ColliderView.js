// 충돌체 표시: Rapier world.debugRender()의 선을 그린다
import * as THREE from 'three';

export class ColliderView {
  constructor(scene) {
    this.lines = new THREE.LineSegments(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ vertexColors: true, depthTest: false }),
    );
    this.lines.renderOrder = 1;
    this.lines.frustumCulled = false;
    scene.add(this.lines);
  }

  update(world, visible) {
    this.lines.visible = visible;
    if (!visible) return;
    const { vertices, colors } = world.debugRender();
    let geo = this.lines.geometry;
    const pos = geo.getAttribute('position');
    if (pos && pos.array.length === vertices.length) {
      pos.array.set(vertices);
      pos.needsUpdate = true;
      const col = geo.getAttribute('color');
      col.array.set(colors);
      col.needsUpdate = true;
      return;
    }
    // 선 개수가 바뀌면 GPU 버퍼가 쌓이지 않게 지오메트리를 새로 만든다
    geo.dispose();
    geo = this.lines.geometry = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 4));
  }
}
