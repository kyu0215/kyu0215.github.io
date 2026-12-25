import { koreanTime } from '../events.js'
import { closedDays, hours, listDays } from '../menu-data.js'
import { bindDismiss } from './dialog.js'

const week = [...'일월화수목금토']

// 한국 날짜로 쉬는 날이면 그 요일과 다음에 문을 여는 때를 돌려준다. 휴무일은 menu-data.js를 따른다.
function closedToday() {
  // 다른 날에 미리 보려면 주소 끝에 ?closed=1을 붙인다. ?closed=0이면 쉬는 날에도 띄우지 않는다.
  const preview = new URLSearchParams(location.search).get('closed')
  const closed = (day) => closedDays().includes(week[day] + '요일')
  let today = koreanTime().getUTCDay()
  if (preview === '1') today = week.findIndex((_, day) => closed(day))
  if (preview === '0' || today < 0 || !closed(today)) return null
  for (let after = 1; after < 7; after++) {
    const day = week[(today + after) % 7]
    const next = hours.find(({ days }) => listDays(days).includes(day))
    if (next) return { day: week[today], opening: (after === 1 ? '내일 ' : '') + day + '요일 ' + next.open }
  }
  return null
}

// 도입 화면이 끝나고 매장이 나타날 때 휴무를 알린다.
export function announceClosed() {
  const info = closedToday()
  if (!info) return
  const dialog = document.querySelector('.closed-info')
  dialog.querySelector('.closed-day').textContent = '매주 ' + info.day + '요일은 쉽니다.'
  dialog.querySelector('.closed-next').textContent = info.opening + '에 다시 문을 엽니다.'
  bindDismiss(dialog, '.close-closed')

  // 먼저 메뉴나 안내를 열어 본 사람에게는 그 창을 닫고 매장으로 돌아온 뒤에 보여 준다.
  function open() {
    const busy = document.querySelector('dialog[open]')
    if (busy) busy.addEventListener('close', open, { once: true })
    else dialog.showModal()
  }
  const intro = document.querySelector('.intro').getAnimations?.() ?? []
  Promise.allSettled(intro.map((animation) => animation.finished)).then(open)
}
