import * as T from '../assets/three.min.js'
import { box, cylinder, decal, group, mesh, oval, texture, white } from './primitives.js'

// 전구와 촛불처럼 주변 밝기와 관계없이 빛나는 색을 만든다.
const glows = new Map()
export function glow(color) {
  if (!glows.has(color)) glows.set(color, new T.MeshBasicMaterial({ color }))
  return glows.get(color)
}

// 두 점을 잇는 가는 막대로 전선, 나뭇가지, 풍선 끈을 만든다.
const stick = new T.CylinderGeometry(1, 1, 1, 7)
const up = new T.Vector3(0, 1, 0)
export function rod(parent, color, from, to, radius) {
  const start = new T.Vector3(...from)
  const line = new T.Vector3(...to).sub(start)
  const part = mesh(parent, stick, color, ...start.addScaledVector(line, 0.5))
  part.scale.set(radius, line.length(), radius)
  part.quaternion.setFromUnitVectors(up, line.normalize())
  return part
}

// 옆모습의 절반을 한 바퀴 돌려 이음새 없이 둥근 모양을 만든다. 점은 [반지름, 높이]로 적는다.
export function turned(parent, color, profile) {
  const curve = new T.SplineCurve(profile.map(([r, y]) => new T.Vector2(r, y)))
  return mesh(parent, new T.LatheGeometry(curve.getPoints(28), 32), color, 0, 0, 0)
}

// 간판과 2층 창문 사이에 줄을 늘어뜨리고 일정한 간격마다 장식을 단다.
export function garland(front, { swags = 4, each = 6, sag = 0.24, z = 0.3, wire = '#3b2f2b' }, hang) {
  const from = -3.45,
    to = 3.85,
    top = 4.17
  const point = (step) => {
    const part = (step / each) % 1
    return [from + ((to - from) * step) / (swags * each), top - 4 * sag * part * (1 - part), z]
  }
  for (let i = 0; i < swags * each; i++) {
    rod(front, wire, point(i), point(i + 1), 0.011)
    hang(...point(i + 0.5), i)
  }
}

export function lantern(parent, x, y, z, size = 1) {
  const g = group(parent, x, y, z)
  g.scale.setScalar(size)
  cylinder(g, '#6b3a22', 0, 0.24, 0, 0.012, 0.012, 0.2)
  cylinder(g, glow('#ff5a48'), 0, 0.075, 0, 0.115, 0.15, 0.15)
  cylinder(g, glow('#3d7fe0'), 0, -0.075, 0, 0.15, 0.115, 0.15)
  for (const side of [-1, 1]) cylinder(g, '#f2c14b', 0, side * 0.16, 0, 0.12, 0.12, 0.028)
  cylinder(g, '#f2c14b', 0, 0, 0, 0.156, 0.156, 0.022)
  cylinder(g, '#d8302a', 0, -0.23, 0, 0.012, 0.03, 0.12)
}

// 화분에 심은 나무. 가지 끝마다 꽃이나 열매를 단다.
export function pottedTree(front, x, z, tip) {
  const g = group(front, x, 0, z)
  cylinder(g, white, 0, 0.21, 0, 0.29, 0.21, 0.42)
  cylinder(g, '#51371d', 0, 0.425, 0, 0.26, 0.26, 0.01)
  const bark = '#6a4632'
  rod(g, bark, [0, 0.4, 0], [0.07, 1.05, 0], 0.055)
  rod(g, bark, [0.07, 1.03, 0], [-0.04, 1.62, 0.03], 0.042)
  for (let i = 0; i < 11; i++) {
    const angle = i * 2.4
    const low = 0.95 + i * 0.066
    const reach = 0.5 - i * 0.02
    const end = [Math.cos(angle) * reach, low + 0.4, Math.sin(angle) * reach]
    rod(g, bark, [0.03, low, 0.01], end, 0.02)
    tip(g, end, i)
  }
  return g
}

// 세로 골이 있는 호박. 얼굴은 표면의 곡선을 따라 구부려 붙인다.
const pumpkinRadius = (angle) => 1 - 0.1 * Math.abs(Math.cos(angle * 5)) ** 3
const pumpkinShape = new T.SphereGeometry(1, 60, 18)
{
  const { position } = pumpkinShape.attributes
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      z = position.getZ(i)
    const r = pumpkinRadius(Math.atan2(x, z) + Math.PI / 10)
    position.setXYZ(i, x * r, position.getY(i) * 0.8, z * r)
  }
  pumpkinShape.computeVertexNormals()
}
function faceShape() {
  const eye = (side) =>
    new T.Shape([
      [side * 0.13, 0.1],
      [side * 0.47, 0.13],
      [side * 0.32, 0.4]
    ].map(([x, y]) => new T.Vector2(x, y)))
  const mouth = new T.Shape(
    [
      [-0.55, -0.06],
      [-0.36, -0.13],
      [-0.27, -0.05],
      [-0.15, -0.17],
      [0.15, -0.17],
      [0.27, -0.05],
      [0.36, -0.13],
      [0.55, -0.06],
      [0.4, -0.31],
      [0.17, -0.4],
      [0.1, -0.31],
      [-0.1, -0.31],
      [-0.17, -0.4],
      [-0.4, -0.31]
    ].map(([x, y]) => new T.Vector2(x, y))
  )
  const geometry = new T.ShapeGeometry([eye(-1), eye(1), mouth])
  const { position } = geometry.attributes
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      y = position.getY(i)
    position.setZ(i, Math.sqrt(1 - x * x - (y / 0.8) ** 2) + 0.035)
  }
  return geometry
}
const pumpkinFace = faceShape()
export function pumpkin(parent, x, y, z, size, angle = 0.3, face = true) {
  const g = group(parent, x, y + size * 0.76, z, angle)
  g.scale.setScalar(size)
  mesh(g, pumpkinShape, '#f07a1c', 0, 0, 0)
  rod(g, '#5e6b2a', [0, 0.7, 0], [0.08, 1.02, 0.03], 0.1)
  if (face) mesh(g, pumpkinFace, glow('#ffe06a'), 0, 0, 0)
  return g
}

export function ghost(parent, x, y, z, size, angle = 0.2) {
  const g = group(parent, x, y, z, angle)
  g.scale.setScalar(size)
  turned(g, '#fdf8ff', [
    [0.41, 0.08],
    [0.385, 0.3],
    [0.36, 0.6],
    [0.27, 0.86],
    [0.14, 0.965],
    [0.001, 0.99]
  ])
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4
    oval(g, '#fdf8ff', Math.sin(a) * 0.31, 0.1, Math.cos(a) * 0.31, 0.13, 0.12, 0.13)
  }
  for (const side of [-1, 1]) {
    oval(g, '#2b2036', side * 0.13, 0.66, 0.31, 0.05, 0.075, 0.035)
    oval(g, '#ffb3bf', side * 0.225, 0.55, 0.28, 0.048, 0.03, 0.03)
    oval(g, '#fdf8ff', side * 0.4, 0.42, 0.12, 0.13, 0.08, 0.09).rotation.z = side * 0.6
  }
  oval(g, '#2b2036', 0, 0.53, 0.345, 0.04, 0.052, 0.03)
}

export function rabbit(parent, x, y, z, angle) {
  const g = group(parent, x, y, z, angle)
  const fur = '#fffaf3'
  oval(g, fur, 0, 0.24, 0, 0.22, 0.26, 0.24)
  oval(g, fur, 0, 0.56, 0.05, 0.19, 0.17, 0.18)
  oval(g, fur, 0, 0.16, -0.23, 0.075, 0.075, 0.075)
  for (const side of [-1, 1]) {
    const ear = group(g, side * 0.085, 0.82, 0.02)
    ear.rotation.z = -side * 0.14
    oval(ear, fur, 0, 0, 0, 0.055, 0.2, 0.045)
    oval(ear, '#ffb9bd', 0, 0, 0.026, 0.03, 0.15, 0.03)
    oval(g, '#3b2426', side * 0.075, 0.59, 0.215, 0.022, 0.03, 0.02)
    oval(g, fur, side * 0.13, 0.05, 0.13, 0.085, 0.06, 0.14)
    // 절굿공이를 잡도록 두 팔을 앞으로 뻗는다.
    rod(g, fur, [side * 0.15, 0.35, 0.1], [side * 0.04, 0.42, 0.34], 0.05)
  }
  oval(g, '#ff9aa2', 0, 0.535, 0.23, 0.022, 0.016, 0.016)
}

// 풍선 여러 개를 하나의 추에 묶는다.
export function balloons(front, x, z, colors) {
  const g = group(front, x, 0, z)
  box(g, '#e8b23c', 0, 0.09, 0, 0.2, 0.18, 0.2, 0.03)
  colors.forEach((color, i) => {
    const a = i * 2.4,
      reach = i ? 0.3 : 0
    const at = [Math.cos(a) * reach, 2.36 - (i % 3) * 0.3 + (i ? 0 : 0.24), Math.sin(a) * reach * 0.6]
    rod(g, '#f7ece2', [0, 0.18, 0], [at[0], at[1] - 0.27, at[2]], 0.006)
    oval(g, color, ...at, 0.215, 0.265, 0.215)
    oval(g, color, at[0], at[1] - 0.27, at[2], 0.034, 0.03, 0.034)
  })
}

// 옥상 난간에 세우는 숫자판. 뒤에서 봐도 순서대로 읽히도록 뒷면에는 다른 글자를 적는다.
export function signCard(parent, [front, back], x, y, z, background, tilt) {
  const g = group(parent, x, y, z)
  g.rotation.z = tilt
  box(g, background, 0, 0, 0, 0.84, 1.04, 0.13, 0.05)
  for (const [text, side] of [
    [front, 0],
    [back, Math.PI]
  ]) {
    const print = texture(210, 260, (c, w, h) => {
      c.font = '900 236px Pretendard'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillStyle = background === '#fff3dc' ? '#d3221b' : '#ffe9a8'
      c.fillText(text, w / 2, h / 2 + 12)
    })
    decal(group(g, 0, 0, 0, side), print, 0, 0, 0.068, 0.8, 0.99)
  }
}
