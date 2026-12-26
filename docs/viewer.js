import { contextOptions } from './quality.js'
import { currentEvent } from './events.js'
import { bindPosterShortcuts } from './viewer/shortcuts.js'
import { createMenu } from './viewer/menu.js'
import { bindDismiss, prepareDialogs } from './viewer/dialog.js'
import { prepareNotice } from './viewer/notice.js'
import { announceClosed } from './viewer/closed.js'

// 3D 코드가 서로를 찾을 때마다 다시 기다리지 않도록 필요한 파일을 한꺼번에 요청한다.
// 빠진 파일이 있어도 동작하지만 느려지므로 테스트에서 목록을 확인한다.
const modules = [
  'assets/three.min',
  'shop',
  ...['controls', 'interactions', 'picking', 'renderer', 'scene', 'sign-camera', 'tour', 'walk-camera'].map(
    (name) => 'viewer/' + name
  ),
  ...[
    'building',
    'chair',
    'fixtures',
    'furnishings',
    'instances',
    'interior',
    'menu-board',
    'notice',
    'parking-sign',
    'primitives',
    'signage',
    'storefront'
  ].map((name) => 'model/' + name)
]
function preload() {
  // 한 파일로 묶은 오프라인 HTML에서는 따로 받을 파일이 없다.
  if (!location.protocol.startsWith('http')) return
  for (const name of modules) {
    const link = document.createElement('link')
    link.rel = 'modulepreload'
    link.href = './' + name + '.js'
    document.head.append(link)
  }
}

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
prepareNotice()
announceClosed()

// 크리스마스 같은 날에만 꾸미기 코드를 받는다. 받지 못해도 평소 모습으로 이용할 수 있다.
const event = currentEvent()
if (event) import('./viewer/celebration.js').then(({ celebrate }) => celebrate(event), console.warn)
async function loadDecorations() {
  if (!event) return
  const { decorate } = await import('./model/decorations.js')
  return (front, storefront) => decorate(event.id, front, storefront)
}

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
  preload()
  try {
    const [{ prepareScene, mountScene }, images, decorate] = await Promise.all([
      import('./viewer/scene.js'),
      loadSignPhoto(),
      loadDecorations().catch(console.warn)
    ])
    const stage = await prepareScene(canvas, images, decorate)
    if (context.isContextLost()) return showPoster()
    canvas.tabIndex = 0
    host.classList.remove('still')
    mountScene(host, stage, menu, showPoster)
    host.classList.add('live')
  } finally {
    clearTimeout(waiting)
  }
}
start().catch((error) => {
  console.warn('3D 매장을 표시할 수 없어 미리보기로 전환합니다.', error)
  showPoster()
})
