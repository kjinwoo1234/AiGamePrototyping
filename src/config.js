// 게임의 모든 수치를 여기에 모은다. 코드 안에 숫자를 직접 쓰지 않는다.
// 단위: 1 = 1m, 시간은 초, 각도는 도(degree). 위치는 { x, z } (y는 바닥 기준 높이).
export const CONFIG = {
  world: {
    maxStep: 1 / 30, // 한 프레임에 진행할 최대 시간 (초). 느린 PC에서 물리가 튀지 않게 막는다
  },
  level: {
    width: 26, // 방 가로 (m)
    depth: 34, // 방 세로 (m)
    wallHeight: 5, // 벽 높이 (m)
    tileSize: 2, // 바닥·벽 무늬 한 칸 크기 (m)
    // 엄폐물: 중심(x, z)과 크기(w 가로, h 높이, d 세로). 높이 2m 이상이면 서서 숨을 수 있다
    covers: [
      { x: -4, z: 10, w: 1.2, h: 2.4, d: 1.2 },
      { x: 4.5, z: 9, w: 2.4, h: 1.2, d: 1.2 },
      { x: 0, z: 4, w: 3, h: 1.2, d: 1 },
      { x: -8, z: 3, w: 1.2, h: 2.4, d: 3 },
      { x: 8, z: 2, w: 1.2, h: 2.4, d: 1.2 },
      { x: -3.5, z: -3, w: 1.2, h: 2.4, d: 1.2 },
      { x: 4, z: -4, w: 2.4, h: 2.4, d: 1.2 },
      { x: -8, z: -9, w: 2.4, h: 1.2, d: 1.2 },
      { x: 0, z: -10, w: 1.2, h: 2.4, d: 2.4 },
      { x: 8, z: -11, w: 1.2, h: 2.4, d: 1.2 },
    ],
    barrels: [ // 장식 드럼통 (충돌 있음)
      { x: -5, z: 11 }, { x: 9.5, z: 4 }, { x: -9.5, z: -2 }, { x: 5.5, z: -11 }, { x: -11, z: 14 },
    ],
    lamps: [ // 천장 조명 위치
      { x: -6, z: 10 }, { x: 6, z: 10 }, { x: -6, z: 0 }, { x: 6, z: 0 }, { x: -6, z: -10 }, { x: 6, z: -10 },
    ],
    accents: [ // 벽의 주황 경고등 위치. side: 'left' | 'right' | 'back' | 'front', at: 벽을 따라간 위치 (m)
      { side: 'left', at: 6 }, { side: 'left', at: -8 }, { side: 'right', at: 4 }, { side: 'right', at: -10 },
      { side: 'back', at: -6 }, { side: 'back', at: 6 },
    ],
    lampLength: 1.4, // 천장 조명 기구 길이 (m)
    accentSize: 0.5, // 경고등 크기 (m)
    accentHeight: 3, // 경고등 높이 (m)
    stripHeight: 0.06, // 벽 아래 띠 조명 두께 (m)
    stripY: 0.25, // 띠 조명 높이 (m)
    barrelRadius: 0.3,
    barrelHeight: 0.9,
  },
  player: {
    spawnX: 0,
    spawnZ: 14,
    moveSpeed: 5, // 걷는 속도 (m/s)
    height: 1.8,
    radius: 0.35,
    eyeHeight: 1.6, // 눈 높이 (m)
    lookSensitivity: 0.12, // 마우스 1픽셀당 회전 (도)
    maxPitch: 85, // 위아래로 볼 수 있는 최대 각도 (도)
    health: 100,
    fireInterval: 0.18, // 연사 간격 (초)
    damage: 34, // 한 발 피해
    range: 100, // 사거리 (m)
  },
  enemy: {
    // 시작 위치와 옮겨 다닐 엄폐 지점. 적은 자기 지점들 사이만 오간다
    routes: [
      [{ x: -6, z: -5 }, { x: -10.4, z: -9 }, { x: -6, z: 1 }],
      [{ x: 0, z: -12 }, { x: 3, z: -8 }, { x: -2, z: -8 }],
      [{ x: 6, z: -6 }, { x: 10, z: -11 }, { x: 9.5, z: 0 }],
    ],
    health: 100,
    moveSpeed: 3.2, // 이동 속도 (m/s)
    height: 1.8, // 모델 키 (m)
    radius: 0.4,
    eyeHeight: 1.5,
    gunHeight: 1.25, // 총알이 나오는 높이 (m)
    gunForward: 0.3, // 몸 앞쪽으로 총알이 나오는 거리 (m)
    turnSpeed: 540, // 몸 돌리는 속도 (도/초)
    aimTime: 0.8, // 쏘기 전 조준 시간 (초). 이 동안 빨간 조준선이 보인다
    fireCooldown: 0.5, // 한 발 쏜 뒤 다음 조준까지 (초)
    shotsPerPeek: 2, // 한 자리에서 쏘는 횟수. 다 쏘면 다른 엄폐 지점으로 옮긴다
    damage: 12, // 한 발 피해
    hitChanceNear: 0.75, // 가까울 때 명중률
    hitChanceFar: 0.3, // 멀 때 명중률
    farDistance: 25, // 이 거리(m)부터 '멀다'
    lostSightTime: 1.5, // 플레이어가 안 보이면 이만큼 기다린 뒤 옮긴다 (초)
    hitStunTime: 0.25, // 맞으면 잠깐 멈추는 시간 (초)
    startDelay: 1.5, // 시작 후 첫 행동까지 (초)
    tint: '#c3cad6', // 로봇 몸 색에 곱하는 색 (어둡게)
  },
  scene: {
    background: '#020306',
    fogColor: '#04060b',
    fogDensity: 0.035,
  },
  camera: {
    fov: 75, // 시야각 (도)
    near: 0.03,
    far: 200,
  },
  weapon: {
    offsetX: 0.2, // 화면에서 총 위치 (카메라 기준, m)
    offsetY: -0.17,
    offsetZ: -0.38,
    scale: 0.85,
    swayAmount: 0.015, // 걸을 때 흔들림 (m)
    swaySpeed: 9, // 걸을 때 흔들림 빠르기
    envBoost: 1.2, // 총에 비치는 환경광 세기 (어두운 방에서도 총이 보이게)
  },
  light: {
    envIntensity: 0.12, // 환경광 세기 (어두운 기지라 낮게)
    lampColor: '#8fd6ff', // 천장 조명 색
    lampIntensity: 60,
    lampGlow: 6, // 천장 조명 기구가 빛나는 밝기
    lampDistance: 18, // 조명이 닿는 거리 (m)
    lampAngle: 55, // 조명 퍼지는 각도 (도)
    lampPenumbra: 0.6, // 조명 가장자리 부드러움
    lampHeight: 4.6, // 조명 높이 (m)
    accentColor: '#ff5a1f', // 벽의 주황 경고등 색
    accentIntensity: 4, // 경고등 밝기 (빛 번짐에 쓰임)
    stripColor: '#6fe3ff', // 벽 아래 띠 조명 색
    stripIntensity: 3,
    shadowBias: -0.0005,
  },
  render: {
    pixelRatioMax: 2, // 화면 선명도 상한 (높을수록 선명하고 무거움)
    shadowMapSize: 1024, // 그림자 해상도
    multisampling: 4, // 계단 현상 줄이기 (0이면 끔)
    bloomIntensity: 0.9, // 빛 번짐 세기
    bloomThreshold: 0.6, // 빛 번짐이 시작되는 밝기
    bloomSmoothing: 0.2,
    bloomRadius: 0.7,
    vignetteOffset: 0.3, // 화면 가장자리 어둡게 시작 위치
    vignetteDarkness: 0.6, // 화면 가장자리 어둡기
  },
  feel: {
    // 쏘기
    recoilPitch: 2.2, // 쏠 때 화면이 위로 튀는 각도 (도)
    recoilRecover: 14, // 반동이 돌아오는 빠르기
    weaponKickBack: 0.07, // 총이 뒤로 밀리는 거리 (m)
    weaponKickRot: 10, // 총구가 들리는 각도 (도)
    slideTravel: 0.025, // 쏠 때 총 윗부분(슬라이드)이 뒤로 밀리는 거리 (m)
    muzzleFlashTime: 0.05, // 총구 화염이 보이는 시간 (초)
    muzzleFlashSize: 0.25,
    muzzleLightIntensity: 25,
    muzzleColor: '#ffb060', // 총구 빛 색
    shakeShot: 0.12, // 쏠 때 화면 흔들림 (0~1)
    // 흔들림 공통
    shakeMaxAngle: 2.5, // 흔들림 최대 각도 (도)
    shakeDecay: 2.2, // 흔들림 줄어드는 빠르기 (초당)
    shakeFrequency: 28, // 흔들림 빠르기
    // 맞히기
    hitstopTime: 0.05, // 맞히는 순간 멈추는 시간 (초)
    sparkCount: 16, // 불꽃 개수
    sparkSpeed: 7,
    sparkLife: 0.25,
    sparkColor: '#ffc46b',
    sparkSize: 0.03, // 불꽃 굵기 (m)
    enemyFlashTime: 0.12, // 맞은 적이 하얗게 번쩍이는 시간
    hitmarkerTime: 0.15, // 히트 마커가 보이는 시간
    damageNumberTime: 0.7, // 데미지 숫자가 떠 있는 시간
    decalSize: 0.12, // 탄흔 크기 (m)
    decalMax: 40, // 탄흔 최대 개수
    // 맞기
    shakeHurt: 0.45,
    hurtFlashTime: 0.4, // 화면 가장자리가 붉게 깜빡이는 시간
    healthShakeTime: 0.35, // 체력 바가 흔들리는 시간
    // 처치
    shakeKill: 0.5,
    killSlowmoTime: 0.4, // 처치 순간 느려지는 시간 (실제 초)
    killSlowmoScale: 0.3, // 느려질 때 시간 배율
    explosionCount: 40,
    explosionSpeed: 4,
    explosionLife: 0.6,
    explosionColor: '#ff7a2a',
    explosionSize: 0.9, // 폭발 불덩이 크기 (m)
    debrisCount: 14, // 파편 개수
    debrisSpeed: 6,
    debrisLife: 1.4,
    debrisSize: 0.12, // 파편 크기 (m)
    // 조준선 (적이 쏘기 전 경고)
    laserColor: '#ff2a2a',
    beamStopShort: 0.8, // 조준선·궤적이 플레이어 눈 앞 이 거리(m)에서 멈춘다
    beamWidth: 0.015, // 조준선·궤적 굵기 (m, 다시 시작 때 적용)
    tracerTime: 0.06, // 적 총알 궤적이 보이는 시간
    // 소리
    volume: 0.6,
    impactVolume: 0.4, // 벽에 맞는 소리 크기 (다른 소리 대비)
    pitchVariation: 0.08, // 같은 소리를 낼 때마다 음 높이를 바꾸는 폭 (±)
  },
  debug: {
    effectsOff: false, // 후처리와 피드백 연출을 한 번에 끈다
    showColliders: false, // 충돌체 선 표시
    timeScale: 1, // 시간 배율
  },
};

// 디버그 패널에 보이는 이름과 슬라이더 범위. CONFIG에 값을 추가하면 여기에도 추가한다.
// _name: 폴더 이름, 나머지: 항목 이름(name)과 범위(min, max, step). 배열(배치 목록)은 패널에 넣지 않는다.
export const CONFIG_UI = {
  world: {
    _name: '세계',
    maxStep: { name: '최대 프레임 시간', min: 1 / 120, max: 1 / 10, step: 0.001 },
  },
  level: {
    _name: '레벨 (다시 시작 때 적용)',
    width: { name: '방 가로', min: 16, max: 60, step: 1 },
    depth: { name: '방 세로', min: 20, max: 60, step: 1 },
    wallHeight: { name: '벽 높이', min: 3, max: 10, step: 0.5 },
    tileSize: { name: '무늬 크기', min: 0.5, max: 5, step: 0.25 },
    lampLength: { name: '천장 조명 길이', min: 0.2, max: 4, step: 0.1 },
    accentSize: { name: '경고등 크기', min: 0.1, max: 2, step: 0.05 },
    accentHeight: { name: '경고등 높이', min: 0.5, max: 8, step: 0.1 },
    stripHeight: { name: '띠 조명 두께', min: 0.01, max: 0.3, step: 0.01 },
    stripY: { name: '띠 조명 높이', min: 0, max: 3, step: 0.05 },
    barrelRadius: { name: '드럼통 반지름', min: 0.2, max: 0.6, step: 0.05 },
    barrelHeight: { name: '드럼통 높이', min: 0.5, max: 1.5, step: 0.05 },
  },
  player: {
    _name: '플레이어',
    spawnX: { name: '시작 X (다시 시작 때)', min: -12, max: 12, step: 0.5 },
    spawnZ: { name: '시작 Z (다시 시작 때)', min: -16, max: 16, step: 0.5 },
    moveSpeed: { name: '이동 속도', min: 1, max: 12, step: 0.1 },
    height: { name: '키 (다시 시작 때)', min: 1, max: 2.5, step: 0.05 },
    radius: { name: '몸 반지름 (다시 시작 때)', min: 0.2, max: 0.6, step: 0.05 },
    eyeHeight: { name: '눈 높이', min: 0.8, max: 2.2, step: 0.05 },
    lookSensitivity: { name: '마우스 감도', min: 0.02, max: 0.5, step: 0.01 },
    maxPitch: { name: '최대 위아래 각도', min: 45, max: 89, step: 1 },
    health: { name: '최대 체력', min: 10, max: 300, step: 5 },
    fireInterval: { name: '연사 간격', min: 0.05, max: 1, step: 0.01 },
    damage: { name: '한 발 피해', min: 1, max: 100, step: 1 },
    range: { name: '사거리', min: 10, max: 200, step: 5 },
  },
  enemy: {
    _name: '적',
    health: { name: '체력', min: 10, max: 500, step: 5 },
    moveSpeed: { name: '이동 속도', min: 0.5, max: 8, step: 0.1 },
    height: { name: '키 (다시 시작 때)', min: 1, max: 3, step: 0.05 },
    radius: { name: '몸 반지름 (다시 시작 때)', min: 0.2, max: 0.8, step: 0.05 },
    eyeHeight: { name: '눈 높이', min: 0.5, max: 2.5, step: 0.05 },
    gunHeight: { name: '총구 높이', min: 0.3, max: 2.5, step: 0.05 },
    gunForward: { name: '총구 앞쪽 거리', min: 0, max: 1, step: 0.05 },
    turnSpeed: { name: '도는 속도', min: 90, max: 1440, step: 10 },
    aimTime: { name: '조준 시간', min: 0.1, max: 3, step: 0.05 },
    fireCooldown: { name: '사격 간격', min: 0.1, max: 3, step: 0.05 },
    shotsPerPeek: { name: '한 자리 사격 수', min: 1, max: 10, step: 1 },
    damage: { name: '한 발 피해', min: 1, max: 50, step: 1 },
    hitChanceNear: { name: '가까울 때 명중률', min: 0, max: 1, step: 0.01 },
    hitChanceFar: { name: '멀 때 명중률', min: 0, max: 1, step: 0.01 },
    farDistance: { name: '먼 거리 기준', min: 5, max: 60, step: 1 },
    lostSightTime: { name: '안 보일 때 기다림', min: 0.2, max: 5, step: 0.1 },
    hitStunTime: { name: '맞으면 멈춤', min: 0, max: 1, step: 0.01 },
    startDelay: { name: '첫 행동까지', min: 0, max: 5, step: 0.1 },
    tint: { name: '몸 색' },
  },
  scene: {
    _name: '배경',
    background: { name: '배경색' },
    fogColor: { name: '안개 색' },
    fogDensity: { name: '안개 짙기', min: 0, max: 0.15, step: 0.001 },
  },
  camera: {
    _name: '카메라',
    fov: { name: '시야각', min: 50, max: 110, step: 1 },
    near: { name: '가까운 한계', min: 0.01, max: 0.5, step: 0.01 },
    far: { name: '먼 한계', min: 50, max: 1000, step: 10 },
  },
  weapon: {
    _name: '총 위치',
    offsetX: { name: '좌우', min: -0.5, max: 0.5, step: 0.01 },
    offsetY: { name: '위아래', min: -0.5, max: 0.2, step: 0.01 },
    offsetZ: { name: '앞뒤', min: -1, max: -0.1, step: 0.01 },
    scale: { name: '크기', min: 0.3, max: 3, step: 0.05 },
    swayAmount: { name: '걸을 때 흔들림', min: 0, max: 0.06, step: 0.001 },
    swaySpeed: { name: '흔들림 빠르기', min: 1, max: 20, step: 0.5 },
    envBoost: { name: '총 밝기', min: 0, max: 10, step: 0.1 },
  },
  light: {
    _name: '조명',
    envIntensity: { name: '환경광 세기', min: 0, max: 1, step: 0.01 },
    lampColor: { name: '천장 조명 색' },
    lampIntensity: { name: '천장 조명 세기', min: 0, max: 300, step: 1 },
    lampGlow: { name: '조명 기구 밝기', min: 0, max: 30, step: 0.5 },
    lampDistance: { name: '천장 조명 거리', min: 2, max: 40, step: 0.5 },
    lampAngle: { name: '천장 조명 각도', min: 10, max: 89, step: 1 },
    lampPenumbra: { name: '조명 가장자리', min: 0, max: 1, step: 0.01 },
    lampHeight: { name: '조명 높이', min: 2, max: 10, step: 0.1 },
    accentColor: { name: '경고등 색' },
    accentIntensity: { name: '경고등 밝기', min: 0, max: 20, step: 0.1 },
    stripColor: { name: '띠 조명 색' },
    stripIntensity: { name: '띠 조명 밝기', min: 0, max: 20, step: 0.1 },
    shadowBias: { name: '그림자 보정', min: -0.005, max: 0.005, step: 0.0001 },
  },
  render: {
    _name: '화면 효과',
    pixelRatioMax: { name: '선명도 상한', min: 0.5, max: 3, step: 0.25 },
    shadowMapSize: { name: '그림자 해상도', min: 256, max: 4096, step: 256 },
    multisampling: { name: '계단 현상 줄이기', min: 0, max: 8, step: 1 },
    bloomIntensity: { name: '빛 번짐 세기', min: 0, max: 3, step: 0.05 },
    bloomThreshold: { name: '빛 번짐 시작 밝기', min: 0, max: 2, step: 0.01 },
    bloomSmoothing: { name: '빛 번짐 부드러움', min: 0, max: 1, step: 0.01 },
    bloomRadius: { name: '빛 번짐 반경', min: 0, max: 1, step: 0.01 },
    vignetteOffset: { name: '가장자리 시작', min: 0, max: 1, step: 0.01 },
    vignetteDarkness: { name: '가장자리 어둡기', min: 0, max: 1, step: 0.01 },
  },
  feel: {
    _name: '연출',
    recoilPitch: { name: '반동 각도', min: 0, max: 10, step: 0.1 },
    recoilRecover: { name: '반동 회복 빠르기', min: 1, max: 40, step: 0.5 },
    weaponKickBack: { name: '총 밀림', min: 0, max: 0.3, step: 0.005 },
    weaponKickRot: { name: '총구 들림', min: 0, max: 40, step: 0.5 },
    slideTravel: { name: '슬라이드 밀림', min: 0, max: 0.06, step: 0.001 },
    muzzleFlashTime: { name: '총구 화염 시간', min: 0.01, max: 0.2, step: 0.005 },
    muzzleFlashSize: { name: '총구 화염 크기', min: 0.05, max: 1, step: 0.01 },
    muzzleLightIntensity: { name: '총구 빛 세기', min: 0, max: 100, step: 1 },
    muzzleColor: { name: '총구 빛 색' },
    shakeShot: { name: '쏠 때 흔들림', min: 0, max: 1, step: 0.01 },
    shakeMaxAngle: { name: '흔들림 최대 각도', min: 0, max: 10, step: 0.1 },
    shakeDecay: { name: '흔들림 줄어듦', min: 0.2, max: 10, step: 0.1 },
    shakeFrequency: { name: '흔들림 빠르기', min: 1, max: 60, step: 1 },
    hitstopTime: { name: '히트스톱 시간', min: 0, max: 0.3, step: 0.005 },
    sparkCount: { name: '불꽃 개수', min: 0, max: 60, step: 1 },
    sparkSpeed: { name: '불꽃 속도', min: 0, max: 20, step: 0.5 },
    sparkLife: { name: '불꽃 시간', min: 0.05, max: 1, step: 0.01 },
    sparkColor: { name: '불꽃 색' },
    sparkSize: { name: '불꽃 굵기', min: 0.005, max: 0.2, step: 0.005 },
    enemyFlashTime: { name: '적 번쩍임 시간', min: 0, max: 0.5, step: 0.01 },
    hitmarkerTime: { name: '히트 마커 시간', min: 0.05, max: 0.5, step: 0.01 },
    damageNumberTime: { name: '데미지 숫자 시간', min: 0.2, max: 2, step: 0.05 },
    decalSize: { name: '탄흔 크기', min: 0.03, max: 0.5, step: 0.01 },
    decalMax: { name: '탄흔 최대 개수', min: 0, max: 200, step: 1 },
    shakeHurt: { name: '맞을 때 흔들림', min: 0, max: 1, step: 0.01 },
    hurtFlashTime: { name: '피격 깜빡임 시간', min: 0.05, max: 1.5, step: 0.05 },
    healthShakeTime: { name: '체력 바 흔들림 시간', min: 0, max: 1, step: 0.05 },
    shakeKill: { name: '처치 흔들림', min: 0, max: 1, step: 0.01 },
    killSlowmoTime: { name: '처치 슬로모션 시간', min: 0, max: 2, step: 0.05 },
    killSlowmoScale: { name: '슬로모션 배율', min: 0.05, max: 1, step: 0.05 },
    explosionCount: { name: '폭발 개수', min: 0, max: 150, step: 1 },
    explosionSpeed: { name: '폭발 속도', min: 0, max: 15, step: 0.5 },
    explosionLife: { name: '폭발 시간', min: 0.1, max: 2, step: 0.05 },
    explosionColor: { name: '폭발 색' },
    explosionSize: { name: '폭발 크기', min: 0.1, max: 3, step: 0.05 },
    debrisCount: { name: '파편 개수', min: 0, max: 60, step: 1 },
    debrisSpeed: { name: '파편 속도', min: 0, max: 20, step: 0.5 },
    debrisLife: { name: '파편 시간', min: 0.2, max: 4, step: 0.1 },
    debrisSize: { name: '파편 크기', min: 0.02, max: 0.5, step: 0.01 },
    laserColor: { name: '조준선 색' },
    beamStopShort: { name: '조준선 끝 여유', min: 0, max: 3, step: 0.05 },
    beamWidth: { name: '조준선 굵기 (새로고침 때)', min: 0.005, max: 0.1, step: 0.005 },
    tracerTime: { name: '적 총알 궤적 시간', min: 0.01, max: 0.3, step: 0.01 },
    volume: { name: '소리 크기', min: 0, max: 1, step: 0.01 },
    impactVolume: { name: '벽 맞는 소리 크기', min: 0, max: 1, step: 0.01 },
    pitchVariation: { name: '음 높이 변화', min: 0, max: 0.3, step: 0.01 },
  },
  debug: {
    _name: '디버그',
    effectsOff: { name: '연출 끄기' },
    showColliders: { name: '충돌체 표시' },
    timeScale: { name: '시간 배율', min: 0.1, max: 2, step: 0.05 },
  },
};
