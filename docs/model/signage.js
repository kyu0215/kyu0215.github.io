import { decal, texture } from './primitives.js'

// 가로 간판에는 음식과 전화번호를 넣고 돌출 간판과 유리문에는 세로 글씨를 쓴다.
export function label(p, x, y, z, w, h, { vertical = false, onDoor = false, photo } = {}) {
  const map = texture(vertical ? 300 : 2560, vertical ? 1500 : 332, (c, W, H) => {
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    if (!vertical) {
      // 사진 양쪽을 다르게 잘라 접시 모양 테두리에 맞춘다. 자를 위치는 사진 너비에 대한 비율이다.
      const size = photo.naturalWidth
      for (const u of [211, 2349]) {
        c.save()
        c.shadowColor = '#764c40'
        c.shadowBlur = 12
        c.shadowOffsetY = 7
        c.beginPath()
        c.ellipse(u, 165, 180, 121, 0, 0, 2 * Math.PI)
        c.fillStyle = '#fff'
        c.fill()
        c.clip()
        c.beginPath()
        c.ellipse(u, 165, 168, 110, 0, 0, 2 * Math.PI)
        c.clip()
        const left = u === 211 ? 0 : 0.152 * size
        c.drawImage(photo, left, 0.096 * size, 0.72 * size, 0.472 * size, u - 169, 54, 338, 222)
        c.restore()
      }
      c.font = '800 62px Pretendard'
      c.fillStyle = '#dd211c'
      c.fillText('T.374-8386', 1977, 177, 303)
      c.fillStyle = '#291c19'
      c.fillText('포장 됩니다', 1977, 248, 244)
    }
    // 글자마다 실제 높이를 측정해 크기가 더 큰 '왕'도 가운데에 맞춘다.
    ;[...'영양왕족발'].forEach((char, i) => {
      const red = i === 2
      const size = vertical ? (red ? 302 : 246) : red ? 304 : 241
      const X = vertical ? W / 2 : [570, 830, 1114, 1400, 1660][i]
      const Y = vertical ? [182, 449, 748, 1056, 1328][i] : H / 2
      c.font = size + 'px Black'
      const m = c.measureText(char),
        base = Y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2
      c.shadowColor = '#53201766'
      c.shadowBlur = 9
      c.shadowOffsetY = 8
      c.shadowOffsetX = 5
      c.fillStyle = red ? '#a30c0e' : '#2b1814'
      c.lineJoin = 'round'
      if (onDoor) {
        c.strokeStyle = 'white'
        c.lineWidth = 30
        c.strokeText(char, X, base)
      }
      c.fillText(char, X, base + 4)
      c.shadowColor = 'transparent'
      c.fillStyle = red ? '#ec231f' : '#251f1e'
      c.fillText(char, X, base)
    })
  })
  decal(p, map, x, y, z, w, h)
}
