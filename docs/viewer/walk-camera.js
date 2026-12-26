import { MathUtils } from '../assets/three.min.js'

const { clamp, degToRad, lerp, radToDeg, smoothstep } = MathUtils
const centerX = 0.55,
  eye = 1.58,
  entranceZ = 1.35

// 외부 직교 카메라에서 문 앞 시점으로 접근한 뒤 실제 출입구를 지나 홀 안에서 시선을 돌린다.
export function walkInside(camera, gaze, source, progress, width, height) {
  const align = smoothstep(progress, 0, 0.42)
  const walk = smoothstep(progress, 0.37, 0.9)
  const look = smoothstep(progress, 0.78, 1)
  const fov = clamp(radToDeg(2 * Math.atan((1.12 * height) / width)), 68, 94)
  const distance = 5 * Math.pow(36, 1 - align)
  // 시야각 대신 화면에 보이는 높이를 보간해 입장 초반에 건물이 작아지지 않게 한다.
  const viewHeight = lerp(source.height, 10 * Math.tan(degToRad(fov / 2)), align)
  camera.fov = radToDeg(2 * Math.atan(viewHeight / (2 * distance)))
  camera.setViewOffset(width, height, source.offsetX * (1 - align), source.offsetY * (1 - align), width, height)
  camera.rotation.set(-source.tilt * (1 - align), source.angle * (1 - align), 0, 'YXZ')
  camera.position.set(0, 0, distance).applyQuaternion(camera.quaternion)
  camera.position.x += centerX * align
  camera.position.y += lerp(source.centerY, eye, align)
  camera.position.z += entranceZ * align - 5.94 * walk
  if (look > 0) camera.rotation.set(gaze.pitch * look, gaze.yaw * look, 0, 'YXZ')
}
