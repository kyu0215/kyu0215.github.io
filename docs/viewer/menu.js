import { bindDismiss } from './dialog.js'
import { menuItems } from '../menu-data.js'

// 벽면을 선택하면 그쪽 메뉴를 먼저 열고, 식사와 포장 가격을 같은 화면에서 전환한다.
export function createMenu(options) {
  const dialog = document.querySelector('.menu-info')
  const list = dialog.querySelector('.dishes')
  const status = dialog.querySelector('.menu-status')
  const buttons = dialog.querySelectorAll('[data-type]')
  const pins = document.querySelectorAll('.tour .menu-pin')
  function select(type) {
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.type === type))
    list.replaceChildren()
    for (const { name, price } of menuItems(type)) {
      const item = document.createElement('dt')
      const cost = document.createElement('dd')
      item.textContent = name
      cost.textContent = price
      list.append(item, cost)
    }
    // 메뉴를 다시 열거나 주문 방식을 바꾸면 첫 번째 항목부터 보여 준다.
    list.scrollTop = 0
  }
  // 카메라는 그대로 두고 해당 벽의 표식에서 메뉴가 펼쳐진다.
  function open(type) {
    if (dialog.open) return
    select(type)
    status.textContent = ''
    dialog.showModal()
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const pin = Array.from(pins).find((p) => p.dataset.menu === type)
    const rect = pin.getBoundingClientRect()
    const x = pin.hidden ? 0 : rect.left + rect.width / 2 - innerWidth / 2
    const y = pin.hidden ? 0 : rect.top + rect.height / 2 - innerHeight / 2
    dialog.animate(
      [
        { transform: 'translate(' + x + 'px,' + y + 'px) scale(.35)', opacity: 0.35 },
        { transform: 'none', opacity: 1 }
      ],
      { duration: 320, easing: 'cubic-bezier(.18,.82,.22,1)' }
    )
  }
  for (const pin of pins) pin.addEventListener('click', () => open(pin.dataset.menu), options)
  // 목록 전체를 다시 읽지 않도록 바뀐 주문 방식과 메뉴 수만 화면낭독기에 알린다.
  for (const button of buttons)
    button.addEventListener(
      'click',
      () => {
        select(button.dataset.type)
        status.textContent = button.textContent + ' 메뉴 ' + list.querySelectorAll('dt').length + '개'
      },
      options
    )
  bindDismiss(dialog, '.close-menu', options)
  return { open, pins, close: () => dialog.close() }
}
