import { texture } from './primitives.js'
import { contact } from '../menu-data.js'

// 상호를 한 글자씩 그린다. 글자마다 실제 높이를 측정해 크기가 더 큰 '왕'도 가운데에 맞춘다.
function drawName(c, places, size, kingSize, outlined = false) {
  ;[...'영양왕족발'].forEach((char, i) => {
    const king = i === 2
    const [x, y] = places[i]
    c.font = (king ? kingSize : size) + 'px Black'
    const m = c.measureText(char),
      base = y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2
    c.shadowColor = '#53201766'
    c.shadowBlur = 9
    c.shadowOffsetY = 8
    c.shadowOffsetX = 5
    c.fillStyle = king ? '#a30c0e' : '#2b1814'
    c.lineJoin = 'round'
    if (outlined) {
      c.strokeStyle = 'white'
      c.lineWidth = 30
      c.strokeText(char, x, base)
    }
    c.fillText(char, x, base + 4)
    c.shadowColor = 'transparent'
    c.fillStyle = king ? '#ec231f' : '#251f1e'
    c.fillText(char, x, base)
  })
}

// 사진 양쪽을 다르게 잘라 접시 모양 테두리에 맞춘다. 자를 위치는 사진 너비에 대한 비율이다.
function drawPlates(c, photo) {
  const size = photo.naturalWidth
  for (const [x, left] of [
    [211, 0],
    [2349, 0.152]
  ]) {
    c.save()
    c.shadowColor = '#764c40'
    c.shadowBlur = 12
    c.shadowOffsetY = 7
    c.beginPath()
    c.ellipse(x, 165, 180, 121, 0, 0, 2 * Math.PI)
    c.fillStyle = '#fff'
    c.fill()
    c.clip()
    c.beginPath()
    c.ellipse(x, 165, 168, 110, 0, 0, 2 * Math.PI)
    c.clip()
    c.drawImage(photo, left * size, 0.096 * size, 0.72 * size, 0.472 * size, x - 169, 54, 338, 222)
    c.restore()
  }
}

// 가로 간판에는 상호 양쪽에 음식 사진을 넣고 전화번호는 지역 번호 없이 적는다.
export const frontPrint = (photo) =>
  texture(2560, 332, (c, w, h) => {
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    drawPlates(c, photo)
    c.font = '800 62px Pretendard'
    c.fillStyle = '#dd211c'
    c.fillText('T.' + contact.phone.replace(/^02-/, ''), 1977, 177, 303)
    c.fillStyle = '#291c19'
    c.fillText('포장 됩니다', 1977, 248, 244)
    drawName(c, [570, 830, 1114, 1400, 1660].map((x) => [x, h / 2]), 241, 304)
  })

// 돌출 간판과 유리문에는 세로로 쓴다. 유리문은 뒤가 비치므로 글자에 흰 테두리를 두른다.
export const verticalPrint = ({ outlined = false } = {}) =>
  texture(300, 1500, (c, w) => {
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    drawName(c, [182, 449, 748, 1056, 1328].map((y) => [w / 2, y]), 246, 302, outlined)
  })
