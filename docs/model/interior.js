import { menuBoard } from './menu-board.js'
import * as T from '../assets/three.module.min.js'
import { box, cylinder, decal, group, oval, shade, texture, white, brown } from './primitives.js'
import { table, plant } from './furnishings.js'

// 나무 벽 하단과 밝은 회벽, 몰딩을 한 면 단위로 만든다.
function wall(parent, x, z, angle, width) {
  const g = group(parent, x, 0, z, angle)
  box(g, '#ffe6bd', 0, 1.76, 0, width, 1.68, 0.048)
  box(g, '#ae623c', 0, 0.54, 0, width, 0.92, 0.05)
  for (let i = 1; i < width / 0.18; i++)
    box(g, '#935332', i * 0.18 - width / 2, 0.55, 0.03, 0.017, 0.88, 0.016, 0)
  for (const y of [0.15, 1, 2.52]) box(g, brown, 0, y, 0.034, width, 0.078, 0.065, 0.008)
  return g
}

// 실내에서도 같은 상호와 로고가 보이도록 벽 간판을 그린다.
function wallSign(wall, pig) {
  const sign = group(wall, 0, 1.78, 0.06)
  box(sign, '#60351e', 0, 0, 0, 2.49, 0.82, 0.08, 0.036)
  box(sign, white, 0, 0, 0.046, 2.4, 0.733, 0.035, 0.013)
  const logo = texture(1200, 360, (c) => {
    c.drawImage(pig, 46, 63, 236, 224)
    c.font = '195px Black'
    c.textAlign = 'center'
    ;[...'영양왕족발'].forEach((ch, i) => {
      c.fillStyle = i === 2 ? '#e0281e' : '#34211a'
      c.fillText(ch, 393 + i * 168, 244)
    })
  })
  decal(sign, logo, 0, 0, 0.066, 2.38, 0.715)
}

// 접시 위의 족발과 채소, 반찬, 수저를 식탁 위에 놓는다.
function placeSetting(front, x) {
  const g = group(front, x, 1.007, -1.24)
  oval(g, white, 0, 0.025, 0, 0.39, 0.035, 0.266)
  for (let i = 0; i < 12; i++) {
    const angle = (i * Math.PI) / 6
    oval(
      g,
      i % 2 ? '#649537' : '#a9b737',
      0.292 * Math.cos(angle),
      0.063,
      0.17 * Math.sin(angle),
      0.08,
      0.036,
      0.063
    )
  }
  for (let i = 0; i < 8; i++) {
    const slice = group(g, (i - 3.5) * 0.067, 0.109, 0)
    slice.rotation.z = -0.54
    oval(slice, '#8d3711', 0, 0, 0, 0.054, 0.093, 0.161)
    oval(slice, '#edaf77', 0.019, 0, 0, 0.041, 0.077, 0.138)
    oval(slice, '#bd7045', 0.03, 0, 0, 0.033, 0.058, 0.108)
  }
  for (const side of [-1, 1]) {
    cylinder(g, white, side * 0.56, 0.032, 0, 0.112, 0.076, 0.059)
    cylinder(g, side > 0 ? '#d64619' : '#7b962a', side * 0.56, 0.064, 0, 0.09, 0.09, 0.008)
    for (const dx of [0.666, 0.694])
      box(g, '#dfd1c6', side * dx, 0.012, side * 0.214, 0.015, 0.014, 0.43, 0.006)
  }
}

// 정문과 식탁 사이에 시야를 확보하고 같은 공간을 외부 유리창 너머에서도 보여 준다.
export function diningRoom(front, pig) {
  const rear = wall(front, 0, -3.54, 0, 6.82)
  const left = wall(front, -3.386, -1.78, Math.PI / 2, 3.55)
  const right = wall(front, 3.207, -1.78, -Math.PI / 2, 3.55)
  wallSign(rear, pig)
  const dine = menuBoard(left, 'dine', pig)
  const takeout = menuBoard(right, 'takeout', pig)
  box(front, '#fcddad', 0, 2.575, -1.8, 6.88, 0.036, 3.6)
  for (const x of [-3, -1, 0.7, 2.8]) box(front, '#773d29', x, 2.52, -1.8, 0.13, 0.105, 3.56)
  // 바닥 줄눈과 식탁 아래 그림자
  for (let i = -5; i <= 5; i++)
    for (let j = 0; j < 6; j++)
      box(
        front,
        (i + j) % 2 ? '#c89164' : '#d29a6a',
        i * 0.613,
        0.109,
        -0.299 - j * 0.59,
        0.608,
        0.012,
        0.585,
        0
      )
  for (const x of [-2.29, 1.89]) {
    shade(front, x, 0.118, -1.24, 2.55, 2.4, 0.57, true, 22)
    table(front, x)
    placeSetting(front, x)
  }
  plant(front, -2.92, -2.94, 1.13).position.y = 0.115
  const light = new T.PointLight(0xffdfaf, 3.1, 4.8)
  light.position.set(-0.12, 2.29, -2.47)
  front.add(light)
  return { dine, takeout }
}
