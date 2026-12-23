import { box, decal, group, texture } from './primitives.js'
import { menuItems } from '../menu-data.js'

// 양쪽 벽의 나무 액자에 주문 방식별 메뉴와 가격을 그린다.
export function menuBoard(wall, type, pig) {
  const dine = type === 'dine'
  const board = group(wall, dine ? -0.22 : 0.22, 1.75, 0.066)
  box(board, '#65351f', 0, 0, 0, 2, 1.34, 0.08, 0.03)
  const items = menuItems(type)
  const print = texture(1200, 800, (c, w, h) => {
    c.fillStyle = '#fff5df'
    c.fillRect(0, 0, w, h)
    c.fillStyle = dine ? '#ab2921' : '#813923'
    c.fillRect(0, 0, w, 164)
    c.drawImage(pig, 324, 20, 132, 124)
    c.fillStyle = '#fff9eb'
    c.font = '900 96px Pretendard'
    c.fillText(dine ? '매장 식사' : '방문 포장', 490, 116)
    // 항목 수에 맞춰 행 높이와 글자 크기를 조절하고 가격 열을 확보한다.
    const row = (h - 205) / items.length
    const size = Math.min(72, Math.floor(row * 0.78))
    c.font = '800 ' + size + 'px Pretendard'
    c.textBaseline = 'middle'
    items.forEach(({ name, price }, i) => {
      const y = 177 + i * row
      if (i) {
        c.fillStyle = '#d6b292'
        c.fillRect(60, y, w - 120, 3)
      }
      c.textAlign = 'left'
      c.fillStyle = '#402017'
      c.fillText(name, 64, y + row / 2, w - 160 - c.measureText(price).width)
      c.textAlign = 'right'
      c.fillStyle = '#a5271c'
      c.fillText(price, w - 64, y + row / 2)
    })
  })
  decal(board, print, 0, 0, 0.041, 1.9, 1.25)
  return board
}
