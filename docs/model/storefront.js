import { DoubleSide } from '../assets/three.min.js'
import { box, group, white, coral, brown, shade, decal, texture } from './primitives.js'
import { windowFrame, awning } from './fixtures.js'
import { plant } from './furnishings.js'
import { redChair } from './chair.js'
import { parkingSign } from './parking-sign.js'
import { windowNotice } from './notice.js'
import { diningRoom } from './interior.js'
import { frontPrint, verticalPrint } from './signage.js'

// 2층 창문 아래에 정면 간판과 돌출 간판을 붙인다.
function addSigns(face, photo) {
  windowFrame(face, -2.44, 4.99)
  windowFrame(face, 2.04, 4.99)
  windowFrame(face, -0.19, 4.61, 1.37, 0.53)
  box(face, coral, -0.19, 4.61, 0.048, 1.59, 0.69, 0.1)
  box(face, '#f8ebde', 0, 3.13, 0.11, 8.12, 1.04, 0.27, 0.057)
  decal(face, frontPrint(photo), 0, 3.13, 0.251, 8.09, 1.035)
  shade(face, 0, 3.11, 0.003, 9.08, 1.67, 0.29, false, 18)
  const blade = group(face, -3.84, 5.03, 0.46, 0.81)
  box(blade, white, 0, 0, 0, 0.64, 2.98, 0.42, 0.05)
  decal(blade, verticalPrint(), 0, 0, 0.216, 0.608, 2.92)
  box(face, brown, -3.8, 5.92, 0.18, 0.17, 0.1, 0.42)
  box(face, brown, -3.8, 3.93, 0.18, 0.17, 0.1, 0.42)
}

// 넓은 양쪽 유리창 사이에 출입문을 넣고 유리 반사와 손잡이를 더한다.
function addEntrance(face) {
  const reflection = texture(256, 512, (c, w, h) => {
    const gradient = c.createLinearGradient(0, 0, 100, h)
    gradient.addColorStop(0, '#201510bf')
    gradient.addColorStop(0.46, '#48271955')
    gradient.addColorStop(0.6, '#ffe3c42a')
    gradient.addColorStop(1, '#b1c2d222')
    c.fillStyle = gradient
    c.fillRect(0, 0, w, h)
  })
  for (const [x, w] of [
    [-1.95, 3.08],
    [2.26, 2.21]
  ]) {
    box(face, brown, x, 2.52, -0.028, w, 0.16, 0.15)
    box(face, brown, x, 0.102, -0.028, w, 0.15, 0.15)
    for (const sign of [-1, 1]) box(face, brown, x + sign * (w / 2 - 0.052), 1.31, -0.028, 0.105, 2.56, 0.15)
    decal(face, reflection, x, 1.33, -0.041, w - 0.13, 2.33)
    box(face, brown, x, 1.31, -0.028, 0.104, 2.57, 0.15)
    box(face, '#ab9f9a', x, 0.5, -0.026, w - 0.16, 0.62, 0.02, 0)
  }

  // 오른쪽 경첩에 문짝, 유리, 손잡이, 글자를 묶어 보도 쪽으로 함께 연다.
  const hinge = group(face, 1.115, 0, -0.028)
  const door = group(hinge, -0.565, 0, 0)
  for (const side of [-1, 1]) {
    box(door, brown, side * 0.56, 1.31, 0, 0.1, 2.55, 0.15)
    box(door, brown, 0, 1.31 + side * 1.205, 0, 1.21, 0.15, 0.15)
  }
  const glass = decal(door, reflection, 0, 1.31, 0, 1.06, 2.34)
  glass.material.side = DoubleSide
  decal(door, verticalPrint({ outlined: true }), 0, 1.16, 0.07, 0.36, 1.56)
  box(door, '#efe1cf', -0.44, 1.1, 0.14, 0.07, 0.54, 0.11)
  box(door, '#efe1cf', -0.44, 1.1, -0.14, 0.07, 0.54, 0.11)
  hinge.traverse((part) => {
    part.castShadow = false
  })
  box(face, '#5f514b', 0.56, 0.022, 0.405, 1.04, 0.04, 0.56)
  box(face, white, 0.52, 2.6, 0.27, 1.39, 0.14, 0.8)
  return hinge
}

// 정문 왼쪽은 표지판과 유리에 붙인 안내문, 오른쪽은 대기용 의자 두 개가 놓인 공간이다.
export function addStorefront(face, photo, pig) {
  addSigns(face, photo)
  const menus = diningRoom(face, pig)
  const hinge = addEntrance(face)
  awning(face, -2.02, 4, 12)
  awning(face, 2.631, 2.74, 9)
  const pot = plant(face, -3.72, 0.58, 1.04)
  const signs = { parking: parkingSign(face), notice: windowNotice(face) }
  redChair(face, 2.03, 0.22)
  redChair(face, 3.08, -0.12)
  return { door: hinge, signs, menus, plant: pot }
}
