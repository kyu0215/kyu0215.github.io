import { box, decal, group, texture, white } from './primitives.js'
import { closedDays, contact, hours } from '../menu-data.js'

// 주차 표지판 왼쪽 유리에 영업시간과 주소를 인쇄한 종이를 붙인다.
export function windowNotice(front) {
  const width = 1.1,
    height = 1.26
  const notice = group(front, -2.65, 0.96, 0.006)
  const print = texture(880, 1008, (c, w, h) => {
    // 차양 그늘에서도 글자가 잘 보이도록 종이 바탕까지 밝게 인쇄한다.
    c.fillStyle = '#fff4e4'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#c9302a'
    c.fillRect(0, 0, w, 250)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = '#fff9eb'
    c.font = '900 176px Pretendard'
    c.fillText('매장 안내', w / 2, 132, w - 90)

    // 영업시간을 몇 줄로 적어도 주소 위쪽 공간에 맞춘다.
    const row = Math.min(150, 440 / (hours.length + 1))
    c.font = '800 ' + Math.floor(row * 0.62) + 'px Pretendard'
    hours.forEach(({ days, open, close }, i) => {
      const y = 290 + (i + 0.5) * row
      c.fillStyle = '#402017'
      c.textAlign = 'left'
      c.fillText(days, 52, y, 230)
      c.textAlign = 'right'
      c.fillText(open + '~' + close, w - 52, y, w - 350)
    })
    c.textAlign = 'center'
    c.fillStyle = '#c9302a'
    const closed = closedDays()
    c.fillText(closed ? closed + ' 휴무' : '연중무휴', w / 2, 290 + (hours.length + 0.5) * row, w - 104)

    c.fillStyle = '#d6b292'
    c.fillRect(52, 762, w - 104, 5)
    c.fillStyle = '#402017'
    c.font = '900 122px Pretendard'
    c.fillText(contact.street, w / 2, 884, w - 104)
  })
  box(notice, white, 0, 0, 0, width, height, 0.016, 0)
  decal(notice, print, 0, 0, 0.01, width, height)
  return notice
}
