import { contextOptions } from './quality.js'
import { bindPosterShortcuts } from './viewer/shortcuts.js'
import { createMenu } from './viewer/menu.js'
import { bindDismiss, prepareDialogs } from './viewer/dialog.js'

// 간판 텍스처는 한 번만 그리므로 사진과 두 글꼴을 모두 준비한 뒤 조립한다.
async function loadSignPhoto() {
  const photo = new Image()
  const pig = new Image()
  pig.src = document.querySelector('link[rel="icon"]').href
  photo.src = './assets/table.webp'
  await Promise.all([
    photo.decode(),
    pig.decode(),
    document.fonts.load('80px Black'),
    document.fonts.load('800 30px Pretendard')
  ])
  return { photo, pig }
}

// 안내창은 3D 모듈과 별개로 준비해 느린 연결에서도 계속 사용할 수 있게 한다.
const host = document.querySelector('.model')
const canvas = host.querySelector('canvas')
const nativeDialogs = prepareDialogs()
const menu = createMenu()
bindDismiss(document.querySelector('.parking-info'), '.close-parking')
function showPoster() {
  host.classList.remove('live')
  host.classList.add('still')
  canvas.tabIndex = -1
  bindPosterShortcuts(host, menu)
}

// 그래픽 기능이 없으면 무거운 3D 모듈과 간판 사진을 요청하지 않는다.
async function start() {
  if (!nativeDialogs || !window.ResizeObserver) return showPoster()
  const context = canvas.getContext('webgl2', contextOptions)
  if (!context) return showPoster()
  const waiting = setTimeout(showPoster, 2200)
  try {
    const [{ mountScene }, images] = await Promise.all([import('./viewer/scene.js'), loadSignPhoto()])
    if (context.isContextLost()) return showPoster()
    canvas.tabIndex = 0
    host.classList.remove('still')
    mountScene(host, images, menu, showPoster)
    host.classList.add('live')
  } finally {
    clearTimeout(waiting)
  }
}
start().catch((error) => {
  console.warn('3D 매장을 표시할 수 없어 미리보기로 전환합니다.', error)
  showPoster()
})
