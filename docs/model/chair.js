import * as T from '../assets/three.min.js'
import { group, mesh, shade } from './primitives.js'
import { lowPower } from '../quality.js'

// 야외용 일체형 플라스틱 의자. 등판, 팔걸이와 좌판의 모서리를 둥글게 사출한 형태다.
const red = new T.MeshStandardMaterial({ color: '#ed1116', roughness: 0.245 })
function molded(shape, thickness = 0.046) {
  return new T.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelSegments: lowPower ? 1 : 3,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    curveSegments: lowPower ? 4 : 12
  }).translate(0, 0, -thickness / 2)
}

// 등받이의 길쭉한 통풍구와 상단 손잡이를 실제 구멍으로 뚫는다.
function slot(shape, x, y, w, h) {
  const hole = new T.Path()
  const r = Math.min(w, h) / 2
  hole.moveTo(x + r, y)
  hole.lineTo(x + w - r, y)
  hole.quadraticCurveTo(x + w, y, x + w, y + r)
  hole.lineTo(x + w, y + h - r)
  hole.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  hole.lineTo(x + r, y + h)
  hole.quadraticCurveTo(x, y + h, x, y + h - r)
  hole.lineTo(x, y + r)
  hole.quadraticCurveTo(x, y, x + r, y)
  shape.holes.push(hole)
}

function backrest() {
  const s = new T.Shape()
  s.moveTo(-0.36, 0)
  s.lineTo(-0.405, 0.55)
  s.bezierCurveTo(-0.408, 0.78, 0.408, 0.78, 0.405, 0.55)
  s.lineTo(0.36, 0)
  s.closePath()
  slot(s, -0.142, 0.571, 0.284, 0.083)
  for (let i = -3; i <= 3; i++) slot(s, i * 0.088 - 0.028, 0.117, 0.056, 0.413 - 0.005 * i * i)
  const geometry = molded(s)
  // 등을 감싸는 원호를 만들고 위로 갈수록 뒤로 젖힌다.
  const p = geometry.attributes.position
  for (let i = 0; i < p.count; i++) {
    p.setZ(i, p.getZ(i) + 0.65 * p.getX(i) ** 2 - 0.19 * p.getY(i))
  }
  geometry.computeVertexNormals()
  return geometry
}

function seat() {
  const s = new T.Shape()
  s.moveTo(-0.375, -0.25)
  s.quadraticCurveTo(-0.375, -0.369, -0.26, -0.37)
  s.quadraticCurveTo(0, -0.39, 0.26, -0.37)
  s.quadraticCurveTo(0.375, -0.369, 0.375, -0.25)
  s.lineTo(0.366, 0.23)
  s.quadraticCurveTo(0.364, 0.36, 0.238, 0.36)
  s.lineTo(-0.238, 0.36)
  s.quadraticCurveTo(-0.364, 0.36, -0.366, 0.23)
  s.closePath()
  for (let i = -2; i <= 2; i++) slot(s, i * 0.081 - 0.019, -0.16, 0.038, 0.32)
  return molded(s, 0.057).rotateX(-Math.PI / 2)
}

// 팔걸이에서 앞다리로 이어지는 단면과 벌어진 뒷다리를 좌우로 복제한다.
function sideFrame() {
  const s = new T.Shape()
  s.moveTo(-0.359, 0.006)
  s.lineTo(-0.261, 0.006)
  s.lineTo(-0.169, 0.65)
  s.quadraticCurveTo(-0.16, 0.729, -0.075, 0.733)
  s.lineTo(0.217, 0.74)
  s.lineTo(0.275, 0.53)
  s.lineTo(0.207, 0.006)
  s.lineTo(0.312, 0.006)
  s.lineTo(0.355, 0.55)
  s.lineTo(0.302, 0.868)
  s.bezierCurveTo(0.18, 0.794, -0.272, 0.884, -0.278, 0.717)
  s.closePath()
  return molded(s, 0.056).rotateY(Math.PI / 2)
}
const parts = { seat: seat(), back: backrest(), side: sideFrame() }

export function redChair(front, x, angle) {
  const chair = group(front, x, 0, 0.64, angle)
  shade(chair, 0, 0.009, 0, 1.2, 1.12, 0.56, true, 25)
  mesh(chair, parts.seat, red, 0, 0.498, 0)
  mesh(chair, parts.back, red, 0, 0.49, -0.335)
  for (const side of [-1, 1]) {
    const frame = mesh(chair, parts.side, red, 0.389 * side, 0, 0)
    frame.rotation.z = side * 0.053
  }
}
