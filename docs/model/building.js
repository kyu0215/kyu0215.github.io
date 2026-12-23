import { ExtrudeGeometry, Shape, ShapeGeometry } from '../assets/three.module.min.js'
import { mesh, box, group, coral, shade, decal, texture } from './primitives.js'

const pi = Math.PI

// 바닥 타일 중 건물에 완전히 가려지는 부분은 생략한다.
function addPavement(base) {
  shade(base, 0.06, -0.391, 0.04, 11.64, 7.92, 0.42, true, 14)
  shade(base, 0.26, -0.396, -0.05, 13.6, 9.26, 0.23, true, 21)
  box(base, '#726363', 0, -0.21, 0, 9.34, 0.36, 6.36, 0.08)
  box(base, '#b39d98', 0, -0.05, 0, 9.28, 0.068, 6.3)
  for (let i = 0; i < 13; i++)
    for (let j = 0; j < 9; j++) {
      if (Math.abs(i - 6) < 5 && j > 2 && j < 8) continue
      box(
        base,
        ['#e1cdc7', '#ddc9c3', '#e6d4ce'][(i * 7 + j * 5) % 3],
        (i - 6) * 0.71,
        -0.025,
        (4 - j) * 0.7,
        0.708,
        0.05,
        0.698,
        0.015
      )
    }
  shade(base, 0, 0.004, -0.54, 9.18, 5.46, 0.88, true, 10)
}

// 층을 나누지 않고 건물의 단차가 있는 윤곽을 뒤에서 앞으로 한 번에 뽑는다.
function addExterior(face) {
  const depth = 4.04
  const edge = 0.04
  const profile = new Shape()
  profile.moveTo(-3.96, 0.05)
  profile.lineTo(3.96, 0.05)
  profile.lineTo(3.96, 5.62)
  profile.lineTo(3.475, 5.62)
  profile.lineTo(3.475, 6.5)
  profile.lineTo(-3.96, 6.5)
  profile.closePath()
  const shell = new ExtrudeGeometry(profile, {
    depth: depth - 2 * edge,
    bevelThickness: edge,
    bevelSize: edge,
    bevelSegments: 4
  })
  // 기본 앞뒷면을 제외하고 정면에만 창과 문 자리를 비운다.
  shell.setDrawRange(shell.groups[0].count, Infinity)
  mesh(face, shell, coral, 0, 0, -depth + edge)
  const rear = new ShapeGeometry(profile)
  rear.setIndex(Array.from(rear.index.array).reverse())
  rear.computeVertexNormals()
  mesh(face, rear, coral, 0, 0, -depth)
  const front = profile.clone()
  const opening = new Shape()
  opening.moveTo(-3.48, 0.081)
  opening.lineTo(-3.48, 2.59)
  opening.lineTo(3.31, 2.59)
  opening.lineTo(3.31, 0.081)
  opening.closePath()
  front.holes.push(opening)
  mesh(face, new ShapeGeometry(front), coral, 0, 0, 0)

  // 양쪽 옆면과 뒷면 하단을 ㄷ자 몰딩 하나로 감싸 모서리에 틈이 생기지 않게 한다.
  const trim = new Shape()
  trim.moveTo(-4.015, 0.035)
  trim.lineTo(-4.015, depth + 0.015)
  trim.lineTo(4.015, depth + 0.015)
  trim.lineTo(4.015, 0.035)
  trim.lineTo(3.93, 0.035)
  trim.lineTo(3.93, depth - 0.07)
  trim.lineTo(-3.93, depth - 0.07)
  trim.lineTo(-3.93, 0.035)
  trim.closePath()
  const band = new ExtrudeGeometry(trim, {
    depth: 0.24,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 3
  })
  mesh(face, band, '#87726c', 0, 0.017, 0).rotation.x = -pi / 2
}

// 실내 쪽 벽과 바닥, 정문 왼쪽 기둥을 배치한다.
function addWalls(face) {
  box(face, coral, -0.248, 1.34, -0.1, 0.34, 2.68, 0.2)
  box(face, '#473933', -0.04, 0.056, -2.02, 7.93, 0.11, 4.01)
  box(face, '#945131', 0, 1.35, -3.8, 7.42, 2.7, 0.2)
  box(face, '#865438', -3.46, 1.35, -2, 0.08, 2.68, 3.99)
  box(face, '#865438', 3.27, 1.35, -2, 0.08, 2.68, 3.99)
  box(face, '#523123', 0, 2.65, -1.94, 7.15, 0.12, 3.84)
  for (let i = -3; i <= 3; i++) {
    box(face, '#643520', i, 1.35, -3.66, 0.09, 2.7, 0.16)
  }
}

// 빈 옥상 바닥에 난간과 모서리 그림자를 더한다.
function addRoof(base) {
  const roof = group(base, -0.24, 6.54, -0.67)
  box(roof, '#988d96', 0, 0, 0, 7.5, 0.06, 4.03)
  const roofShade = texture(512, 256, (c, w, h) => {
    c.shadowColor = '#24161895'
    c.shadowBlur = 26
    c.strokeStyle = '#332121'
    c.lineWidth = 30
    c.strokeRect(0, 0, w, h)
  })
  decal(roof, roofShade, 0, 0.031, 0, 7.42, 3.93).rotation.x = -pi / 2
  for (const i of [-1, 1]) {
    box(roof, '#cbbcbc', i * 3.68, 0.125, 0, 0.23, 0.33, 4.06)
  }
  box(roof, '#d4c4c4', 0, 0.13, -1.93, 7.57, 0.34, 0.24)
  box(roof, coral, 0, 0.113, 1.955, 7.66, 0.36, 0.26)
  box(roof, '#ff897b', 0, 0.242, 1.968, 7.73, 0.19, 0.38, 0.036)
}

// 전면 간판과 출입구의 기준점이 될 그룹을 반환한다.
export function buildShell(scene) {
  const base = group(scene, 0, 0, 0)
  addPavement(base)
  const face = group(base, 0, 0, 1.35)
  addWalls(face)
  addExterior(face)
  addRoof(base)
  return face
}
