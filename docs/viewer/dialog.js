// 기본 대화상자가 없으면 3D 대신 정적 매장을 쓰고 안내창과 닫기 기능은 유지한다.
export function prepareDialogs() {
  if (typeof document.querySelector('dialog').showModal === 'function') return true
  for (const dialog of document.querySelectorAll('dialog')) {
    dialog.classList.add('legacy-dialog')
    dialog.setAttribute('role', 'dialog')
    let trigger
    dialog.showModal = () => {
      trigger = document.activeElement
      dialog.setAttribute('open', '')
      dialog.querySelector('button')?.focus()
    }
    dialog.close = () => {
      dialog.removeAttribute('open')
      dialog.dispatchEvent(new Event('close'))
      trigger?.focus()
    }
    dialog.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') dialog.close()
    })
  }
  return false
}

// 모바일에서는 캔버스의 pointerup으로 창을 연 직후 같은 탭의 click이 새 창에 도착할 수 있다.
// 배경에서 누르기 시작한 클릭만 닫기로 처리한다. Escape는 기본 dialog 동작을 유지한다.
export function bindDismiss(dialog, closeButton, options) {
  let startedOutside = false
  dialog.querySelector(closeButton).addEventListener('click', () => dialog.close(), options)
  dialog.addEventListener(
    'pointerdown',
    (e) => {
      startedOutside = e.target === dialog
    },
    options
  )
  dialog.addEventListener(
    'click',
    (e) => {
      if (startedOutside && e.target === dialog) dialog.close()
      startedOutside = false
    },
    options
  )
  dialog.addEventListener(
    'close',
    () => {
      startedOutside = false
    },
    options
  )
}
