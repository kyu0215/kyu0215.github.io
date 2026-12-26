import * as T from '../assets/three.min.js'
import { box, cylinder, decal, group, mesh, oval, texture, white } from './primitives.js'
import {
  balloons,
  garland,
  ghost,
  glow,
  lantern,
  pottedTree,
  pumpkin,
  rabbit,
  rod,
  signCard,
  turned
} from './event-parts.js'
import { koreanTime } from '../events.js'

const snow = '#fbfdff'
const gold = '#f4bd3f'
const shape = (points) => new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)))
const plate = (outline, depth) =>
  new T.ExtrudeGeometry(outline, { depth, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 1 })

// 간판, 차양, 창틀, 옥상 난간처럼 위를 향한 면에 눈을 쌓는다.
function addSnow(front) {
  for (const [x, y, z, w, h, d] of [
    [-0.02, 3.69, 0.11, 8.16, 0.11, 0.33],
    [-0.24, 6.9, -0.055, 7.78, 0.1, 0.43],
    [-3.92, 6.86, -2.02, 0.29, 0.1, 3.9],
    [3.44, 6.86, -2.02, 0.29, 0.1, 3.9],
    [-0.24, 6.88, -3.95, 7.62, 0.1, 0.3],
    [3.735, 5.69, -2.02, 0.5, 0.09, 4],
    [0.52, 2.71, 0.28, 1.44, 0.1, 0.84]
  ])
    box(front, snow, x, y, z, w, h, d, 0.048)
  for (const [x, y, w] of [
    [-2.44, 4.99, 1.24],
    [2.04, 4.99, 1.24],
    [-0.19, 4.61, 0.53]
  ])
    for (const side of [-1, 1])
      box(front, snow, x, y + (side * w) / 2 + 0.09, 0.115, w > 1 ? 1.66 : 1.55, 0.07, 0.29, 0.03)
  for (const [x, w] of [
    [-2.02, 3.9],
    [2.631, 2.64]
  ])
    box(front, snow, x, 2.49, 0.43, w, 0.09, 0.98, 0.04).rotation.x = 0.35
  const blade = group(front, -3.84, 6.55, 0.46, 0.81)
  box(blade, snow, 0, 0, 0, 0.7, 0.13, 0.48, 0.055)
  // 보도 가장자리에 치워 둔 눈더미
  for (const [x, z, w, h, d] of [
    [-2.2, 1.62, 0.5, 0.1, 0.17],
    [-1.75, 1.66, 0.34, 0.075, 0.13],
    [1.55, 1.6, 0.42, 0.1, 0.16],
    [2.7, 1.64, 0.62, 0.11, 0.15]
  ])
    oval(front, snow, x, 0.01, z, w, h, d)
}

function christmasTree(front, x, z) {
  const g = group(front, x, 0, z)
  cylinder(g, '#c9302a', 0, 0.15, 0, 0.24, 0.19, 0.3)
  cylinder(g, '#6a4632', 0, 0.36, 0, 0.08, 0.08, 0.2)
  const balls = ['#e0332c', gold, '#f7f3ea', '#3d86d6']
  for (let tier = 0; tier < 4; tier++) {
    const radius = 0.64 - tier * 0.13
    const y = 0.72 + tier * 0.42
    cylinder(g, tier % 2 ? '#2f7d43' : '#27713b', 0, y, 0, 0.03, radius, 0.68)
    // 층마다 가지 끝에 방울과 전구를 번갈아 달고 위쪽에는 눈을 얹는다.
    cylinder(g, snow, 0, y + 0.225, 0, 0.012, radius * 0.31, 0.235)
    const count = 11 - tier * 2
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * 2 * Math.PI + tier * 0.4
      const at = [Math.cos(angle) * radius * 0.95, y - 0.29, Math.sin(angle) * radius * 0.95]
      if (i % 2) oval(g, glow('#ffe48a'), ...at, 0.036, 0.045, 0.036)
      else oval(g, balls[(i / 2 + tier) % 4], ...at, 0.062, 0.062, 0.062)
    }
  }
  const points = Array.from({ length: 10 }, (_, i) => {
    const r = i % 2 ? 0.085 : 0.2
    return [Math.sin((i * Math.PI) / 5) * r, Math.cos((i * Math.PI) / 5) * r]
  })
  mesh(g, plate(shape(points), 0.05), glow('#ffd75a'), 0, 2.46, -0.025)
}

function gift(front, x, z, size, color, ribbon, angle) {
  const g = group(front, x, 0, z, angle)
  g.scale.setScalar(size)
  box(g, color, 0, 0.5, 0, 1, 1, 1, 0.04)
  box(g, ribbon, 0, 0.5, 0, 0.2, 1.02, 1.02, 0.01)
  box(g, ribbon, 0, 0.5, 0, 1.02, 1.02, 0.2, 0.01)
  for (const side of [-1, 1]) oval(g, ribbon, side * 0.17, 1.1, 0, 0.2, 0.11, 0.1).rotation.z = side * 0.45
}

function snowman(front, x, z) {
  const g = group(front, x, 0, z, 0.35)
  oval(g, snow, 0, 0.32, 0, 0.36, 0.34, 0.36)
  oval(g, snow, 0, 0.84, 0, 0.255, 0.245, 0.255)
  cylinder(g, '#d3302a', 0, 0.655, 0, 0.235, 0.245, 0.085)
  box(g, '#d3302a', 0.13, 0.52, 0.27, 0.1, 0.27, 0.05, 0.02).rotation.z = 0.12
  for (const side of [-1, 1]) {
    oval(g, '#2a2224', side * 0.085, 0.89, 0.225, 0.027, 0.033, 0.024)
    rod(g, '#6a4632', [side * 0.3, 0.46, 0], [side * 0.62, 0.72, 0.05], 0.02)
  }
  for (const y of [0.45, 0.31]) oval(g, '#2a2224', 0, y, 0.35, 0.028, 0.028, 0.02)
  const nose = cylinder(g, '#f08327', 0, 0.83, 0.32, 0.004, 0.036, 0.2)
  nose.rotation.x = Math.PI / 2
  cylinder(g, '#33272b', 0, 1.05, 0, 0.27, 0.27, 0.035)
  cylinder(g, '#33272b', 0, 1.17, 0, 0.165, 0.175, 0.24)
  cylinder(g, '#d3302a', 0, 1.085, 0, 0.18, 0.18, 0.05)
}

// 간판의 '왕' 위에 산타 모자를 씌운다.
function santaHat(front) {
  const g = group(front, -0.54, 3.78, 0.21)
  g.rotation.z = 0.16
  oval(g, '#fffdf8', 0, 0.02, 0, 0.4, 0.105, 0.26)
  // 점점 작아지는 공을 곡선으로 이어 붙여 끝이 처진 천을 표현한다.
  for (let i = 0; i <= 26; i++) {
    const t = i / 26
    const size = 0.27 * (1 - t) + 0.055
    oval(g, '#dc2c26', -0.42 * t ** 2.4, 0.17 + 0.42 * Math.sin(t * 2.05), 0, size, size * 0.72, size * 0.62)
  }
  oval(g, '#fffdf8', -0.46, 0.49, 0.02, 0.095, 0.095, 0.095)
}

function wreath(front) {
  const g = group(front, -0.19, 5.62, 0.09)
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * 2 * Math.PI
    const leaf = oval(g, i % 2 ? '#2f7d43' : '#3a8f4c', Math.cos(a) * 0.36, Math.sin(a) * 0.36, 0, 0.13, 0.085, 0.085)
    leaf.rotation.z = a + 1.1
    if (i % 3 === 0) oval(g, '#e0332c', Math.cos(a) * 0.35, Math.sin(a) * 0.35, 0.085, 0.042, 0.042, 0.042)
  }
  for (const side of [-1, 1]) {
    oval(g, '#d3221b', side * 0.13, -0.36, 0.11, 0.14, 0.085, 0.05).rotation.z = side * 0.35
    box(g, '#d3221b', side * 0.07, -0.52, 0.09, 0.075, 0.26, 0.025, 0.01).rotation.z = side * 0.3
  }
  oval(g, '#e8463d', 0, -0.36, 0.14, 0.055, 0.055, 0.05)
}

function christmas(front, { plant }) {
  plant.removeFromParent()
  addSnow(front)
  christmasTree(front, -3.86, 1.14)
  gift(front, -3.06, 1.52, 0.27, '#2f7d43', '#f7d774', 0.3)
  gift(front, -3.42, 1.62, 0.2, '#f6efe4', '#d3302a', -0.35)
  snowman(front, 4.1, 1.15)
  santaHat(front)
  wreath(front)
  const colors = ['#ff5a48', '#ffd25e', '#5fd07a', '#6cb8ff'].map(glow)
  garland(front, { swags: 5, each: 6, z: 0.1 }, (x, y, z, i) => oval(front, colors[i % 4], x, y - 0.055, z, 0.047, 0.062, 0.047))
  return { sky: 0xdfeaff, ground: 0xbccbe6, ambient: 1.62, sun: 0xfff1e2, strength: 1.9, rim: 0xa9c8ff }
}

function halloween(front) {
  pumpkin(front, -3.98, 0, 1.36, 0.4, 0.35)
  pumpkin(front, -3.25, 0, 1.5, 0.24, 0.05)
  pumpkin(front, 1.55, 0, 1.3, 0.3, 0.25)
  pumpkin(front, 2.05, 0, 1.52, 0.19, 0.6, false)
  pumpkin(front, 4.12, 0, 1.22, 0.36, 0.5)
  pumpkin(front, 3.08, 0.54, 0.68, 0.24, 0.1)
  ghost(front, 2.45, 6.86, -0.45, 1.05, 0.35)
  ghost(front, 2.05, 0.53, 0.66, 0.62, 0.3)
  const wing = [
    [0, 0.13],
    [0.07, 0.25],
    [0.13, 0.13],
    [0.4, 0.36],
    [0.98, 0.3],
    [0.78, 0.1],
    [0.76, -0.12],
    [0.53, -0.02],
    [0.36, -0.2],
    [0.2, -0.08],
    [0, -0.32]
  ]
  const bat = plate(shape([...wing, ...wing.slice(1, -1).reverse().map(([x, y]) => [-x, y])]), 0.03)
  for (const [x, y, size, turn] of [
    [0.62, 5.95, 0.42, 0.25],
    [-0.75, 5.62, 0.34, -0.2],
    [0.1, 5.35, 0.25, 0.12],
    [-1.3, 6.08, 0.24, 0.3],
    [3.2, 5.35, 0.27, -0.3],
    [0.78, 5.2, 0.2, -0.15]
  ]) {
    const flying = mesh(front, bat, '#33213f', x, y, 0.16)
    flying.scale.setScalar(size)
    flying.rotation.z = turn
  }
  // 옥상 난간 아래 모서리에 거미줄을 친다.
  const web = texture(256, 256, (c) => {
    c.strokeStyle = '#fff9'
    c.lineWidth = 2.6
    const spokes = [0, 0.32, 0.68, 1.05, 1.36, Math.PI / 2]
    for (const a of spokes) {
      c.beginPath()
      c.moveTo(256, 0)
      c.lineTo(256 - Math.cos(a) * 250, Math.sin(a) * 250)
      c.stroke()
    }
    for (let r = 48; r < 240; r += 38) {
      c.beginPath()
      spokes.forEach((a, i) => {
        const x = 256 - Math.cos(a) * r,
          y = Math.sin(a) * r
        if (!i) return c.moveTo(x, y)
        const middle = (a + spokes[i - 1]) / 2
        c.quadraticCurveTo(256 - Math.cos(middle) * r * 0.86, Math.sin(middle) * r * 0.86, x, y)
      })
      c.stroke()
    }
  })
  decal(front, web, 2.9, 5.93, 0.05, 1.12, 1.12)
  const colors = ['#ff9a2e', '#c98bff'].map(glow)
  garland(front, { swags: 5, each: 6 }, (x, y, z, i) => oval(front, colors[i % 2], x, y - 0.055, z, 0.05, 0.062, 0.05))
  return { sky: 0xe3d2ff, ground: 0xe8b48c, ambient: 1.5, sun: 0xffdcb8, strength: 1.75, rim: 0xb48cff }
}

function newyear(front) {
  // 연말에 미리 볼 때도 다가올 해가 나오도록 반년 뒤의 연도를 쓴다.
  const year = String(koreanTime(Date.now() + 180 * 86400000).getUTCFullYear())
  const colors = [
    { background: '#d3302a', ink: '#ffe9a8' },
    { background: '#fff3dc', ink: '#d3221b' }
  ]
  ;[...year].forEach((digit, i) =>
    signCard(front, [digit, year[3 - i]], -1.65 + i * 0.94, 7.38, -0.05, colors[i % 2], [0.05, -0.04, 0.03, -0.06][i])
  )
  const flag = plate(
    shape([
      [-0.12, 0],
      [0.12, 0],
      [0, -0.27]
    ]),
    0.01
  )
  const flags = ['#e0332c', gold, '#fff6e6', '#2f7fd0']
  garland(front, { swags: 4, each: 7, sag: 0.17 }, (x, y, z, i) => mesh(front, flag, flags[i % 4], x, y, z - 0.005))
  balloons(front, -4.02, 1.25, ['#e0332c', gold, '#fff6e6', '#ff8f86', '#e0332c'])
  balloons(front, 4.1, 1.2, [gold, '#e0332c', '#fff6e6', gold, '#ff8f86'])
  return { sky: 0xfff6ea, ground: 0xffe2c4, ambient: 1.76, sun: 0xffecd2, strength: 2.2, rim: 0xffe0b0 }
}

const lanterns = (front) =>
  garland(front, { swags: 1, each: 8, sag: 0.05, wire: '#6b3a22' }, (x, y, z) => lantern(front, x, y - 0.27, z, 0.8))

function seollal(front, { plant }) {
  plant.removeFromParent()
  lanterns(front)
  // 가지 끝에 매화를 모아 피운다.
  pottedTree(front, -3.92, 1.12, (g, [x, y, z], i) => {
    for (let k = 0; k < 7; k++) {
      const a = k * 2.4 + i
      const at = [x + Math.cos(a) * 0.1, y - 0.05 + k * 0.032, z + Math.sin(a) * 0.1]
      oval(g, ['#ff9db2', '#ffc6d2', '#fff0f2'][(i + k) % 3], ...at, 0.078, 0.066, 0.078)
    }
  })
  // 새해 복을 담는 복주머니
  const pouch = group(front, -0.19, 5.55, 0.14)
  oval(pouch, '#d3282a', 0, -0.06, 0, 0.42, 0.36, 0.17)
  for (const side of [-1, 0, 1]) oval(pouch, '#e5443f', side * 0.14, 0.36, 0, 0.12, 0.15, 0.09).rotation.z = -side * 0.4
  const neck = cylinder(pouch, gold, 0, 0.255, 0, 0.18, 0.2, 0.06)
  neck.scale.z = 0.62
  for (const side of [-1, 1]) {
    rod(pouch, gold, [side * 0.16, 0.25, 0.08], [side * 0.34, -0.06, 0.17], 0.016)
    cylinder(pouch, gold, side * 0.345, -0.15, 0.17, 0.014, 0.04, 0.17)
  }
  const print = texture(256, 256, (c, w, h) => {
    c.font = '900 200px Pretendard'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = '#ffd873'
    c.fillText('복', w / 2, h / 2 + 12)
  })
  decal(pouch, print, 0, -0.08, 0.178, 0.46, 0.46)
  // 장독대
  for (const [x, z, size] of [
    [4.14, 0.95, 0.42],
    [3.84, 1.45, 0.3]
  ]) {
    const jar = group(front, x, 0, z)
    jar.scale.setScalar(size)
    turned(jar, '#6d3b26', [
      [0.56, 0],
      [0.76, 0.3],
      [0.88, 0.68],
      [0.8, 1.05],
      [0.62, 1.28]
    ])
    cylinder(jar, '#824a30', 0, 1.32, 0, 0.7, 0.68, 0.11)
    oval(jar, '#824a30', 0, 1.37, 0, 0.66, 0.15, 0.66)
    oval(jar, '#824a30', 0, 1.53, 0, 0.15, 0.1, 0.15)
  }
  return { sky: 0xfff4f4, ground: 0xffdfe0, ambient: 1.74, sun: 0xfff0e4, strength: 2.15, rim: 0xffdccf }
}

function chuseok(front, { plant }) {
  plant.removeFromParent()
  lanterns(front)
  pottedTree(front, -3.92, 1.12, (g, [x, y, z], i) => {
    oval(g, i % 2 ? '#f1812b' : '#f79a35', x, y - 0.05, z, 0.115, 0.1, 0.115)
    oval(g, '#6e7a2f', x, y + 0.045, z, 0.062, 0.018, 0.062)
    for (const side of [-1, 1]) {
      const leaf = oval(g, ['#d9762b', '#c9452c', '#e2a53a'][(i + side + 1) % 3], x + side * 0.12, y + 0.08, z, 0.11, 0.02, 0.06)
      leaf.rotation.set(0.3, i, side * 0.5)
    }
  })
  // 달에서처럼 옥상에서 떡방아를 찧는 토끼 두 마리
  const roof = group(front, 1.35, 6.9, -0.42)
  rabbit(roof, -0.52, 0, 0, Math.PI / 2 - 0.35)
  rabbit(roof, 0.52, 0, 0, -Math.PI / 2 + 0.35)
  cylinder(roof, '#8f5f38', 0, 0.17, 0.05, 0.2, 0.14, 0.34)
  oval(roof, white, 0, 0.35, 0.05, 0.15, 0.05, 0.15)
  for (const side of [-1, 1]) {
    rod(roof, '#a9764a', [side * 0.17, 0.44, 0.08], [side * 0.06, 0.95, 0.12], 0.028)
    cylinder(roof, '#8f5f38', side * 0.18, 0.44, 0.07, 0.06, 0.05, 0.16).rotation.z = side * 0.2
  }
  // 소반에 담은 송편
  const tray = group(front, 4.02, 0, 1.2, 0.3)
  cylinder(tray, '#7b3f22', 0, 0.45, 0, 0.42, 0.4, 0.05)
  cylinder(tray, '#7b3f22', 0, 0.3, 0, 0.27, 0.3, 0.06)
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4
    rod(tray, '#7b3f22', [Math.cos(a) * 0.29, 0.44, Math.sin(a) * 0.29], [Math.cos(a) * 0.33, 0, Math.sin(a) * 0.33], 0.034)
  }
  cylinder(tray, white, 0, 0.495, 0, 0.32, 0.26, 0.045)
  const cakes = ['#fffaf0', '#f8b6bf', '#a9c97a', '#f3dc9b']
  for (let i = 0; i < 13; i++) {
    const layer = i < 8 ? 0 : i < 12 ? 1 : 2
    const a = i * (layer ? 1.57 : 0.785) + layer * 0.5
    const reach = [0.2, 0.1, 0][layer]
    const cake = oval(tray, cakes[(i * 3) % 4], Math.cos(a) * reach, 0.545 + layer * 0.065, Math.sin(a) * reach, 0.088, 0.045, 0.055)
    cake.rotation.y = -a + 1.2
  }
  return { sky: 0xe6e4ff, ground: 0xe6c79c, ambient: 1.55, sun: 0xffecc8, strength: 1.85, rim: 0xbfc8ff }
}

const themes = { christmas, halloween, newyear, seollal, chuseok }

// 이벤트에 맞는 장식을 더하고 어울리는 조명 색을 돌려준다.
export function decorate(id, front, storefront) {
  return themes[id](front, storefront)
}
