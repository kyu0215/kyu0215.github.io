import { MathUtils, Vector3 } from '../assets/three.module.min.js'

const { lerp, smoothstep, radToDeg } = MathUtils

// 회전한 매장에서도 먼저 정면을 찾고, 표지판의 인쇄면을 향해 카메라를 이동한다.
export function faceParkingSign(camera, sign, source, progress, width, height) {
  const turn = smoothstep(progress, 0, 0.6)
  const approach = smoothstep(progress, 0.12, 0.85)
  const target = sign.localToWorld(new Vector3(0, 0.68, 0.22))
  const yaw = sign.rotation.y + 0.22
  const delta = Math.atan2(Math.sin(source.angle - yaw), Math.cos(source.angle - yaw))
  camera.rotation.set(-lerp(source.tilt, 0.32, turn), yaw + delta * (1 - turn), 0, 'YXZ')

  // 세로 화면에서도 양쪽 다리가 잘리지 않도록 가로와 세로 중 더 넓은 시야를 쓴다.
  const finalHeight = Math.max(2.55, (1.95 * height) / width)
  const viewHeight = source.height * Math.pow(finalHeight / source.height, approach)
  const distance = 180 * Math.pow(3.15 / 180, smoothstep(progress, 0, 0.85))
  camera.fov = radToDeg(2 * Math.atan(viewHeight / (2 * distance)))
  camera.setViewOffset(width, height, source.offsetX * (1 - turn), source.offsetY * (1 - turn), width, height)
  camera.position.set(0, 0, distance).applyQuaternion(camera.quaternion)
  camera.position.x += target.x * approach
  camera.position.y += lerp(3.25, target.y, approach)
  camera.position.z += target.z * approach
}
