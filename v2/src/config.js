// 게임의 모든 수치. 단위: 1 = 1m, 시간은 초, 각도는 도(degree).
// 게임 내용 문서가 아직 없어서 아래 값은 모두 임시값이다.
export const CONFIG = {
  game: {
    timeLimit: 60, // 이 시간 동안 버티면 승리
  },
  arena: {
    size: 30, // 바닥 한 변 길이
    wallHeight: 1,
    groundColor: '#3a4a5c',
    wallColor: '#56677a',
  },
  player: {
    moveSpeed: 6,
    dashSpeed: 18,
    dashTime: 0.18,
    dashCooldown: 0.8,
    maxHp: 5,
    hitInvincibleTime: 1, // 맞은 뒤 무적 시간
    color: '#4fc3f7',
    hitColor: '#ff5252',
    body: {
      radius: 0.4,
      height: 1.8,
    },
  },
  enemy: {
    moveSpeed: 3,
    spawnInterval: 1.5,
    maxCount: 20,
    spawnMargin: 2, // 벽에서 이만큼 안쪽에 생성
    color: '#ff8a65',
    body: {
      radius: 0.5,
    },
  },
  camera: {
    distance: 16,
    pitchDeg: 55, // 내려다보는 각도
    fovDeg: 50,
  },
  light: {
    sunIntensity: 2.5,
    ambientIntensity: 0.6,
    skyColor: '#1b2330',
  },
};
