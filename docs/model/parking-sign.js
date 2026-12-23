import { drawSign } from '../parking-print.js'
import { box, cylinder, decal, group, shade, texture, white } from './primitives.js'

// 손잡이나 받침 없이 두 흰색 판과 상단 경첩만으로 세우는 A형 표지판이다.
export function parkingSign(front) {
  const sign = group(front, -0.84, 0, 0.78, -0.06)
  const ink = texture(512, 576, drawSign)
  const hingeY = 1.32
  const angle = 0.31
  const length = hingeY / Math.cos(angle)
  shade(front, -0.84, 0.014, 0.78, 1.42, 1.36, 0.42, true, 28)
  for (const direction of [0, Math.PI]) {
    const panel = group(sign, 0, hingeY, 0, direction)
    panel.rotation.order = 'YXZ'
    panel.rotation.x = -angle
    box(panel, white, 0, -length / 2, 0, 0.98, length, 0.064, 0.028)
    decal(panel, ink, 0, -length / 2, 0.034, 0.815, 0.96)
  }
  cylinder(sign, '#dd3b32', 0, hingeY, 0, 0.05, 0.05, 0.99).rotation.z = Math.PI / 2
  return sign
}
