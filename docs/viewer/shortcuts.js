import { drawSign } from '../parking-print.js'

// 화면을 돌려 실제 표식이 보이지 않아도 같은 안내와 입장 동작을 실행한다.
export function bindShortcuts(host, showParking, enterForMenu) {
  function connect(id, action) {
    const button = document.getElementById(id)
    button.disabled = false
    // 렌더링이 중단되면 기존 동작을 미리보기용 동작으로 교체한다.
    button.onclick = () => {
      host.parentElement.classList.add('skip-intro')
      action(button)
    }
  }
  connect('parking-shortcut', showParking)
  connect('menu-shortcut', enterForMenu)
}

// 3D 이동이 불가능할 때는 표지판 인쇄면과 메뉴를 바로 연다.
export function bindPosterShortcuts(host, menu) {
  const dialog = document.querySelector('.parking-info')
  const preview = dialog.querySelector('.big-sign')
  bindShortcuts(
    host,
    () => {
      if (!preview.hasAttribute('src')) {
        const sign = document.createElement('canvas')
        sign.width = 512
        sign.height = 576
        drawSign(sign.getContext('2d'))
        preview.src = sign.toDataURL()
      }
      dialog.showModal()
    },
    () => menu.open('dine')
  )
}
