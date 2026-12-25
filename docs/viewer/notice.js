import { bindDismiss } from './dialog.js'

// 주소 복사와 지도 연결은 3D 화면이 없어도 쓸 수 있게 따로 준비한다.
export function prepareNotice() {
  const dialog = document.querySelector('.notice-info')
  const address = dialog.querySelector('address')
  const label = dialog.querySelector('.copy-label')
  const status = dialog.querySelector('.copy-status')
  bindDismiss(dialog, '.close-notice')

  // 클립보드 기능이 없거나 막힌 브라우저에서는 주소를 선택한 뒤 복사한다.
  function copySelected() {
    const selection = getSelection()
    selection.selectAllChildren(address)
    const copied = document.execCommand('copy')
    if (copied) selection.removeAllRanges()
    return copied
  }
  let timer
  dialog.querySelector('.copy-address').addEventListener('click', async () => {
    const copied = await Promise.resolve()
      .then(() => navigator.clipboard.writeText(address.textContent))
      .then(() => true, copySelected)
    label.textContent = copied ? '복사됨' : '선택됨'
    status.textContent = copied ? '주소를 복사했습니다.' : '주소를 선택했습니다. 직접 복사해 주세요.'
    clearTimeout(timer)
    timer = setTimeout(() => {
      label.textContent = '복사'
      status.textContent = ''
    }, 2500)
  })

  // 안드로이드에서 네이버 지도 주소를 열면 앱이 없을 때 설치 화면만 나오므로 웹에서 열리는 가게 페이지로 연결한다.
  if (/Android/.test(navigator.userAgent))
    dialog.querySelector('.maps a').href = 'https://m.place.naver.com/restaurant/35150108/home'
}
