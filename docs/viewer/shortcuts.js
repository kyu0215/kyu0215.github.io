import { drawSign } from '../parking-print.js'

// 화면을 돌려 실제 표식이 보이지 않아도 같은 안내와 입장 동작을 실행한다.
export function bindShortcuts(host, actions) {
  for (const [id, action] of Object.entries(actions)) {
    const button = document.getElementById(id + '-shortcut')
    button.disabled = false
    // 렌더링이 중단되면 기존 동작을 미리보기용 동작으로 교체한다.
    button.onclick = () => {
      host.parentElement.classList.add('skip-intro')
      action(button)
    }
  }
}

// 3D 이동이 불가능할 때는 표지판 인쇄면과 메뉴, 매장 안내를 바로 연다.
export function bindPosterShortcuts(host, menu) {
  const dialog = document.querySelector('.parking-info')
  const preview = dialog.querySelector('.big-sign')
  const showNotice = () => document.querySelector('.notice-info').showModal()
  bindShortcuts(host, {
    notice: showNotice,
    parking() {
      if (!preview.hasAttribute('src')) {
        const sign = document.createElement('canvas')
        sign.width = 512
        sign.height = 576
        drawSign(sign.getContext('2d'))
        preview.src = sign.toDataURL()
      }
      dialog.showModal()
    },
    menu: () => menu.open('dine')
  })
  // 미리보기는 항상 처음 각도이므로 안내문 표식을 그림 속 종이 위에 고정한다.
  const pin = host.querySelector('.notice')
  pin.style.left = '25%'
  pin.style.top = '62.3%'
  pin.hidden = false
  pin.onclick = showNotice
}
