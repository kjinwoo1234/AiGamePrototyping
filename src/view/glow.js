// 외부 파일 없이 만드는 빛 텍스처 (파티클, 총구 화염, 탄흔에 쓴다)
import * as THREE from 'three';

const SIZE = 128; // 텍스처 해상도 (픽셀)

function canvasTexture(draw) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  draw(canvas.getContext('2d'), SIZE / 2);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 가운데가 밝고 가장자리로 흐려지는 원
export function softDot() {
  return canvasTexture((ctx, r) => {
    const g = ctx.createRadialGradient(r, r, 0, r, r, r);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, r * 2, r * 2);
  });
}

// 총구 화염: 뾰족한 빛줄기 여러 개
export function flashStar(points = 6) {
  return canvasTexture((ctx, r) => {
    ctx.translate(r, r);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, 'rgba(255,255,240,1)');
    g.addColorStop(0.3, 'rgba(255,200,90,0.9)');
    g.addColorStop(1, 'rgba(255,120,20,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const a = (i / (points * 2)) * Math.PI * 2;
      const len = i % 2 === 0 ? r : r * 0.3;
      ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
    }
    ctx.fill();
  });
}

// 탄흔: 검게 그을린 구멍
export function bulletHole() {
  return canvasTexture((ctx, r) => {
    const g = ctx.createRadialGradient(r, r, 0, r, r, r);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(0.25, 'rgba(10,8,6,0.95)');
    g.addColorStop(0.5, 'rgba(30,25,20,0.5)');
    g.addColorStop(1, 'rgba(30,25,20,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, r * 2, r * 2);
  });
}
